import React, { useRef, useState } from 'react';
import { Clock, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export default function SubtitleTimeline({
  segments = [],
  currentTime = 0,
  duration = 0,
  activeSegmentIndex = -1,
  onSeek,
  onSelectSegment,
  onUpdateBoundary
}) {
  const trackRef = useRef(null);
  const [zoom, setZoom] = useState(1); // 1x, 1.5x, 2x, 3x

  const totalDuration = Math.max(duration, segments.length > 0 ? segments[segments.length - 1].end : 1);

  // Time format helper (mm:ss)
  const formatTimecode = (sec) => {
    if (isNaN(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Generate tick markers
  const numTicks = 8;
  const tickTimes = Array.from({ length: numTicks + 1 }, (_, i) => (totalDuration / numTicks) * i);

  // Handle click on timeline to seek media player
  const handleTrackClick = (e) => {
    if (!trackRef.current || totalDuration <= 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const targetTime = ratio * totalDuration;
    if (onSeek) onSeek(targetTime);
  };

  const playheadPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;
  const activeSegment = segments[activeSegmentIndex] || null;

  return (
    <div className="bg-navy-900 border border-navy-800 rounded-2xl p-4 shadow-xl space-y-3">
      {/* Timeline Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-300">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-400" />
          <span className="font-semibold text-slate-200">Interactive Subtitle Timeline</span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-400">{segments.length} Segments</span>
        </div>

        {/* Zoom & Boundary Nudge Controls */}
        <div className="flex items-center gap-2">
          {activeSegment && onUpdateBoundary && (
            <div className="flex items-center gap-1 bg-navy-950 px-2 py-1 rounded-lg border border-navy-800 text-[11px]">
              <span className="text-slate-400 mr-1">#{activeSegmentIndex + 1} Bounds:</span>
              <button
                onClick={() => onUpdateBoundary(activeSegmentIndex, activeSegment.start - 0.1, activeSegment.end)}
                title="Start -0.1s"
                className="px-1.5 py-0.5 bg-navy-800 hover:bg-navy-700 text-indigo-300 rounded font-bold"
              >
                -0.1s
              </button>
              <button
                onClick={() => onUpdateBoundary(activeSegmentIndex, activeSegment.start + 0.1, activeSegment.end)}
                title="Start +0.1s"
                className="px-1.5 py-0.5 bg-navy-800 hover:bg-navy-700 text-indigo-300 rounded font-bold"
              >
                +0.1s
              </button>
              <span className="text-slate-600 mx-0.5">|</span>
              <button
                onClick={() => onUpdateBoundary(activeSegmentIndex, activeSegment.start, activeSegment.end - 0.1)}
                title="End -0.1s"
                className="px-1.5 py-0.5 bg-navy-800 hover:bg-navy-700 text-cyan-300 rounded font-bold"
              >
                -0.1s
              </button>
              <button
                onClick={() => onUpdateBoundary(activeSegmentIndex, activeSegment.start, activeSegment.end + 0.1)}
                title="End +0.1s"
                className="px-1.5 py-0.5 bg-navy-800 hover:bg-navy-700 text-cyan-300 rounded font-bold"
              >
                +0.1s
              </button>
            </div>
          )}

          {/* Zoom Buttons */}
          <div className="flex items-center gap-1 bg-navy-950 px-1.5 py-1 rounded-lg border border-navy-800">
            <button
              onClick={() => setZoom(Math.max(1, zoom - 0.5))}
              disabled={zoom <= 1}
              title="Zoom Out"
              className="p-1 hover:bg-navy-800 text-slate-400 hover:text-white disabled:opacity-30 rounded"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-slate-300 px-1">{zoom}x</span>
            <button
              onClick={() => setZoom(Math.min(3, zoom + 0.5))}
              disabled={zoom >= 3}
              title="Zoom In"
              className="p-1 hover:bg-navy-800 text-slate-400 hover:text-white disabled:opacity-30 rounded"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Timeline Area */}
      <div className="overflow-x-auto pb-1 select-none">
        <div style={{ width: `${zoom * 100}%`, minWidth: '100%' }}>
          {/* Timecode Ruler */}
          <div className="flex justify-between text-[10px] font-mono text-slate-500 border-b border-navy-800 pb-1 mb-1 px-1">
            {tickTimes.map((tick, idx) => (
              <span key={idx}>{formatTimecode(tick)}</span>
            ))}
          </div>

          {/* Interactive Track */}
          <div
            ref={trackRef}
            onClick={handleTrackClick}
            className="relative h-16 bg-navy-950 border border-navy-800/80 rounded-xl cursor-pointer overflow-hidden shadow-inner group/track"
          >
            {/* Background Grid Lines */}
            <div className="absolute inset-0 flex justify-between pointer-events-none opacity-20">
              {tickTimes.map((_, idx) => (
                <div key={idx} className="h-full border-r border-slate-700"></div>
              ))}
            </div>

            {/* Subtitle Segment Blocks */}
            {segments.map((seg, idx) => {
              const leftPct = (seg.start / totalDuration) * 100;
              const widthPct = Math.max(1.2, ((seg.end - seg.start) / totalDuration) * 100);
              const isActive = idx === activeSegmentIndex;

              return (
                <div
                  key={seg.id || idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSelectSegment) onSelectSegment(idx);
                    if (onSeek) onSeek(seg.start);
                  }}
                  className={`
                    absolute top-2 bottom-2 rounded-lg text-[10px] font-sans px-2 flex items-center justify-between overflow-hidden cursor-pointer transition-all border
                    ${isActive
                      ? 'bg-indigo-600/50 border-indigo-400 text-white shadow-md shadow-indigo-500/30 z-10 ring-2 ring-indigo-400/50'
                      : 'bg-navy-800/80 hover:bg-navy-750 border-navy-700 text-slate-300 hover:border-slate-500 z-0'
                    }
                  `}
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`
                  }}
                  title={`#${idx + 1} (${seg.start.toFixed(2)}s → ${seg.end.toFixed(2)}s): ${seg.text}`}
                >
                  <span className="font-mono font-bold shrink-0 mr-1 text-indigo-300">
                    #{idx + 1}
                  </span>
                  <span className="truncate flex-1 font-medium text-slate-200">
                    {seg.text}
                  </span>
                </div>
              );
            })}

            {/* Playhead Vertical Line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-20 pointer-events-none shadow-[0_0_8px_rgba(244,63,94,0.8)]"
              style={{ left: `${playheadPercent}%` }}
            >
              {/* Playhead Top Pin */}
              <div className="absolute -top-1 -left-1.5 w-3.5 h-3.5 bg-rose-500 rotate-45 rounded-xs"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
