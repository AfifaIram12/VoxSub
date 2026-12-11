import React from 'react';
import { FileQuestion, UploadCloud } from 'lucide-react';

export default function EmptyState({ 
  title = "No transcriptions found", 
  description = "Upload an audio or video file above to get started with local transcription.", 
  actionLabel, 
  onAction 
}) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-navy-700 bg-navy-900/30 rounded-2xl">
      <div className="w-14 h-14 rounded-2xl bg-navy-800 border border-navy-700 flex items-center justify-center mb-4 text-indigo-400">
        <FileQuestion className="w-7 h-7" />
      </div>
      <h3 className="text-base font-semibold text-slate-200 mb-1">{title}</h3>
      <p className="text-sm text-slate-400 max-w-sm mb-6">{description}</p>
      {actionLabel && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-all focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-md shadow-indigo-600/20"
        >
          <UploadCloud className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
