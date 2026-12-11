import React, { useState } from 'react';
import {
  Play, Trash2, Scissors, GitMerge, Plus, AlertCircle,
  Clock, Hash, Sparkles
} from 'lucide-react';

export default function SubtitleSegment({
  segment,
  index,
  isActive = false,
  isSelected = false,
  validationError = null,
  onUpdate,
  onDelete,
  onAddAfter,
  onSplit,
  onMerge,
  onPlayFrom,
  canMerge = true,
  mediaDuration = 0
}) {
  const [isEditingTimes, setIsEditingTimes] = useState(false);
  const [startInput, setStartInput] = useState(segment.start.toFixed(2));
  const [endInput, setEndInput] = useState(segment.end.toFixed(2));

  // Sync inputs if segment prop changes externally
  React.useEffect(() => {
    setStartInput(segment.start.toFixed(2));
    setEndInput(segment.end.toFixed(2));
  }, [segment.start, segment.end]);

  const handleTextChange = (e) => {
    if (onUpdate) {
      onUpdate(index, { text: e.target.value });
    }
  };

  const handleApplyTimes = () => {
    const parsedStart = parseFloat(startInput);
    const parsedEnd = parseFloat(endInput);
    if (!isNaN(parsedStart) && !isNaN(parsedEnd) && onUpdate) {
      onUpdate(index, {
        start: Math.round(parsedStart * 100) / 100,
        end: Math.round(parsedEnd * 100) / 100
      });
    }
    setIsEditingTimes(false);
  };

  const handleKeyDownTimes = (e) => {
    if (e.key === 'Enter') {
      handleApplyTimes();
    } else if (e.key === 'Escape') {
      setStartInput(segment.start.toFixed(2));
      setEndInput(segment.end.toFixed(2));
      setIsEditingTimes(false);
    }
  };

  const duration = (segment.end - segment.start).toFixed(2);

  return (
    <div
      className={`
        p-4 rounded-xl border transition-all duration-150 space-y-3 relative
        ${isActive
          ? 'bg-navy-850/90 border-indigo-500/80 shadow-lg shadow-indigo-600/10 ring-1 ring-indigo-500/50'
          : isSelected
          ? 'bg-navy-850/60 border-slate-600'
          : 'bg-navy-900/60 hover:bg-navy-850/40 border-navy-800'
        }
        ${validationError ? 'border-rose-500/80 bg-rose-950/20' : ''}
      `}
    >
      {/* Top Bar: Index, Timestamps, Duration & Quick Play */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800 pb-2.5">
        <div className="flex items-center gap-2">
          {/* Index Badge */}
          <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
            isActive ? 'bg-indigo-600 text-white' : 'bg-navy-800 text-slate-300'
          }`}>
            #{index + 1}
          </span>

          {/* Timestamp Editor / Badge */}
          {isEditingTimes ? (
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <input
                type="number"
                step="0.05"
                min="0"
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                onKeyDown={handleKeyDownTimes}
                className="w-16 px-1.5 py-0.5 bg-navy-950 border border-indigo-500 rounded text-slate-100 focus:outline-none"
                placeholder="Start"
              />
              <span className="text-slate-400">→</span>
              <input
                type="number"
                step="0.05"
                min="0"
                value={endInput}
                onChange={(e) => setEndInput(e.target.value)}
                onKeyDown={handleKeyDownTimes}
                className="w-16 px-1.5 py-0.5 bg-navy-950 border border-indigo-500 rounded text-slate-100 focus:outline-none"
                placeholder="End"
              />
              <button
                onClick={handleApplyTimes}
                className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[11px] font-bold"
              >
                Apply
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditingTimes(true)}
              title="Click to edit timestamps"
              className="group/time flex items-center gap-1.5 px-2 py-0.5 bg-navy-950 hover:bg-navy-800 border border-navy-750 rounded text-xs font-mono text-indigo-300 transition-colors"
            >
              <Clock className="w-3 h-3 text-indigo-400" />
              <span>{segment.start.toFixed(2)}s → {segment.end.toFixed(2)}s</span>
              <span className="text-[10px] text-slate-500 group-hover/time:text-indigo-400 underline ml-1">edit</span>
            </button>
          )}

          <span className="text-xs font-mono text-slate-400">
            ({duration}s)
          </span>
        </div>

        {/* Action Buttons: Play, Split, Merge, Add After, Delete */}
        <div className="flex items-center gap-1">
          {/* Jump to start */}
          <button
            onClick={() => onPlayFrom && onPlayFrom(segment.start)}
            title="Jump to subtitle start"
            className="p-1.5 hover:bg-navy-800 text-slate-400 hover:text-indigo-300 rounded-lg transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
          </button>

          {/* Split */}
          <button
            onClick={() => onSplit && onSplit(index)}
            title="Split subtitle into two segments"
            className="p-1.5 hover:bg-navy-800 text-slate-400 hover:text-cyan-300 rounded-lg transition-colors"
          >
            <Scissors className="w-3.5 h-3.5" />
          </button>

          {/* Merge with next */}
          {canMerge && (
            <button
              onClick={() => onMerge && onMerge(index)}
              title="Merge with next subtitle segment"
              className="p-1.5 hover:bg-navy-800 text-slate-400 hover:text-emerald-300 rounded-lg transition-colors"
            >
              <GitMerge className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Add after */}
          <button
            onClick={() => onAddAfter && onAddAfter(index)}
            title="Insert new segment after this one"
            className="p-1.5 hover:bg-navy-800 text-slate-400 hover:text-amber-300 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {/* Delete */}
          <button
            onClick={() => onDelete && onDelete(index)}
            title="Delete this segment"
            className="p-1.5 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Subtitle Text Area */}
      <div>
        <textarea
          rows={2}
          value={segment.text}
          onChange={handleTextChange}
          placeholder="Enter subtitle text..."
          className="w-full bg-navy-950/80 border border-navy-800 focus:border-indigo-500 rounded-lg p-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none transition-colors"
        />
      </div>

      {/* Validation Error Banner */}
      {validationError && (
        <div className="flex items-center gap-2 p-2 bg-rose-950/60 border border-rose-500/40 rounded-lg text-xs text-rose-300 font-mono">
          <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
}
