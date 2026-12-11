import React from 'react';
import { FileAudio, FileVideo, Trash2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { formatFileSize, getMediaType } from '../../utils/fileValidation';

export default function FileDetails({ file, onRemove, onReplace }) {
  if (!file) return null;

  const ext = file.name.split('.').pop().toLowerCase();
  const mediaType = getMediaType(ext);
  const isVideo = mediaType === 'Video';

  return (
    <div className="bg-navy-900 border border-navy-800 rounded-2xl p-5 shadow-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className={`
            w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border
            ${isVideo 
              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' 
              : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
            }
          `}>
            {isVideo ? <FileVideo className="w-6 h-6" /> : <FileAudio className="w-6 h-6" />}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-slate-100 text-sm truncate max-w-xs sm:max-w-md" title={file.name}>
                {file.name}
              </h4>
              <span className="px-2 py-0.5 text-[10px] uppercase font-mono font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded">
                Valid Format
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
              <span>Size: <strong>{formatFileSize(file.size)}</strong></span>
              <span>•</span>
              <span>Type: <strong>{mediaType} (.{ext})</strong></span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            onClick={onReplace}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-navy-800 hover:bg-navy-750 border border-navy-700 rounded-lg transition-colors focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Replace File
          </button>

          <button
            onClick={onRemove}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-400 bg-rose-950/30 hover:bg-rose-950/60 border border-rose-500/30 rounded-lg transition-colors focus:ring-2 focus:ring-rose-500 focus:outline-none"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
