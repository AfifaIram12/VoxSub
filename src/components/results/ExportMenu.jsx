import React from 'react';
import { Download, Copy, Check, FileText, Subtitles } from 'lucide-react';
import { exportToTxt, exportToSrt, exportToVtt, downloadBlob } from '../../utils/exportFormatter';
import { getExportDownloadUrl } from '../../services/transcriptionService';

export default function ExportMenu({ result, onNotify }) {
  const [copied, setCopied] = React.useState(false);

  if (!result) return null;

  const baseFilename = result.filename
    ? result.filename.replace(/\.[^/.]+$/, '')
    : 'voxsub_transcript';

  const handleCopy = () => {
    if (result.fullText) {
      navigator.clipboard.writeText(result.fullText);
      setCopied(true);
      if (onNotify) onNotify('Transcript copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2500);
    } else {
      if (onNotify) onNotify('No transcript text available to copy.', 'error');
    }
  };

  const handleDownload = (format) => {
    const hasSegments = result.segments && result.segments.length > 0;
    
    let content = '';
    let mime = 'text/plain;charset=utf-8';
    
    if (format === 'txt') {
      content = exportToTxt(result.fullText || (hasSegments ? result.segments.map(s => s.text).join(' ') : ''));
    } else if (format === 'srt') {
      content = exportToSrt(result.segments || []);
    } else if (format === 'vtt') {
      content = exportToVtt(result.segments || []);
      mime = 'text/vtt;charset=utf-8';
    }

    if (!content && !hasSegments) {
      if (onNotify) onNotify('No subtitle content available to export.', 'error');
      return;
    }

    downloadBlob(content, `${baseFilename}.${format}`, mime);
    if (onNotify) onNotify(`Downloaded ${baseFilename}.${format} (UTF-8)`, 'success');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        onClick={handleCopy}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-navy-800 hover:bg-navy-750 border border-navy-700 rounded-lg transition-colors focus:ring-2 focus:ring-indigo-500 focus:outline-none"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-indigo-400" />}
        {copied ? 'Copied!' : 'Copy Text'}
      </button>

      <div className="h-4 w-px bg-navy-700 mx-1 hidden sm:block"></div>

      <button
        onClick={() => handleDownload('txt')}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-navy-800 hover:bg-navy-750 border border-navy-700 rounded-lg transition-colors focus:ring-2 focus:ring-indigo-500 focus:outline-none"
      >
        <FileText className="w-3.5 h-3.5 text-indigo-400" />
        Export TXT
      </button>

      <button
        onClick={() => handleDownload('srt')}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/50 rounded-lg transition-colors focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-sm shadow-indigo-600/20"
      >
        <Subtitles className="w-3.5 h-3.5" />
        Export SRT
      </button>

      <button
        onClick={() => handleDownload('vtt')}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-navy-800 hover:bg-navy-750 border border-navy-700 rounded-lg transition-colors focus:ring-2 focus:ring-indigo-500 focus:outline-none"
      >
        <Download className="w-3.5 h-3.5 text-indigo-400" />
        Export VTT
      </button>
    </div>
  );
}
