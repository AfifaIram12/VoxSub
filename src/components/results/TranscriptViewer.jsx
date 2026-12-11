import React from 'react';
import { AlignLeft, Search } from 'lucide-react';

export default function TranscriptViewer({ result }) {
  const [searchTerm, setSearchTerm] = React.useState('');

  if (!result || !result.fullText) return null;

  const wordCount = result.fullText.split(/\s+/).filter(Boolean).length;
  const charCount = result.fullText.length;

  const getHighlightedText = (text, highlight) => {
    if (!highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return parts.map((part, i) => 
      part.toLowerCase() === highlight.toLowerCase() ? (
        <mark key={i} className="bg-amber-400/30 text-amber-200 rounded px-0.5">{part}</mark>
      ) : part
    );
  };

  return (
    <div className="space-y-4">
      {/* Transcript Stats & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-navy-950/60 p-3.5 border border-navy-800 rounded-xl">
        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
          <span className="flex items-center gap-1">
            <AlignLeft className="w-3.5 h-3.5 text-indigo-400" /> Words: <strong className="text-slate-200">{wordCount}</strong>
          </span>
          <span>•</span>
          <span>Characters: <strong className="text-slate-200">{charCount}</strong></span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search transcript..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full sm:w-56 bg-navy-900 border border-navy-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Main Text Content */}
      <div className="p-6 bg-navy-950/80 border border-navy-800 rounded-xl text-slate-200 text-sm leading-relaxed font-sans max-h-96 overflow-y-auto whitespace-pre-wrap">
        {getHighlightedText(result.fullText, searchTerm)}
      </div>
    </div>
  );
}
