# VoxSub — Audio-to-Text & Interactive Subtitle Studio

VoxSub is a full-stack local web application for transcribing audio and video files on CPU using `faster-whisper`, editing synchronized subtitles in an interactive workspace, translating transcripts, identifying speakers, and exporting standard subtitle formats (`.srt`, `.vtt`, `.txt`).

---

## Key Features

- **Local CPU Speech Recognition**: Powered by `faster-whisper` (`tiny`, `base`, `small` models with `int8` quantization) and automatic language detection.
- **Interactive Subtitle Editor**:
  - Synchronized HTML5 audio/video media player with playback speed controls (`0.75x`–`2x`) and click-to-seek segments.
  - Chronological subtitle timeline and segment editor supporting add, edit, delete, split, and merge actions with timestamp validation.
  - Live subtitle overlay preview for video with customizable font size, text color, background opacity, and position.
  - Persistent segment storage in SQLite (preserving original transcripts separately from edited segments).
- **Multilingual Subtitle Translation**: Translate subtitle segments into 15 supported languages while preserving original transcripts and timestamps, with separate export support.
- **Optional CPU Speaker Diarization**: Acoustic feature extraction and clustering (`scipy` / `scikit-learn`) to assign and rename speaker labels (with optional PyAnnote support via `HF_TOKEN`).
- **Batch Uploads & Job Management**: Upload multiple audio/video files via chunked streaming (up to 500 MB default), track per-job stages (`queued`, `processing`, `completed`, `failed`, `cancelled`), cancel active jobs, and retry failed jobs.
- **Subtitle Exports**: Export original, edited, or translated subtitles as UTF-8 `.srt`, `.vtt`, or `.txt` (including speaker-labelled `.txt`).

---

## Tech Stack

- **Frontend**: React 18, Vite 6, Tailwind CSS 3, Lucide React
- **Backend**: Python, FastAPI, Uvicorn, Pydantic v2
- **Database**: SQLite (with WAL mode enabled)
- **Speech & Media**: `faster-whisper`, PyAV / FFmpeg, `deep-translator`, `scipy`, `scikit-learn`

---

## System Architecture

```mermaid
flowchart LR
    UI["React 18 + Vite UI (localhost:3000)"] -->|REST API / Media Stream| API["FastAPI Backend (127.0.0.1:8000)"]
    API --> DB[("SQLite (voxsub.db)")]
    API --> Pool["Background Worker Pool"]
    Pool --> Whisper["faster-whisper (CPU int8)"]
    Pool --> Diarize["Speaker Diarizer (CPU)"]
    API --> Translate["Translation Module"]
    API --> Storage[("uploads/ & outputs/")]
```

---

## Project Structure

```text
voxsub/
├── run_voxsub.bat              # One-click Windows launcher (backend + frontend + browser)
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .gitignore
├── backend/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app & REST endpoints
│   ├── database.py             # SQLite schema, migrations & transactions
│   ├── transcription.py        # faster-whisper model cache & worker pool
│   ├── diarization.py          # CPU speaker clustering & optional PyAnnote
│   ├── translation.py          # Multilingual subtitle translation
│   ├── exporter.py             # SRT, VTT & TXT formatters
│   ├── security.py             # Extension validation, chunked uploads & path safety
│   ├── requirements.txt        # Pinned Python dependencies
│   ├── .env.example            # Backend environment template
│   ├── test_backend.py
│   ├── test_phase3.py
│   ├── test_phase4.py
│   └── test_phase5.py
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── services/
    │   └── transcriptionService.js
    ├── utils/
    │   ├── exportFormatter.js
    │   └── fileValidation.js
    └── components/
        ├── common/             # EmptyState, StatusBadge, Toast
        ├── config/             # TranscriptionSettings
        ├── editor/             # MediaPlayer, SubtitleEditor, SubtitlePreview, SubtitleSegment, SubtitleTimeline
        ├── history/            # RecentJobs
        ├── layout/             # AppLayout, Sidebar, Topbar
        ├── results/            # ExportMenu, ProcessingStatus, SubtitleSegments, TranscriptViewer
        └── upload/             # FileDetails, UploadDropzone
```

---

## Prerequisites

- **Python 3.10+**
- **Node.js 18+ & npm**
- **FFmpeg** available on system `PATH` (for media decoding/diarization)

---

## Quick Start

### Option 1: One-Click Launch (Windows)

Double-click **`run_voxsub.bat`** in the project root. It will:
1. Verify `python` and `npm` are installed.
2. Create the Python virtual environment (`venv/`) and install `backend/requirements.txt` and `node_modules/` on first run.
3. Start the FastAPI backend (`http://127.0.0.1:8000`) and Vite dev server (`http://localhost:3000`).
4. Wait for both servers to become ready and open `http://localhost:3000` in your default browser.

### Option 2: Manual Setup

#### 1. Backend

```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r backend\requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

#### 2. Frontend

```powershell
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

#### 3. Production Frontend Build

```powershell
npm run build
```

The production bundle is generated in `dist/`.

---

## Environment Configuration

See `backend/.env.example` for backend configuration options:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `HOST` | `127.0.0.1` | Backend bind address |
| `PORT` | `8000` | Backend port |
| `WHISPER_MODEL` | `base` | Default Whisper model (`tiny`, `base`, `small`) |
| `WHISPER_DEVICE` | `cpu` | Inference device |
| `WHISPER_COMPUTE_TYPE` | `int8` | CPU quantization type |
| `MAX_UPLOAD_SIZE_MB` | `500` | Maximum allowed upload size |
| `UPLOAD_DIR` | `uploads` | Uploaded media directory |
| `OUTPUT_DIR` | `outputs` | Export output directory |
| `DATABASE_PATH` | `voxsub.db` | SQLite database file path |
| `ALLOWED_ORIGINS` | `http://localhost:3000,...` | Comma-separated CORS origins |

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend health check |
| `GET` | `/api/jobs` | List transcription jobs |
| `GET` | `/api/jobs/{job_id}` | Get job details and segments |
| `POST` | `/api/transcribe` | Upload a single media file for transcription |
| `POST` | `/api/transcribe/batch` | Upload multiple media files as batch jobs |
| `GET` | `/api/jobs/{job_id}/media` | Stream original uploaded media for playback |
| `GET` | `/api/jobs/{job_id}/segments` | Retrieve latest saved subtitle segments |
| `PUT` | `/api/jobs/{job_id}/segments` | Save edited subtitle segments |
| `PATCH` | `/api/jobs/{job_id}/speakers` | Rename speaker labels in a job |
| `GET` | `/api/translation/languages` | List supported translation target languages |
| `POST` | `/api/jobs/{job_id}/translate` | Translate job segments to a target language |
| `GET` | `/api/jobs/{job_id}/translations` | Retrieve saved translations for a job |
| `POST` | `/api/jobs/{job_id}/cancel` | Cancel a queued or running job |
| `POST` | `/api/jobs/{job_id}/retry` | Retry a failed or cancelled job |
| `GET` | `/api/jobs/{job_id}/download` | Export subtitles (`format=txt\|srt\|vtt`) |

---

## Supported Formats

- **Audio**: `.mp3`, `.wav`, `.m4a`, `.aac`, `.flac`, `.ogg`, `.opus`
- **Video**: `.mp4`, `.mkv`, `.mov`, `.avi`, `.webm`
- **Exports**: `.srt` (SubRip), `.vtt` (WebVTT), `.txt` (Plain / Speaker-labelled text)

---

## Running Tests

```powershell
.\venv\Scripts\activate
pytest backend/
```
