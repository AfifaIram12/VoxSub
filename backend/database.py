import sqlite3
import json
import os
from typing import List, Optional, Dict, Any
from datetime import datetime

DB_PATH = os.getenv("DATABASE_PATH", "voxsub.db")

def get_connection():
    """Returns a new connection with Row factory enabled for dictionary access."""
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    # Enable Write-Ahead Logging (WAL) for concurrent read/write handling
    conn.execute("PRAGMA journal_mode=WAL;")
    return conn

def init_db():
    """Initializes SQLite database schema using parameterized execution and safe migrations."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS jobs (
            id TEXT PRIMARY KEY,
            original_filename TEXT NOT NULL,
            stored_filename TEXT NOT NULL,
            status TEXT NOT NULL,
            language TEXT,
            language_confidence REAL,
            duration REAL,
            transcript TEXT,
            segments_json TEXT,
            error_message TEXT,
            created_at TEXT NOT NULL
        )
    """)
    conn.commit()

    # Phase 4 schema extensions: original transcription preservation and update timestamp
    cursor.execute("PRAGMA table_info(jobs)")
    existing_cols = {row["name"] for row in cursor.fetchall()}
    
    if "original_transcript" not in existing_cols:
        cursor.execute("ALTER TABLE jobs ADD COLUMN original_transcript TEXT")
    if "original_segments_json" not in existing_cols:
        cursor.execute("ALTER TABLE jobs ADD COLUMN original_segments_json TEXT")
    if "updated_at" not in existing_cols:
        cursor.execute("ALTER TABLE jobs ADD COLUMN updated_at TEXT")

    # Phase 5 schema extensions: translations, speakers, stage, processing_time, and cancellation
    if "translations_json" not in existing_cols:
        cursor.execute("ALTER TABLE jobs ADD COLUMN translations_json TEXT")
    if "speakers_json" not in existing_cols:
        cursor.execute("ALTER TABLE jobs ADD COLUMN speakers_json TEXT")
    if "stage" not in existing_cols:
        cursor.execute("ALTER TABLE jobs ADD COLUMN stage TEXT DEFAULT 'queued'")
    if "processing_time" not in existing_cols:
        cursor.execute("ALTER TABLE jobs ADD COLUMN processing_time REAL")
    if "cancellation_requested" not in existing_cols:
        cursor.execute("ALTER TABLE jobs ADD COLUMN cancellation_requested INTEGER DEFAULT 0")

    conn.commit()
    conn.close()

def create_job(
    job_id: str,
    original_filename: str,
    stored_filename: str,
    status: str = "pending",
    language: Optional[str] = None,
    language_confidence: Optional[float] = None,
    duration: Optional[float] = None,
    transcript: Optional[str] = None,
    segments_json: Optional[str] = None,
    error_message: Optional[str] = None
) -> Dict[str, Any]:
    """Creates a new job record using parameterized SQL."""
    created_at = datetime.utcnow().isoformat() + "Z"
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO jobs (
            id, original_filename, stored_filename, status,
            language, language_confidence, duration, transcript,
            segments_json, error_message, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            job_id, original_filename, stored_filename, status,
            language, language_confidence, duration, transcript,
            segments_json, error_message, created_at
        )
    )
    conn.commit()
    conn.close()
    return get_job(job_id)

def _format_job_row(row) -> Dict[str, Any]:
    """Helper formatting SQLite row into dictionary with parsed JSON fields."""
    if not row:
        return None
    item = dict(row)
    
    # Parse segments
    if item.get("segments_json"):
        try:
            item["segments"] = json.loads(item["segments_json"])
        except Exception:
            item["segments"] = []
    else:
        item["segments"] = []

    # Parse original segments
    if item.get("original_segments_json"):
        try:
            item["original_segments"] = json.loads(item["original_segments_json"])
        except Exception:
            item["original_segments"] = []
    else:
        item["original_segments"] = []

    # Parse translations
    if item.get("translations_json"):
        try:
            item["translations"] = json.loads(item["translations_json"])
        except Exception:
            item["translations"] = {}
    else:
        item["translations"] = {}

    # Parse speakers metadata
    if item.get("speakers_json"):
        try:
            item["speakers"] = json.loads(item["speakers_json"])
        except Exception:
            item["speakers"] = {}
    else:
        item["speakers"] = {}

    if not item.get("stage"):
        item["stage"] = item.get("status", "queued")

    item["cancellation_requested"] = bool(item.get("cancellation_requested", 0))
    return item

