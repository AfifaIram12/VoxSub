import os
import uuid
import mimetypes
from pathlib import Path
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, UploadFile, File, Form, Query, HTTPException, status, Response
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator
from dotenv import load_dotenv

from .database import (
    init_db, create_job, get_job, list_jobs, update_job_status,
    update_job_segments, save_job_translation, get_job_translations,
    cancel_job, retry_job, rename_speaker_in_job
)
from .security import validate_filename_extension, save_uploaded_file_stream, ensure_directories, UPLOAD_DIR
from .exporter import generate_txt, generate_srt, generate_vtt
from .transcription import enqueue_transcription, VALID_MODELS, DEFAULT_MODEL, DEVICE, COMPUTE_TYPE
from .translation import get_translation_provider, SUPPORTED_LANGUAGES, TranslationError


class SubtitleSegmentModel(BaseModel):
    id: Optional[int] = None
    start: float = Field(..., ge=0.0, description="Start timestamp in seconds, non-negative")
    end: float = Field(..., ge=0.0, description="End timestamp in seconds, non-negative")
    text: str = Field(..., description="Subtitle text")
    speaker: Optional[str] = Field("SPEAKER_00", description="Speaker identification label")

    @model_validator(mode="after")
    def validate_timestamps(self):
        if self.end <= self.start:
            raise ValueError(f"Start time ({self.start:.2f}s) must be strictly less than end time ({self.end:.2f}s).")
        return self

class SegmentsUpdateRequest(BaseModel):
    segments: List[SubtitleSegmentModel]

class TranslationRequest(BaseModel):
    target_language: str = Field(..., min_length=2, max_length=15, description="Target ISO language code (e.g. 'es', 'fr', 'hi')")

class RenameSpeakerRequest(BaseModel):
    old_speaker: str = Field(..., min_length=1, max_length=50)
    new_speaker: str = Field(..., min_length=1, max_length=50)

load_dotenv()

app = FastAPI(
    title="VoxSub API",
    description="Backend API for VoxSub local audio-to-text and subtitle converter powered by faster-whisper.",
    version="1.0.0"
)

# CORS Configuration for local frontend
allowed_origins_raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173")
origins = [origin.strip() for origin in allowed_origins_raw.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    """Initializes SQLite database and required storage directories on startup."""
    ensure_directories()
    init_db()

@app.get("/api/health")
def health_check():
    """Health status check endpoint for backend connectivity, SQLite status, and Whisper config."""
    return {
        "status": "ok",
        "backend": "online",
        "database": "connected",
        "engine": "faster-whisper",
        "default_model": DEFAULT_MODEL,
        "device": DEVICE,
        "compute_type": COMPUTE_TYPE,
        "supported_models": list(VALID_MODELS)
    }

@app.get("/api/jobs")
def get_jobs(limit: int = Query(default=50, ge=1, le=100)):
    """Retrieves list of recent transcription jobs ordered by creation timestamp."""
    try:
        jobs = list_jobs(limit=limit)
        return {"jobs": jobs, "total": len(jobs)}
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve jobs from database."
        )

