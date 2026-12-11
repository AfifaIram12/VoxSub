const API_BASE_URL = 'http://127.0.0.1:8000/api';

/**
 * Service Layer for VoxSub API Communication.
 * Connects frontend to FastAPI backend and faster-whisper background execution.
 */

export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, { method: 'GET' });
    if (!res.ok) {
      return { connected: false, mode: 'Backend Error', error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return {
      connected: true,
      status: data.status,
      backend: data.backend,
      database: data.database,
      engine: data.engine,
      model: data.default_model,
      device: data.device,
      computeType: data.compute_type
    };
  } catch (err) {
    return {
      connected: false,
      mode: 'Disconnected',
      error: 'Backend API server unreachable (Ensure uvicorn is running on http://127.0.0.1:8000)'
    };
  }
}

export async function fetchRecentJobs() {
  try {
    const res = await fetch(`${API_BASE_URL}/jobs`);
    if (!res.ok) {
      throw new Error(`Failed to fetch jobs: HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.jobs || [];
  } catch (err) {
    console.warn('Backend job retrieval error:', err);
    return [];
  }
}

export async function fetchJobById(jobId) {
  const res = await fetch(`${API_BASE_URL}/jobs/${jobId}`);
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || `Failed to fetch job ${jobId}`);
  }
  return await res.json();
}

/**
 * Submits file and polls for real faster-whisper completion without fabricating percentage.
 */
export async function submitTranscriptionJob(file, settings, onStatusUpdate) {
  if (onStatusUpdate) {
    onStatusUpdate({ status: 'uploading', message: 'Streaming media to server...' });
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('language', settings.language || 'auto');
  formData.append('model', settings.model || 'base');

  const res = await fetch(`${API_BASE_URL}/transcribe`, {
    method: 'POST',
    body: formData
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({ detail: `Upload failed (HTTP ${res.status})` }));
    throw new Error(errData.detail || 'Upload failed');
  }

  const uploadResp = await res.json();
  const jobId = uploadResp.job_id;

  if (onStatusUpdate) {
    onStatusUpdate({ status: 'queued', message: 'Queued in background worker pool...' });
  }

  // Poll job status until completed or failed (max 15 minutes for long CPU audio)
  const pollIntervalMs = 2000;
  const maxAttempts = 450;
  let attempts = 0;

  while (attempts < maxAttempts) {
    await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
    attempts++;

    try {
      const jobData = await fetchJobById(jobId);

      if (jobData.status === 'processing') {
        if (onStatusUpdate) {
          onStatusUpdate({
            status: 'processing',
            message: `Transcribing with faster-whisper on CPU (${(settings.model || 'base').toUpperCase()})...`
          });
        }
      } else if (jobData.status === 'completed') {
        if (onStatusUpdate) {
          onStatusUpdate({ status: 'completed', message: 'Transcription complete!' });
        }
        return {
          jobId: jobData.id,
          filename: jobData.original_filename,
          fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
          duration: jobData.duration ? `${jobData.duration}s` : 'N/A',
          language: jobData.language 
            ? `${jobData.language.toUpperCase()}${jobData.language_confidence ? ` (${(jobData.language_confidence * 100).toFixed(1)}% conf)` : ''}`
            : 'auto',
          engine: `faster-whisper (${settings.model || 'base'}) - CPU`,
          processedAt: jobData.created_at,
          status: 'completed',
          fullText: jobData.transcript || '(No speech detected in audio)',
          segments: jobData.segments || []
        };
      } else if (jobData.status === 'failed') {
        throw new Error(jobData.error_message || 'Transcription job failed.');
      }
    } catch (err) {
      if (err.message && err.message.includes('Transcription error')) {
        throw err;
      }
      console.warn('Polling check error, retrying...', err);
    }
  }

  throw new Error('Transcription timed out after 15 minutes.');
}

export function getExportDownloadUrl(jobId, format) {
  return `${API_BASE_URL}/jobs/${jobId}/download?format=${format}`;
}

export function getMediaStreamUrl(jobId) {
  return `${API_BASE_URL}/jobs/${jobId}/media`;
}

export async function fetchJobSegments(jobId) {
  const res = await fetch(`${API_BASE_URL}/jobs/${jobId}/segments`);
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || `Failed to fetch segments for job ${jobId}`);
  }
  return await res.json();
}

export async function updateJobSegments(jobId, segments) {
  const res = await fetch(`${API_BASE_URL}/jobs/${jobId}/segments`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ segments })
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    let msg = errData.detail || `Failed to save subtitle segments (HTTP ${res.status})`;
    if (Array.isArray(errData.detail)) {
      msg = errData.detail.map(d => d.msg || JSON.stringify(d)).join('; ');
    }
    throw new Error(msg);
  }

  return await res.json();
}
