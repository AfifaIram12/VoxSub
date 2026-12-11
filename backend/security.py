import os
import uuid
from pathlib import Path
from fastapi import HTTPException, status, UploadFile

ALLOWED_EXTENSIONS = {
    'mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'opus',
    'mp4', 'mkv', 'mov', 'avi', 'webm'
}

MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024  # 500 MB

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "uploads")).resolve()
OUTPUT_DIR = Path(os.getenv("OUTPUT_DIR", "outputs")).resolve()

def ensure_directories():
    """Ensures uploads and outputs directories exist safely."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

def validate_filename_extension(filename: str) -> str:
    """
    Validates file extension against allowed set.
    Prevents path traversal characters and empty names.
    """
    if not filename or filename.strip() == "":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filename cannot be empty."
        )

    # Strip dangerous path traversal symbols
    safe_name = os.path.basename(filename)
    if ".." in safe_name or "/" in safe_name or "\\" in safe_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename containing path traversal characters."
        )

    parts = safe_name.rsplit('.', 1)
    if len(parts) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File extension missing. Allowed extensions: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )

    ext = parts[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '.{ext}'. Allowed extensions: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )

    return ext

async def save_uploaded_file_stream(file: UploadFile, ext: str) -> tuple[str, str, int]:
    """
    Streams file in chunks to disk using server-side generated UUID filename.
    Enforces maximum payload size limit and empty file check.
    """
    ensure_directories()
    stored_filename = f"{uuid.uuid4().hex}.{ext}"
    destination_path = (UPLOAD_DIR / stored_filename).resolve()

    # Double check path traversal safety
    if not str(destination_path).startswith(str(UPLOAD_DIR)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Path traversal security error."
        )

    total_bytes = 0
    chunk_size = 1024 * 1024  # 1 MB chunk streaming

    try:
        with open(destination_path, "wb") as f:
            while chunk := await file.read(chunk_size):
                total_bytes += len(chunk)
                if total_bytes > MAX_UPLOAD_SIZE_BYTES:
                    f.close()
                    if destination_path.exists():
                        destination_path.unlink()
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"File exceeds maximum allowed upload size of {MAX_UPLOAD_SIZE_BYTES // (1024*1024)} MB."
                    )
                f.write(chunk)
    except HTTPException:
        raise
    except Exception as e:
        if destination_path.exists():
            destination_path.unlink()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error occurred while writing uploaded file to disk."
        )

    if total_bytes == 0:
        if destination_path.exists():
            destination_path.unlink()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes)."
        )

    return stored_filename, str(destination_path), total_bytes
