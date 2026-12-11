import React, { useState, useEffect, useMemo, useRef } from 'react';
import MediaPlayer from './MediaPlayer';
import SubtitlePreview from './SubtitlePreview';
import SubtitleTimeline from './SubtitleTimeline';
import SubtitleSegment from './SubtitleSegment';
import ExportMenu from '../results/ExportMenu';
import { updateJobSegments, getMediaStreamUrl } from '../../services/transcriptionService';
import {
  Save, RotateCcw, Plus, AlertTriangle, CheckCircle2,
  Film, FileAudio, Sliders, Subtitles
} from 'lucide-react';

export default function SubtitleEditor({
  result,
  selectedFile = null,
  onUpdateResult,
  onNotify
}) {
  const [segments, setSegments] = useState([]);
  const [savedSegments, setSavedSegments] = useState([]);
  const [originalSegments, setOriginalSegments] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isSaving, setIsSaving] = useState(false);
  const [previewStyling, setPreviewStyling] = useState({
    fontSize: 'md',
    color: '#ffffff',
    bgOpacity: 'medium',
    position: 'bottom'
  });

  const listContainerRef = useRef(null);

  // Initialize segments from job result
  useEffect(() => {
    if (result && result.segments) {
      const initial = result.segments.map((s, idx) => ({
        id: s.id || idx + 1,
        start: parseFloat(s.start) || 0,
        end: parseFloat(s.end) || 0,
        text: s.text || ''
      }));
      setSegments(initial);
      setSavedSegments(initial);
      setOriginalSegments(result.original_segments || initial);

      if (result.duration) {
        const parsedDur = parseFloat(result.duration);
        if (!isNaN(parsedDur) && parsedDur > 0) {
          setDuration(parsedDur);
        }
      }
    }
  }, [result?.jobId]);

  // Determine media source and media type
  const { mediaSrc, mediaType } = useMemo(() => {
    const filename = result?.filename || selectedFile?.name || '';
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const isVideo = ['mp4', 'mkv', 'mov', 'avi', 'webm'].includes(ext);

    let src = '';
    if (selectedFile) {
      src = URL.createObjectURL(selectedFile);
    } else if (result?.jobId) {
      src = getMediaStreamUrl(result.jobId);
    }

    return {
      mediaSrc: src,
      mediaType: isVideo ? 'video' : 'audio'
    };
  }, [selectedFile, result?.jobId, result?.filename]);

  // Clean up blob URL on unmount
  useEffect(() => {
    return () => {
      if (selectedFile && mediaSrc && mediaSrc.startsWith('blob:')) {
        URL.revokeObjectURL(mediaSrc);
      }
    };
  }, [mediaSrc, selectedFile]);

  // Determine active segment index based on currentTime
  const activeSegmentIndex = useMemo(() => {
    return segments.findIndex(
      (s) => currentTime >= s.start && currentTime <= s.end
    );
  }, [segments, currentTime]);

  const activeSegment = activeSegmentIndex >= 0 ? segments[activeSegmentIndex] : null;

  // Validate all segments
  const validationErrors = useMemo(() => {
    const errors = {};
    segments.forEach((seg, idx) => {
      if (seg.start < 0) {
        errors[idx] = 'Start time must be non-negative (≥ 0s).';
      } else if (seg.end <= seg.start) {
        errors[idx] = `Start time (${seg.start.toFixed(2)}s) must be strictly less than end time (${seg.end.toFixed(2)}s).`;
      } else if (duration > 0 && seg.start > duration + 5.0) {
        errors[idx] = `Segment start exceeds media duration (${duration.toFixed(2)}s).`;
      }
    });
    return errors;
  }, [segments, duration]);

  const hasErrors = Object.keys(validationErrors).length > 0;

  // Track unsaved changes
  const hasUnsavedChanges = useMemo(() => {
    if (segments.length !== savedSegments.length) return true;
    return JSON.stringify(segments) !== JSON.stringify(savedSegments);
  }, [segments, savedSegments]);

  // Segment Operations
  const handleUpdateSegment = (index, updatedFields) => {
    setSegments((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...updatedFields };
      return next;
    });
  };

  const handleUpdateBoundary = (index, newStart, newEnd) => {
    setSegments((prev) => {
      const next = [...prev];
      if (index >= 0 && index < next.length) {
        next[index] = {
          ...next[index],
          start: Math.max(0, Math.round(newStart * 100) / 100),
          end: Math.max(0, Math.round(newEnd * 100) / 100)
        };
      }
      return next;
    });
  };

  const handleDeleteSegment = (index) => {
    setSegments((prev) => {
      const next = prev.filter((_, i) => i !== index);
      // Re-index remaining segments
      return next.map((seg, i) => ({ ...seg, id: i + 1 }));
    });
  };

  const handleAddSegment = (afterIndex = -1) => {
    setSegments((prev) => {
      let newStart = 0;
      let newEnd = 2.0;

      if (afterIndex >= 0 && afterIndex < prev.length) {
        newStart = prev[afterIndex].end;
        newEnd = Math.round((newStart + 2.0) * 100) / 100;
        if (duration > 0 && newEnd > duration) {
          newEnd = duration;
        }
      } else if (prev.length > 0) {
        newStart = prev[prev.length - 1].end;
        newEnd = Math.round((newStart + 2.0) * 100) / 100;
      }

      const newSeg = {
        id: prev.length + 1,
        start: newStart,
        end: newEnd,
        text: 'New subtitle text'
      };

      const next = [...prev];
      if (afterIndex >= 0 && afterIndex < prev.length) {
        next.splice(afterIndex + 1, 0, newSeg);
      } else {
        next.push(newSeg);
      }

      // Re-index
      return next.map((seg, i) => ({ ...seg, id: i + 1 }));
    });
  };

  const handleSplitSegment = (index) => {
    const target = segments[index];
    if (!target) return;

    const words = target.text.trim().split(/\s+/);
    let text1 = target.text;
    let text2 = '...';

    if (words.length > 1) {
      const midWord = Math.ceil(words.length / 2);
      text1 = words.slice(0, midWord).join(' ');
      text2 = words.slice(midWord).join(' ');
    }

    const midTime = Math.round(((target.start + target.end) / 2) * 100) / 100;

    const seg1 = {
      id: index + 1,
      start: target.start,
      end: midTime,
      text: text1
    };

    const seg2 = {
      id: index + 2,
      start: midTime,
      end: target.end,
      text: text2
    };

    setSegments((prev) => {
      const next = [...prev];
      next.splice(index, 1, seg1, seg2);
      return next.map((seg, i) => ({ ...seg, id: i + 1 }));
    });
  };

  const handleMergeSegment = (index) => {
    if (index < 0 || index >= segments.length - 1) return;

    const current = segments[index];
    const nextSeg = segments[index + 1];

    const merged = {
      id: current.id,
      start: current.start,
      end: nextSeg.end,
      text: `${current.text.trim()} ${nextSeg.text.trim()}`
    };

    setSegments((prev) => {
      const next = [...prev];
      next.splice(index, 2, merged);
      return next.map((seg, i) => ({ ...seg, id: i + 1 }));
    });
  };

  const handleRevert = () => {
    setSegments(savedSegments);
    if (onNotify) onNotify('Restored to last saved version.', 'info');
  };

  const handleSaveToBackend = async () => {
    if (!result?.jobId) {
      if (onNotify) onNotify('Cannot save: No valid job ID found.', 'error');
      return;
    }

    if (hasErrors) {
      if (onNotify) onNotify('Please fix timestamp validation errors before saving.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const resp = await updateJobSegments(result.jobId, segments);
      setSavedSegments(segments);
      setIsSaving(false);

      if (onNotify) onNotify('Subtitle changes saved to database successfully!', 'success');

      // Update parent result object
      if (onUpdateResult && resp.job) {
        onUpdateResult({
          ...result,
          segments: resp.job.segments || segments,
          fullText: resp.job.transcript || ''
        });
      }
    } catch (err) {
      setIsSaving(false);
      if (onNotify) onNotify(err.message || 'Failed to save subtitles.', 'error');
    }
  };

  // Keyboard shortcut listener (Space to play/pause, Arrow keys to seek)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept if user is typing in input or textarea
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setCurrentTime((prev) => Math.max(0, prev - 5));
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setCurrentTime((prev) => Math.min(duration || 99999, prev + 5));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [duration]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Editor Action Bar (Unsaved Changes & Export Menu) */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-navy-900 border border-navy-800 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Subtitles className="w-5 h-5 text-indigo-400" />
            <h4 className="font-bold text-slate-100 text-sm sm:text-base">Interactive Subtitle Studio</h4>
          </div>

          {hasUnsavedChanges ? (
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium rounded-full">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              Unsaved Edits
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Saved to SQLite
            </span>
          )}

          {hasErrors && (
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono font-medium rounded-full">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              {Object.keys(validationErrors).length} Error(s)
            </span>
          )}
        </div>

        {/* Save & Revert Actions */}
        <div className="flex items-center gap-2">
          {hasUnsavedChanges && (
            <button
              onClick={handleRevert}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-navy-800 hover:bg-navy-750 border border-navy-750 rounded-xl transition-colors focus:outline-none"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              Revert
            </button>
          )}

          <button
            onClick={handleSaveToBackend}
            disabled={isSaving || hasErrors || !hasUnsavedChanges}
            className={`
              flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all shadow-md focus:outline-none
              ${hasErrors || !hasUnsavedChanges
                ? 'bg-navy-800 text-slate-500 border border-navy-750 cursor-not-allowed opacity-70'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/50 shadow-indigo-600/30'
              }
            `}
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? 'Saving...' : 'Save Subtitles'}
          </button>

          <div className="h-4 w-px bg-navy-800 mx-1"></div>

          {/* Export Menu with Edited Segments */}
          <ExportMenu
            result={{
              ...result,
              segments: segments,
              fullText: segments.map((s) => s.text).join(' ')
            }}
            onNotify={onNotify}
          />
        </div>
      </div>

      {/* Grid: Player & Preview on Left, Segments Editor on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Media Player & Audio Teleprompter (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <MediaPlayer
            src={mediaSrc}
            mediaType={mediaType}
            currentTime={currentTime}
            duration={duration}
            isPlaying={isPlaying}
            onTimeUpdate={(t) => setCurrentTime(t)}
            onDurationChange={(d) => setDuration(d)}
            onPlayPause={(p) => setIsPlaying(p)}
            onSeek={(t) => setCurrentTime(t)}
            onPlaybackRateChange={(r) => setPlaybackRate(r)}
            playbackRate={playbackRate}
          >
            {mediaType === 'video' && (
              <SubtitlePreview
                activeSubtitle={activeSegment}
                mediaType="video"
                styling={previewStyling}
                onUpdateStyling={setPreviewStyling}
                currentTime={currentTime}
              />
            )}
          </MediaPlayer>

          {/* If audio file: render active subtitle card alongside */}
          {mediaType === 'audio' && (
            <SubtitlePreview
              activeSubtitle={activeSegment}
              mediaType="audio"
              allSegments={segments}
              currentTime={currentTime}
            />
          )}
        </div>

        {/* Right Column: Subtitle Segments List & Actions (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400">
              Total Segments: <strong className="text-slate-200">{segments.length}</strong>
            </span>

            <button
              onClick={() => handleAddSegment(segments.length - 1)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New Segment
            </button>
          </div>

          {/* Scrollable Segments List */}
          <div
            ref={listContainerRef}
            className="space-y-3 max-h-[520px] overflow-y-auto pr-1 select-text"
          >
            {segments.length === 0 ? (
              <div className="p-8 text-center bg-navy-950/60 border border-navy-800 rounded-2xl text-slate-400 text-xs space-y-3">
                <p>No subtitle segments present in this project.</p>
                <button
                  onClick={() => handleAddSegment(-1)}
                  className="px-3 py-2 bg-indigo-600 text-white rounded-lg font-medium"
                >
                  Create First Segment
                </button>
              </div>
            ) : (
              segments.map((seg, idx) => (
                <SubtitleSegment
                  key={seg.id || idx}
                  segment={seg}
                  index={idx}
                  isActive={idx === activeSegmentIndex}
                  isSelected={idx === activeSegmentIndex}
                  validationError={validationErrors[idx] || null}
                  mediaDuration={duration}
                  onUpdate={handleUpdateSegment}
                  onDelete={handleDeleteSegment}
                  onAddAfter={handleAddSegment}
                  onSplit={handleSplitSegment}
                  onMerge={handleMergeSegment}
                  onPlayFrom={(t) => {
                    setCurrentTime(t);
                    setIsPlaying(true);
                  }}
                  canMerge={idx < segments.length - 1}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Full Width: Interactive Timeline */}
      <div>
        <SubtitleTimeline
          segments={segments}
          currentTime={currentTime}
          duration={duration}
          activeSegmentIndex={activeSegmentIndex}
          onSeek={(t) => setCurrentTime(t)}
          onSelectSegment={(idx) => {
            if (segments[idx]) {
              setCurrentTime(segments[idx].start);
            }
          }}
          onUpdateBoundary={handleUpdateBoundary}
        />
      </div>
    </div>
  );
}
