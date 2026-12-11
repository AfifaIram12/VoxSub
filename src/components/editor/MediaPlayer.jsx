import React, { useRef, useState, useEffect } from 'react';
import {
  Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX,
  Maximize2, Gauge, Music, Video as VideoIcon
} from 'lucide-react';

export default function MediaPlayer({
  src,
  mediaType = 'audio', // 'video' | 'audio'
  currentTime = 0,
  duration = 0,
  isPlaying = false,
  onTimeUpdate,
  onDurationChange,
  onPlayPause,
  onSeek,
  onPlaybackRateChange,
  playbackRate = 1.0,
  children
}) {
  const mediaRef = useRef(null);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  const speedOptions = [0.75, 1.0, 1.25, 1.5, 2.0];

  // Sync playback rate with media element
  useEffect(() => {
    if (mediaRef.current) {
      mediaRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Handle external seek requests
  useEffect(() => {
    if (mediaRef.current && Math.abs(mediaRef.current.currentTime - currentTime) > 0.4) {
      mediaRef.current.currentTime = currentTime;
    }
  }, [currentTime]);

  // Handle external play/pause requests
  useEffect(() => {
    if (!mediaRef.current) return;
    if (isPlaying && mediaRef.current.paused) {
      mediaRef.current.play().catch(() => {});
    } else if (!isPlaying && !mediaRef.current.paused) {
      mediaRef.current.pause();
    }
  }, [isPlaying]);

  const handleTimeUpdate = () => {
    if (mediaRef.current && onTimeUpdate) {
      onTimeUpdate(mediaRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (mediaRef.current && onDurationChange) {
      const dur = mediaRef.current.duration;
      if (dur && !isNaN(dur) && isFinite(dur)) {
        onDurationChange(dur);
      }
    }
  };

  const togglePlay = () => {
    if (!mediaRef.current) return;
    if (mediaRef.current.paused) {
      mediaRef.current.play().catch(() => {});
      if (onPlayPause) onPlayPause(true);
    } else {
      mediaRef.current.pause();
      if (onPlayPause) onPlayPause(false);
    }
  };

  const handleSeek = (newTime) => {
    const clampedTime = Math.max(0, Math.min(newTime, duration || 99999));
    if (mediaRef.current) {
      mediaRef.current.currentTime = clampedTime;
    }
    if (onSeek) onSeek(clampedTime);
  };

  const handleSkip = (seconds) => {
    if (!mediaRef.current) return;
    const target = Math.max(0, Math.min(mediaRef.current.currentTime + seconds, duration || 99999));
    handleSeek(target);
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (mediaRef.current) {
      mediaRef.current.volume = val;
      mediaRef.current.muted = val === 0;
    }
    setIsMuted(val === 0);
  };

  const toggleMute = () => {
    if (!mediaRef.current) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    mediaRef.current.muted = nextMuted;
    if (!nextMuted && volume === 0) {
      setVolume(0.5);
      mediaRef.current.volume = 0.5;
    }
  };

  const toggleFullscreen = () => {
    if (!mediaRef.current) return;
    if (mediaRef.current.requestFullscreen) {
      mediaRef.current.requestFullscreen();
    } else if (mediaRef.current.webkitRequestFullscreen) {
      mediaRef.current.webkitRequestFullscreen();
    }
  };

  const formatTime = (secs) => {
    if (isNaN(secs) || secs < 0) secs = 0;
    const mins = Math.floor(secs / 60);
    const remainderSecs = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${String(mins).padStart(2, '0')}:${String(remainderSecs).padStart(2, '0')}.${ms}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="bg-navy-950 border border-navy-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
      {/* Media Screen Area */}
      <div className="relative bg-black w-full aspect-video max-h-[380px] flex items-center justify-center overflow-hidden group">
        {mediaType === 'video' ? (
          <video
            ref={mediaRef}
            src={src}
            className="w-full h-full object-contain"
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onPlay={() => onPlayPause && onPlayPause(true)}
            onPause={() => onPlayPause && onPlayPause(false)}
            onEnded={() => onPlayPause && onPlayPause(false)}
            playsInline
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-navy-950 to-black p-6">
            <audio
              ref={mediaRef}
              src={src}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onPlay={() => onPlayPause && onPlayPause(true)}
              onPause={() => onPlayPause && onPlayPause(false)}
              onEnded={() => onPlayPause && onPlayPause(false)}
            />
            <div className="relative flex items-center justify-center">
              <div className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${
                isPlaying ? 'bg-indigo-600/30 scale-105 shadow-lg shadow-indigo-500/20 ring-4 ring-indigo-500/30 animate-pulse' : 'bg-navy-800/80 border border-navy-700'
              }`}>
                <Music className={`w-10 h-10 ${isPlaying ? 'text-indigo-400' : 'text-slate-400'}`} />
              </div>
            </div>
            <span className="text-xs font-mono text-slate-400 mt-4 tracking-wider uppercase flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'}`}></span>
              {isPlaying ? 'Playing Audio' : 'Audio Ready'}
            </span>
          </div>
        )}

        {/* Subtitle Overlay Slot (Active subtitle rendered over video or top of audio) */}
        {children}
      </div>

      {/* Scrubber / Progress Bar */}
      <div className="px-4 pt-3 pb-1 bg-navy-900/90 border-t border-navy-800">
        <div className="relative group/scrub flex items-center cursor-pointer">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.05}
            value={currentTime}
            onChange={(e) => handleSeek(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-navy-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 focus:outline-none"
            style={{
              background: `linear-gradient(to right, #6366f1 ${progressPercent}%, #1e293b ${progressPercent}%)`
            }}
          />
        </div>
      </div>

      {/* Control Bar */}
      <div className="px-4 py-3 bg-navy-900 flex flex-wrap items-center justify-between gap-3 text-slate-200">
        {/* Left: Playback Controls & Timestamps */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => handleSkip(-5)}
            title="Skip backward 5 seconds (Left Arrow)"
            className="p-1.5 hover:bg-navy-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors focus:outline-none"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={togglePlay}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-all shadow-md shadow-indigo-600/30 focus:outline-none"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            onClick={() => handleSkip(5)}
            title="Skip forward 5 seconds (Right Arrow)"
            className="p-1.5 hover:bg-navy-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors focus:outline-none"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {/* Time Display */}
          <div className="font-mono text-xs text-slate-300 ml-1">
            <span className="text-indigo-300 font-semibold">{formatTime(currentTime)}</span>
            <span className="text-slate-500 mx-1">/</span>
            <span className="text-slate-400">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Speed, Volume, Fullscreen */}
        <div className="flex items-center gap-3">
          {/* Speed Selector */}
          <div className="relative">
            <button
              onClick={() => setShowSpeedMenu(!showSpeedMenu)}
              className="px-2.5 py-1 text-xs font-mono font-medium bg-navy-800 hover:bg-navy-750 text-slate-300 border border-navy-700 rounded-lg flex items-center gap-1 transition-colors"
            >
              <Gauge className="w-3.5 h-3.5 text-indigo-400" />
              <span>{playbackRate}x</span>
            </button>

            {showSpeedMenu && (
              <div className="absolute bottom-full mb-2 right-0 bg-navy-850 border border-navy-700 rounded-xl shadow-xl py-1 z-50 min-w-[70px]">
                {speedOptions.map((rate) => (
                  <button
                    key={rate}
                    onClick={() => {
                      if (onPlaybackRateChange) onPlaybackRateChange(rate);
                      setShowSpeedMenu(false);
                    }}
                    className={`w-full text-left px-3 py-1 text-xs font-mono transition-colors ${
                      playbackRate === rate
                        ? 'text-indigo-400 bg-indigo-500/10 font-bold'
                        : 'text-slate-300 hover:bg-navy-800'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleMute}
              className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-navy-800 rounded-lg transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-16 h-1 bg-navy-800 rounded appearance-none cursor-pointer accent-indigo-500 hidden sm:block"
            />
          </div>

          {/* Fullscreen (video only) */}
          {mediaType === 'video' && (
            <button
              onClick={toggleFullscreen}
              title="Fullscreen"
              className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-navy-800 rounded-lg transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
