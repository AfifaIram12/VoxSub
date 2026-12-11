# VoxSub — Audio-to-Text & Subtitle Converter

VoxSub is a professional, high-performance web application designed for converting audio and video files into transcripts and subtitles using local CPU speech recognition (OpenAI Whisper models).

---

## Phase 1: Frontend Foundation Overview

VoxSub Phase 1 implements a polished, responsive SaaS-style dark interface for local transcription workflows.

### Key Features

- **Refined Dark Theme**: Deep navy backgrounds (`#0a0d14`), subtle borders, indigo accents, and clean typography.
- **Drag-and-Drop Media Upload**: Drop or select media files (`.mp3`, `.wav`, `.m4a`, `.aac`, `.flac`, `.ogg`, `.opus`, `.mp4`, `.mkv`, `.mov`, `.avi`, `.webm`).
- **File Validation & Details**: Instant extension checking with user-friendly error banners, media type classification (Audio vs. Video), file size calculation, replace, and remove capabilities.
- **Transcription Controls**: Language selector (Auto-detect default), local CPU hardware target, and Whisper model picker (Tiny, Base, Small).
- **Interactive Results Workspace**:
  - **Full Transcript Tab**: Formatted continuous text with word count, character count, and real-time search filtering.
  - **Subtitle Segments Tab**: Timestamped subtitle segment table with start/end timecodes and segment durations.
- **Client-Side Subtitle Exporter**: Download ready-to-use `.txt`, `.srt`, and `.vtt` files directly from the browser, or copy text to clipboard with instant toast notifications.
- **Job History**: View recent mock jobs with status badges, option to view past transcripts, and a built-in empty state toggle for UI verification.
- **Responsive Layout**: Desktop, tablet, and mobile drawers with keyboard-accessible controls and visible focus rings.

---

## Tech Stack

- **Framework**: [React 18](https://react.dev/)
- **Build Tool**: [Vite 6](https://vitejs.dev/)
- **Styling**: [Tailwind CSS 3](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)

---

## Project Structure

```
voxsub/
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css
│   ├── components/
│   │   ├── common/
│   │   │   ├── EmptyState.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   └── Toast.jsx
│   │   ├── config/
│   │   │   └── TranscriptionSettings.jsx
│   │   ├── history/
│   │   │   └── RecentJobs.jsx
│   │   ├── layout/
│   │   │   ├── AppLayout.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── Topbar.jsx
│   │   ├── results/
│   │   │   ├── ExportMenu.jsx
│   │   │   ├── ProcessingStatus.jsx
│   │   │   ├── SubtitleSegments.jsx
│   │   │   └── TranscriptViewer.jsx
│   │   └── upload/
│   │       ├── FileDetails.jsx
│   │       └── UploadDropzone.jsx
│   ├── data/
│   │   └── mockData.js
│   ├── services/
│   │   └── transcriptionService.js
│   └── utils/
│       ├── exportFormatter.js
│       └── fileValidation.js
```

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Launch Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 3. Build for Production

```bash
npm run build
```

The compiled production bundle will be generated in `dist/`.

---

## Service Layer & Backend Readiness

Presentation components in VoxSub are decoupled from backend calls via `src/services/transcriptionService.js`. In Phase 1, `submitTranscriptionJob` simulates an asynchronous progress lifecycle with progress steps before resolving sample results.

When the backend API (FastAPI / Python Whisper) is attached, `transcriptionService.js` can be updated with `fetch()` calls to `POST /api/transcribe` without needing to change presentation UI components.