def get_job(job_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves a single job by ID using parameterized SQL."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    conn.close()
    if row:
        return _format_job_row(row)
    return None

def get_job_translations(job_id: str) -> Optional[Dict[str, Any]]:
    """Convenience getter for a job's translations dict.
    Returns the translations JSON field parsed as a dict, or None if the job does not exist.
    """
    job = get_job(job_id)
    if not job:
        return None
    return job.get("translations", {})

def list_jobs(limit: int = 50) -> List[Dict[str, Any]]:
    """Lists recent jobs ordered by creation timestamp using parameterized SQL."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?", (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [_format_job_row(row) for row in rows]

def update_job_status(
    job_id: str,
    status: str,
    transcript: Optional[str] = None,
    segments_json: Optional[str] = None,
    language: Optional[str] = None,
    duration: Optional[float] = None,
    error_message: Optional[str] = None,
    stage: Optional[str] = None,
    processing_time: Optional[float] = None
) -> Optional[Dict[str, Any]]:
    """Updates job fields with parameterized SQL."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        UPDATE jobs
        SET status = ?,
            transcript = COALESCE(?, transcript),
            segments_json = COALESCE(?, segments_json),
            original_transcript = CASE 
                WHEN original_transcript IS NULL AND ? IS NOT NULL THEN ? 
                ELSE original_transcript 
            END,
            original_segments_json = CASE 
                WHEN original_segments_json IS NULL AND ? IS NOT NULL THEN ? 
                ELSE original_segments_json 
            END,
            language = COALESCE(?, language),
            duration = COALESCE(?, duration),
            error_message = COALESCE(?, error_message),
            stage = COALESCE(?, stage),
            processing_time = COALESCE(?, processing_time)
        WHERE id = ?
        """,
        (status, transcript, segments_json, transcript, transcript, segments_json, segments_json, language, duration, error_message, stage, processing_time, job_id)
    )
    conn.commit()
    conn.close()
    return get_job(job_id)

def update_job_stage(
    job_id: str,
    stage: str,
    status: Optional[str] = None,
    processing_time: Optional[float] = None
) -> Optional[Dict[str, Any]]:
    """Updates the execution progress stage of a background job."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        UPDATE jobs
        SET stage = ?,
            status = COALESCE(?, status),
            processing_time = COALESCE(?, processing_time)
        WHERE id = ?
        """,
        (stage, status, processing_time, job_id)
    )
    conn.commit()
    conn.close()
    return get_job(job_id)

def save_job_translation(
    job_id: str,
    target_lang: str,
    translated_transcript: str,
    translated_segments: List[Dict[str, Any]]
) -> Optional[Dict[str, Any]]:
    """
    Saves a translated version of a job's subtitles in translations_json.
    Preserves original transcript and timestamps separately.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT translations_json FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    translations = {}
    if row["translations_json"]:
        try:
            translations = json.loads(row["translations_json"])
        except Exception:
            translations = {}

    translations[target_lang] = {
        "language": target_lang,
        "transcript": translated_transcript,
        "segments": translated_segments,
        "translated_at": datetime.utcnow().isoformat() + "Z"
    }

    cursor.execute(
        "UPDATE jobs SET translations_json = ? WHERE id = ?",
        (json.dumps(translations), job_id)
    )
    conn.commit()
    conn.close()
    return get_job(job_id)

def cancel_job(job_id: str) -> bool:
    """Safely cancels a queued or in-progress transcription job."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT status FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return False
    
    current_status = row["status"]
    if current_status in ("completed", "failed"):
        conn.close()
        return False

    cursor.execute(
        """
        UPDATE jobs
        SET status = 'cancelled',
            stage = 'cancelled',
            cancellation_requested = 1
        WHERE id = ?
        """,
        (job_id,)
    )
    conn.commit()
    conn.close()
    return True

def retry_job(job_id: str) -> Optional[Dict[str, Any]]:
    """Resets failed or cancelled job state to 'queued' for re-processing."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        UPDATE jobs
        SET status = 'queued',
            stage = 'queued',
            error_message = NULL,
            cancellation_requested = 0
        WHERE id = ?
        """,
        (job_id,)
    )
    conn.commit()
    conn.close()
    return get_job(job_id)

def rename_speaker_in_job(job_id: str, old_speaker: str, new_speaker: str) -> Optional[Dict[str, Any]]:
    """
    Renames a speaker label across all segments in a job.
    Updates segments_json and speakers_json mapping atomically.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT segments_json, speakers_json FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    segments = []
    if row["segments_json"]:
        try:
            segments = json.loads(row["segments_json"])
        except Exception:
            segments = []

    speakers = {}
    if row["speakers_json"]:
        try:
            speakers = json.loads(row["speakers_json"])
        except Exception:
            speakers = {}

    # Update segments
    for seg in segments:
        if seg.get("speaker") == old_speaker:
            seg["speaker"] = new_speaker

    # Update speakers metadata
    speakers[old_speaker] = new_speaker

    cursor.execute(
        """
        UPDATE jobs
        SET segments_json = ?,
            speakers_json = ?
        WHERE id = ?
        """,
        (json.dumps(segments), json.dumps(speakers), job_id)
    )
    conn.commit()
    conn.close()
    return get_job(job_id)

def update_job_segments(job_id: str, segments: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """
    Saves edited segments to SQLite in a database transaction.
    Preserves original transcription if not already snapshotted.
    Rebuilds full transcript from edited segments and sets updated_at.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None
    
    current = dict(row)
    orig_transcript = current.get("original_transcript")
    orig_segments = current.get("original_segments_json")

    # If original hasn't been archived yet, snapshot current transcript & segments
    if not orig_segments and current.get("segments_json"):
        orig_segments = current.get("segments_json")
        orig_transcript = current.get("transcript")

    # Ensure IDs are ordered numbers 1..N
    formatted_segments = []
    for idx, s in enumerate(segments, 1):
        formatted_segments.append({
            "id": idx,
            "start": round(float(s["start"]), 2),
            "end": round(float(s["end"]), 2),
            "text": str(s.get("text", "")).strip()
        })

    segments_json_str = json.dumps(formatted_segments)
    rebuilt_transcript = " ".join(s["text"] for s in formatted_segments if s["text"])
    updated_at = datetime.utcnow().isoformat() + "Z"

    cursor.execute(
        """
        UPDATE jobs
        SET segments_json = ?,
            transcript = ?,
            original_transcript = COALESCE(original_transcript, ?),
            original_segments_json = COALESCE(original_segments_json, ?),
            updated_at = ?
        WHERE id = ?
        """,
        (segments_json_str, rebuilt_transcript, orig_transcript, orig_segments, updated_at, job_id)
    )
    conn.commit()
    conn.close()
    return get_job(job_id)

def delete_job(job_id: str) -> bool:
    """Deletes a job record by ID using parameterized SQL."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0
