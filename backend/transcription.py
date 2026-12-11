import os
import json
import logging
import threading
from typing import Optional, Dict, Any
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

# PyAV compatibility patch for newer av versions (e.g. av>=15/19 where metadata_errors was removed from open())
try:
    import av
    _orig_av_open = av.open
    def _patched_av_open(*args, **kwargs):
        kwargs.pop("metadata_errors", None)
        return _orig_av_open(*args, **kwargs)
    av.open = _patched_av_open
except Exception as patch_err:
    pass

from .database import update_job_status, get_job

logger = logging.getLogger("voxsub.transcription")
logging.basicConfig(level=logging.INFO)

# Configuration from environment
DEFAULT_MODEL = os.getenv("WHISPER_MODEL", "base").lower()
DEVICE = os.getenv("WHISPER_DEVICE", "cpu").lower()
COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8").lower()

VALID_MODELS = {"tiny", "base", "small"}

# Model Cache & Thread Safety
_model_cache: Dict[str, Any] = {}
_cache_lock = threading.Lock()

# Worker thread pool for CPU inference (1 worker to avoid CPU starvation/thrashing)
_executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="WhisperWorker")

def get_whisper_model(model_name: Optional[str] = None):
    """
    Loads and caches faster-whisper WhisperModel.
    Thread-safe model retrieval to prevent redundant disk I/O and RAM usage.
    """
    model_key = (model_name or DEFAULT_MODEL).lower()
    if model_key not in VALID_MODELS:
        logger.warning(f"Invalid model '{model_key}' requested. Falling back to default '{DEFAULT_MODEL}'.")
        model_key = DEFAULT_MODEL

    with _cache_lock:
        if model_key not in _model_cache:
            from faster_whisper import WhisperModel
            logger.info(f"Loading faster-whisper model '{model_key}' on device '{DEVICE}' (compute_type: {COMPUTE_TYPE})...")
            try:
                model = WhisperModel(model_key, device=DEVICE, compute_type=COMPUTE_TYPE)
                _model_cache[model_key] = model
                logger.info(f"Model '{model_key}' successfully loaded and cached.")
            except Exception as e:
                logger.error(f"Failed to load Whisper model '{model_key}': {e}")
                raise RuntimeError(f"Could not load Whisper model '{model_key}': {str(e)}")
        return _model_cache[model_key]

import time
from .diarization import diarize_audio_segments

def _run_transcription_worker(
    job_id: str,
    file_path: str,
    model_name: str,
    language: Optional[str] = None,
    enable_diarization: bool = False
):
    """
    Background worker thread function executing faster-whisper speech recognition.
    Updates SQLite job state through distinct stages: preparing -> transcribing -> diarizing -> saving -> completed.
    Safely respects user cancellation requests.
    """
    logger.info(f"[Job {job_id}] Worker started for file: {file_path} (diarization={enable_diarization})")
    start_t = time.time()

    # Initial cancellation check
    current_job = get_job(job_id)
    if not current_job or current_job.get("status") == "cancelled" or current_job.get("cancellation_requested"):
        logger.info(f"[Job {job_id}] Cancelled before processing began.")
        return

    update_job_status(job_id, status="processing", stage="preparing")

    try:
        # Check media file existence and size
        media_path = Path(file_path).resolve()
        if not media_path.exists() or media_path.stat().st_size == 0:
            raise ValueError("Media file does not exist or is empty.")

        # Load cached model
        model = get_whisper_model(model_name)

        # Check cancellation after model load
        current_job = get_job(job_id)
        if not current_job or current_job.get("status") == "cancelled" or current_job.get("cancellation_requested"):
            logger.info(f"[Job {job_id}] Cancelled after model load.")
            return

        # Configure language: None triggers auto-detection
        lang_param = None
        if language and language.strip().lower() not in ("auto", "none", ""):
            lang_param = language.strip().lower()

        logger.info(f"[Job {job_id}] Running inference (lang: {lang_param or 'auto-detect'})...")
        update_job_status(job_id, status="processing", stage="transcribing")

        # Execute transcription with beam_size=5
        segments_gen, info = model.transcribe(
            str(media_path),
            beam_size=5,
            language=lang_param,
            vad_filter=False
        )

        detected_lang = info.language
        lang_prob = round(float(info.language_probability), 4) if hasattr(info, "language_probability") else None
        duration = round(float(info.duration), 2) if hasattr(info, "duration") else None

        logger.info(f"[Job {job_id}] Audio decoded. Detected language: '{detected_lang}' (confidence: {lang_prob}), duration: {duration}s")

        segments = []
        text_snippets = []

        for seg in segments_gen:
            clean_text = seg.text.strip()
            if clean_text:
                segments.append({
                    "id": len(segments) + 1,
                    "start": round(seg.start, 2),
                    "end": round(seg.end, 2),
                    "text": clean_text,
                    "speaker": "SPEAKER_00"
                })
                text_snippets.append(clean_text)

        # Check cancellation before optional diarization
        current_job = get_job(job_id)
        if not current_job or current_job.get("status") == "cancelled" or current_job.get("cancellation_requested"):
            logger.info(f"[Job {job_id}] Cancelled before diarization/save.")
            return

        # Optional Speaker Diarization
        if enable_diarization and len(segments) > 0:
            logger.info(f"[Job {job_id}] Executing speaker diarization across {len(segments)} segments...")
            update_job_status(job_id, status="processing", stage="diarizing")
            try:
                segments = diarize_audio_segments(str(media_path), segments)
            except Exception as diarize_err:
                logger.warning(f"[Job {job_id}] Diarization warning ({diarize_err}), proceeding with default labels.")

        full_transcript = " ".join(text_snippets)
        processing_time = round(time.time() - start_t, 2)

        update_job_status(job_id, status="processing", stage="saving")

        # Update job to completed
        update_job_status(
            job_id=job_id,
            status="completed",
            transcript=full_transcript,
            segments_json=json.dumps(segments),
            language=detected_lang,
            duration=duration,
            stage="completed",
            processing_time=processing_time,
            error_message=None
        )
        logger.info(f"[Job {job_id}] Transcription successfully completed in {processing_time}s ({len(segments)} segments).")

    except Exception as e:
        logger.exception(f"[Job {job_id}] Transcription failed: {e}")
        err_str = str(e)
        if "Invalid data found" in err_str or "InvalidDataError" in type(e).__name__:
            safe_error = "The uploaded file could not be decoded. It appears to be corrupted, incomplete, or not a valid audio/video file."
        else:
            safe_error = f"Transcription error: {err_str}"
        processing_time = round(time.time() - start_t, 2)
        update_job_status(
            job_id=job_id,
            status="failed",
            stage="failed",
            processing_time=processing_time,
            error_message=safe_error
        )

def enqueue_transcription(
    job_id: str,
    file_path: str,
    model_name: str,
    language: Optional[str] = None,
    enable_diarization: bool = False
):
    """
    Submits job to background worker thread.
    Returns immediately so FastAPI event loop remains responsive.
    """
    update_job_status(job_id, status="queued", stage="queued")
    _executor.submit(_run_transcription_worker, job_id, file_path, model_name, language, enable_diarization)
    logger.info(f"[Job {job_id}] Enqueued for background processing (diarization={enable_diarization}).")

