import React from 'react';
import { Clock, Hash, MessageSquare } from 'lucide-react';

export default function SubtitleSegments({ segments }) {
  if (!segments || segments.length === 0) return null;

  function formatTime(seconds) {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(Math.floor(seconds % 60)).padStart(2, '0');
    const ms = String(Math.floor((seconds % 1) * 1000)).padStart(3, '0');
    return `${mm}:${ss}.${ms}`;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
        <span className="flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-indigo-400" /> Total Segments: <strong className="text-slate-200">{segments.length}</strong>
        </span>
        <span>Standard Subtitle Timecode Format</span>
      </div>

      <div className="border border-navy-800 rounded-xl overflow-hidden bg-navy-950/60 max-h-96 overflow-y-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-navy-900/90 border-b border-navy-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              <th className="py-3 px-4 w-12 text-center">#</th>
              <th className="py-3 px-4 w-44">Timestamp (Start → End)</th>
              <th className="py-3 px-4">Segment Text</th>
              <th className="py-3 px-4 w-20 text-right">Duration</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-850 text-xs text-slate-300">
            {segments.map((seg, idx) => {
              const duration = (seg.end - seg.start).toFixed(2);
              return (
                <tr key={seg.id || idx} className="hover:bg-navy-900/50 transition-colors">
                  <td className="py-3 px-4 text-center font-mono text-slate-500 font-medium">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-4 font-mono text-indigo-300 whitespace-nowrap">
                    <span className="bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded">
                      {formatTime(seg.start)} → {formatTime(seg.end)}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-sans text-slate-100 leading-snug">
                    {seg.text}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-400">
                    {duration}s
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
