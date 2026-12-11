export const ALLOWED_EXTENSIONS = [
  'mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'opus',
  'mp4', 'mkv', 'mov', 'avi', 'webm'
];

export const AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'opus'];
export const VIDEO_EXTENSIONS = ['mp4', 'mkv', 'mov', 'avi', 'webm'];

/**
 * Validates a file's extension.
 * NOTE: Frontend extension checking is for UX convenience only and is not a security boundary.
 * The backend will perform strict MIME-type and header inspection.
 */
export function validateFileExtension(file) {
  if (!file || !file.name) {
    return { valid: false, error: 'No file selected.' };
  }

  const parts = file.name.split('.');
  if (parts.length < 2) {
    return { valid: false, error: 'File has no extension. Allowed formats: ' + ALLOWED_EXTENSIONS.join(', ') };
  }

  const ext = parts.pop().toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported format ".${ext}". Allowed extensions: ${ALLOWED_EXTENSIONS.join(', ')}`
    };
  }

  return { valid: true, extension: ext };
}

export function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getMediaType(extension) {
  if (AUDIO_EXTENSIONS.includes(extension)) return 'Audio';
  if (VIDEO_EXTENSIONS.includes(extension)) return 'Video';
  return 'Media';
}