@app.get("/api/jobs/{job_id}")
def get_job_by_id(job_id: str):
    """Retrieves detailed job information by ID."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )
    return job

@app.post("/api/transcribe", status_code=status.HTTP_202_ACCEPTED)
async def transcribe_media(
    file: UploadFile = File(...),
    language: Optional[str] = Form("auto"),
    model: Optional[str] = Form("base"),
    enable_diarization: Optional[bool] = Form(False)
):
    """
    Uploads and registers media file for real speech recognition using faster-whisper.
    Enforces security checks: file extension validation, size limit, and UUID storage.
    Enqueues transcription to a background worker to avoid blocking the event loop.
    Supports optional CPU speaker diarization.
    """
    ext = validate_filename_extension(file.filename)
    stored_filename, file_path, file_size = await save_uploaded_file_stream(file, ext)

    target_model = (model or DEFAULT_MODEL).lower()
    if target_model not in VALID_MODELS:
        target_model = DEFAULT_MODEL

    job_id = f"job-{uuid.uuid4().hex[:12]}"
    
    # Register job in SQLite with 'queued' status
    job = create_job(
        job_id=job_id,
        original_filename=file.filename,
        stored_filename=stored_filename,
        status="queued",
        language=language,
        error_message=None
    )

    # Enqueue transcription to background worker thread
    enqueue_transcription(
        job_id=job_id,
        file_path=file_path,
        model_name=target_model,
        language=language,
        enable_diarization=bool(enable_diarization)
    )

    return {
        "message": "File uploaded and queued for background Whisper CPU transcription.",
        "job_id": job_id,
        "status": "queued",
        "job": job
    }

@app.post("/api/transcribe/batch", status_code=status.HTTP_202_ACCEPTED)
async def transcribe_batch_media(
    files: List[UploadFile] = File(...),
    language: Optional[str] = Form("auto"),
    model: Optional[str] = Form("base"),
    enable_diarization: Optional[bool] = Form(False)
):
    """
    Batch transcription entry point.
    Streams each media file in chunks, creates independent jobs, and enqueues them.
    Prevents RAM exhaustion by streaming files individually.
    """
    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No files provided in batch upload."
        )

    target_model = (model or DEFAULT_MODEL).lower()
    if target_model not in VALID_MODELS:
        target_model = DEFAULT_MODEL

    created_jobs = []
    errors = []

    for file in files:
        try:
            ext = validate_filename_extension(file.filename)
            stored_filename, file_path, file_size = await save_uploaded_file_stream(file, ext)
            job_id = f"job-{uuid.uuid4().hex[:12]}"

            job = create_job(
                job_id=job_id,
                original_filename=file.filename,
                stored_filename=stored_filename,
                status="queued",
                language=language,
                error_message=None
            )

            enqueue_transcription(
                job_id=job_id,
                file_path=file_path,
                model_name=target_model,
                language=language,
                enable_diarization=bool(enable_diarization)
            )
            created_jobs.append(job)
        except Exception as e:
            errors.append({"filename": file.filename, "error": str(e)})

    return {
        "message": f"Successfully queued {len(created_jobs)} files for background transcription.",
        "jobs": created_jobs,
        "total": len(created_jobs),
        "errors": errors
    }

@app.get("/api/jobs/{job_id}/download")
def download_export(
    job_id: str,
    format: str = Query(..., description="Format: txt, srt, or vtt"),
    language: Optional[str] = Query(None, description="Optional target language for translated subtitles"),
    include_speakers: bool = Query(False, description="Include speaker labels in TXT export")
):
    """
    Generates and returns exported subtitle file in requested format (txt, srt, vtt).
    Supports exporting translated subtitles and speaker-labeled text transcripts.
    """
    fmt = format.lower()
    if fmt not in ["txt", "srt", "vtt"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid format requested. Allowed formats: txt, srt, vtt"
        )

    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    if job.get("status") != "completed" and not job.get("transcript"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Transcript not available for job '{job_id}' (Current status: {job.get('status')})."
        )

    base_name = os.path.splitext(job["original_filename"])[0]
    segments = job.get("segments", [])
    transcript = job.get("transcript", "")

    # Switch to translated content if requested
    if language and language.strip():
        lang_key = language.strip().lower()
        translations = job.get("translations", {})
        if lang_key in translations:
            trans_data = translations[lang_key]
            segments = trans_data.get("segments", segments)
            transcript = trans_data.get("transcript", transcript)
            base_name = f"{base_name}_{lang_key}"
        elif lang_key != job.get("language", "").lower():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Translation for language '{language}' not found in job '{job_id}'."
            )

    if fmt == "txt":
        content = generate_txt(transcript, segments=segments, include_speakers=include_speakers)
        media_type = "text/plain; charset=utf-8"
        filename = f"{base_name}.txt"
    elif fmt == "srt":
        content = generate_srt(segments)
        media_type = "text/plain; charset=utf-8"
        filename = f"{base_name}.srt"
    else:  # vtt
        content = generate_vtt(segments)
        media_type = "text/vtt; charset=utf-8"
        filename = f"{base_name}.vtt"

    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"'
    }
    return Response(content=content, media_type=media_type, headers=headers)

@app.put("/api/jobs/{job_id}/segments")
def update_job_subtitles(job_id: str, payload: SegmentsUpdateRequest):
    """
    Updates subtitle segments for a job.
    Enforces timestamp validation (start < end, non-negative, and bounded by duration).
    Preserves original transcript in a database transaction and rebuilds full transcript.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    duration = job.get("duration")
    if duration and duration > 0:
        # Check that segments don't exceed media duration (allow 5.0s tolerance for audio tail/reverb)
        max_duration = duration + 5.0
        for seg in payload.segments:
            if seg.start > max_duration:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Segment start time ({seg.start:.2f}s) exceeds media duration ({duration:.2f}s)."
                )

    segments_data = [seg.model_dump() for seg in payload.segments]
    updated_job = update_job_segments(job_id, segments_data)
    if not updated_job:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update subtitle segments in database."
        )

    return {
        "message": "Subtitle segments updated successfully.",
        "job_id": job_id,
        "segments_count": len(updated_job.get("segments", [])),
        "job": updated_job
    }

