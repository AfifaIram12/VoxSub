# VoxSub Backend API

FastAPI & SQLite backend for VoxSub local audio-to-text and subtitle converter.

---

## Windows Setup Instructions

### 1. Create Virtual Environment

From PowerShell in the project directory (`c:\Users\Mazin Muskan\OneDrive\Desktop\voxsub`):

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 2. Install Dependencies

```powershell
pip install -r requirements.txt
```

### 3. Launch Development Server

```powershell
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

The API server will run at `http://127.0.0.1:8000`.

---

## API Endpoints

- **Health Check**: `GET /api/health`
- **List Jobs**: `GET /api/jobs`
- **Get Job Details**: `GET /api/jobs/{job_id}`
- **Upload File**: `POST /api/transcribe` (Form data: `file`, `language`, `model`)
- **Download Export**: `GET /api/jobs/{job_id}/download?format=txt|srt|vtt`

---

## Security Features

- **Chunked File Streaming**: Files up to 500 MB are processed in 1 MB chunks to prevent RAM overflow.
- **Path Traversal Protection**: User filenames are sanitized, and files are stored with server-generated UUIDs.
- **SQLite Concurrency**: SQLite runs with Write-Ahead Logging (WAL) enabled for safe concurrent access.
- **Allowed Formats**: `.mp3`, `.wav`, `.m4a`, `.aac`, `.flac`, `.ogg`, `.opus`, `.mp4`, `.mkv`, `.mov`, `.avi`, `.webm`.
