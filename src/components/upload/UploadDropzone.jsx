import React, { useState, useRef } from 'react';
import { UploadCloud, FileAudio, FileVideo, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { validateFileExtension, ALLOWED_EXTENSIONS } from '../../utils/fileValidation';

export default function UploadDropzone({ onFileSelected, selectedFile, error, setError }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file) => {
    setError(null);
    const validation = validateFileExtension(file);

    if (!validation.valid) {
      setError(validation.error);
      onFileSelected(null);
      return;
    }

    onFileSelected(file);
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        tabIndex={0}
        role="button"
        aria-label="Upload audio or video file"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`
          relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/80
          ${isDragging 
            ? 'border-indigo-500 bg-indigo-500/10 scale-[1.005]' 
            : 'border-navy-700 bg-navy-900/40 hover:border-navy-600 hover:bg-navy-900/60'
          }
          ${error ? 'border-rose-500/60 bg-rose-950/20' : ''}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_EXTENSIONS.map(ext => `.${ext}`).join(',')}
          onChange={handleFileInputChange}
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center space-y-4">
          <div className={`
            w-16 h-16 rounded-2xl flex items-center justify-center transition-transform duration-200
            ${isDragging ? 'bg-indigo-600 text-white scale-110' : 'bg-navy-800 border border-navy-700 text-indigo-400'}
          `}>
            <UploadCloud className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold text-slate-100">
              Drag & drop your audio or video file here
            </h3>
            <p className="text-xs text-slate-400">
              or <span className="text-indigo-400 font-medium hover:underline">browse from your computer</span>
            </p>
          </div>

          {/* Formats Pills */}
          <div className="pt-2 flex flex-wrap justify-center gap-1.5 max-w-lg">
            {ALLOWED_EXTENSIONS.map((ext) => (
              <span 
                key={ext} 
                className="px-2 py-0.5 text-[10px] uppercase font-mono font-medium bg-navy-800/80 border border-navy-700 text-slate-400 rounded-md"
              >
                .{ext}
              </span>
            ))}
          </div>

          <div className="text-[11px] text-slate-500 max-w-md pt-1 flex items-center justify-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Frontend extension check applied. Full security MIME verification occurs on backend upload.</span>
          </div>
        </div>
      </div>

      {/* Validation Error Display */}
      {error && (
        <div className="p-4 bg-rose-950/60 border border-rose-500/30 rounded-xl flex items-start gap-3 text-rose-200 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <strong className="font-semibold block text-rose-300">Invalid File Selected</strong>
            <p className="text-xs text-rose-200/90">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