@app.get("/api/jobs/{job_id}/segments")
def get_job_subtitles(job_id: str):
    """
    Retrieves the latest saved subtitle segments and original transcription.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    return {
        "job_id": job_id,
        "segments": job.get("segments", []),
        "original_segments": job.get("original_segments", []),
        "transcript": job.get("transcript", ""),
        "original_transcript": job.get("original_transcript", "")
    }

@app.get("/api/jobs/{job_id}/media")
def stream_job_media(job_id: str):
    """
    Streams original uploaded media file for interactive audio and video playback.
    Validates file existence and prevents path traversal.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    stored_filename = job.get("stored_filename")
    if not stored_filename:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No media file associated with this job."
        )

    file_path = (UPLOAD_DIR / stored_filename).resolve()
    if not str(file_path).startswith(str(UPLOAD_DIR)) or not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Media file not found on server storage."
        )

    guessed_type, _ = mimetypes.guess_type(job.get("original_filename", ""))
    media_type = guessed_type or "application/octet-stream"

    return FileResponse(
        path=str(file_path),
        media_type=media_type,
        filename=job.get("original_filename", stored_filename)
    )

@app.get("/api/translation/languages")
def get_supported_translation_languages():
    """
    Returns list of supported target languages for subtitle translation.
    """
    return {
        "languages": SUPPORTED_LANGUAGES,
        "total": len(SUPPORTED_LANGUAGES)
    }

@app.post("/api/jobs/{job_id}/translate")
def translate_job_subtitles(job_id: str, payload: TranslationRequest):
    """
    Translates existing transcript segments to a chosen target language.
    Preserves original transcript, timestamps, and speaker labels.
    Stores translated transcripts separately in SQLite.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    if job.get("status") != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot translate job '{job_id}' with status '{job.get('status')}'. Only completed jobs can be translated."
        )

    segments = job.get("segments", [])
    if not segments:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Job has no subtitle segments available for translation."
        )

    target_lang = payload.target_language.strip().lower()
    provider = get_translation_provider()

    try:
        translated_segments = provider.translate_segments(
            segments,
            target_lang=target_lang,
            source_lang=job.get("language", "auto")
        )
        translated_transcript = " ".join(
            str(s.get("text", "")).strip() for s in translated_segments if str(s.get("text", "")).strip()
        )

        updated_job = save_job_translation(
            job_id=job_id,
            target_lang=target_lang,
            translated_transcript=translated_transcript,
            translated_segments=translated_segments
        )

        return {
            "message": f"Subtitles translated to '{target_lang}' successfully.",
            "job_id": job_id,
            "target_language": target_lang,
            "transcript": translated_transcript,
            "segments": translated_segments,
            "job": updated_job
        }
    except TranslationError as te:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(te)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Translation provider error: {str(e)}"
        )

@app.get("/api/jobs/{job_id}/translations")
def get_job_translations_endpoint(job_id: str):
    """
    Retrieves all available saved translations for a specific job.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    return {
        "job_id": job_id,
        "translations": job.get("translations", {}),
        "available_languages": list(job.get("translations", {}).keys())
    }

@app.post("/api/jobs/{job_id}/cancel")
def cancel_job_endpoint(job_id: str):
    """
    Cancels a queued or in-progress transcription job safely.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    if job.get("status") in ("completed", "failed"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel job with final status '{job.get('status')}'."
        )

    success = cancel_job(job_id)
    return {
        "message": "Job cancellation request registered.",
        "job_id": job_id,
        "status": "cancelled" if success else job.get("status")
    }

@app.post("/api/jobs/{job_id}/retry")
def retry_job_endpoint(job_id: str):
    """
    Retries a failed or cancelled transcription job using its stored media file.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    stored_filename = job.get("stored_filename")
    file_path = (UPLOAD_DIR / stored_filename).resolve()
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Original media file is no longer available on server storage to retry."
        )

    updated_job = retry_job(job_id)
    enqueue_transcription(
        job_id=job_id,
        file_path=str(file_path),
        model_name=DEFAULT_MODEL,
        language=job.get("language")
    )

    return {
        "message": "Job re-queued for transcription.",
        "job_id": job_id,
        "status": "queued",
        "job": updated_job
    }

@app.patch("/api/jobs/{job_id}/speakers")
def rename_speaker_endpoint(job_id: str, payload: RenameSpeakerRequest):
    """
    Renames a speaker label across all segments of a job.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found."
        )

    updated_job = rename_speaker_in_job(job_id, payload.old_speaker, payload.new_speaker)
    return {
        "message": f"Renamed speaker '{payload.old_speaker}' to '{payload.new_speaker}'.",
        "job_id": job_id,
        "job": updated_job
    }

