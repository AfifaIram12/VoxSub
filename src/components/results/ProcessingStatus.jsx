import React from 'react';
import { Loader2, Cpu, Clock, AlertCircle } from 'lucide-react';

export default function ProcessingStatus({ progress, onCancel }) {
  if (!progress) return null;

  const isQueued = progress.status === 'queued';
  const isUploading = progress.status === 'uploading';

  return (
    <div className="bg-navy-900 border border-indigo-500/30 rounded-2xl p-6 shadow-2xl space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div>
            <h4 className="font-semibold text-slate-100 text-sm">
              {isUploading ? 'Uploading Media' : isQueued ? 'Job Queued' : 'Speech Recognition In Progress'}
            </h4>
            <p className="text-xs text-slate-400 font-mono">{progress.message}</p>
          </div>
        </div>

        <span className="text-xs font-mono px-2.5 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded-md">
          {progress.status ? progress.status.toUpperCase() : 'ACTIVE'}
        </span>
      </div>

      {/* Indeterminate Activity Progress Bar (Real activity indicator without fake percentage) */}
      <div className="w-full bg-navy-950 border border-navy-800 rounded-full h-2.5 overflow-hidden p-0.5 relative">
        <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 h-full rounded-full w-2/3 animate-[pulse_1.5s_ease-in-out_infinite]" />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400 pt-1">
        <span className="flex items-center gap-1.5 font-mono">
          <Cpu className="w-3.5 h-3.5 text-indigo-400" /> faster-whisper (Local CPU int8)
        </span>
        <span className="flex items-center gap-1 text-[11px] text-slate-500">
          <Clock className="w-3 h-3 text-slate-400" /> CPU processing speed depends on recording length
        </span>
      </div>
    </div>
  );
}
