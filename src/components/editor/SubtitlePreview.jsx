import React, { useState } from 'react';
import { Sliders, Type, Palette, AlignVerticalJustifyCenter, Eye } from 'lucide-react';

export default function SubtitlePreview({
  activeSubtitle,
  mediaType = 'video',
  styling = {
    fontSize: 'md',
    color: '#ffffff',
    bgOpacity: 'medium',
    position: 'bottom'
  },
  onUpdateStyling,
  allSegments = [],
  currentTime = 0
}) {
  const [showSettings, setShowSettings] = useState(false);

  // Font size classes
  const fontSizes = {
    sm: 'text-xs sm:text-sm',
    md: 'text-sm sm:text-base md:text-lg',
    lg: 'text-base sm:text-xl md:text-2xl',
    xl: 'text-lg sm:text-2xl md:text-3xl'
  };

  // Background opacity classes
  const bgStyles = {
    none: 'bg-transparent drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]',
    medium: 'bg-black/65 backdrop-blur-[2px] px-3.5 py-1.5 rounded-lg shadow-lg shadow-black/40',
    solid: 'bg-black/95 px-4 py-2 rounded-lg shadow-2xl'
  };

  // Vertical positions
  const positionStyles = {
    bottom: 'bottom-5 sm:bottom-7',
    middle: 'top-1/2 -translate-y-1/2',
    top: 'top-5 sm:top-7'
  };

  const colors = [
    { label: 'White', value: '#ffffff' },
    { label: 'Yellow', value: '#facc15' },
    { label: 'Cyan', value: '#38bdf8' },
    { label: 'Green', value: '#4ade80' }
  ];

  // Video overlay preview
  if (mediaType === 'video') {
    return (
      <>
        {/* Style Settings Button overlay */}
        <div className="absolute top-3 right-3 z-30 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-lg backdrop-blur-sm border border-white/10 transition-colors shadow-lg"
            title="Customize Subtitle Appearance"
          >
            <Sliders className="w-4 h-4 text-indigo-300" />
          </button>
        </div>

        {/* Customization Drawer / Popover */}
        {showSettings && (
          <div className="absolute top-12 right-3 z-40 bg-navy-900/95 border border-navy-700 rounded-xl p-4 shadow-2xl text-xs text-slate-200 w-64 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between border-b border-navy-800 pb-2">
              <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                Subtitle Appearance
              </span>
              <button
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Font Size */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase text-slate-400">Font Size</label>
              <div className="grid grid-cols-4 gap-1">
                {['sm', 'md', 'lg', 'xl'].map((size) => (
                  <button
                    key={size}
                    onClick={() => onUpdateStyling && onUpdateStyling({ ...styling, fontSize: size })}
                    className={`py-1 text-center font-mono rounded border transition-colors ${
                      styling.fontSize === size
                        ? 'bg-indigo-600 border-indigo-500 text-white font-bold'
                        : 'bg-navy-800 border-navy-700 text-slate-300 hover:bg-navy-750'
                    }`}
                  >
                    {size.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Text Color */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase text-slate-400">Color</label>
              <div className="flex items-center gap-2">
                {colors.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => onUpdateStyling && onUpdateStyling({ ...styling, color: c.value })}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      styling.color === c.value ? 'scale-110 border-indigo-400 ring-2 ring-indigo-500/30' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.value }}
                    title={c.label}
                  />
                ))}
              </div>
            </div>

            {/* Background Style */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase text-slate-400">Background</label>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'none', label: 'None' },
                  { id: 'medium', label: 'Shadow' },
                  { id: 'solid', label: 'Solid' }
                ].map((bg) => (
                  <button
                    key={bg.id}
                    onClick={() => onUpdateStyling && onUpdateStyling({ ...styling, bgOpacity: bg.id })}
                    className={`py-1 text-center font-mono rounded border transition-colors ${
                      styling.bgOpacity === bg.id
                        ? 'bg-indigo-600 border-indigo-500 text-white font-bold'
                        : 'bg-navy-800 border-navy-700 text-slate-300 hover:bg-navy-750'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Position */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase text-slate-400">Position</label>
              <div className="grid grid-cols-3 gap-1">
                {['top', 'middle', 'bottom'].map((pos) => (
                  <button
                    key={pos}
                    onClick={() => onUpdateStyling && onUpdateStyling({ ...styling, position: pos })}
                    className={`py-1 text-center font-mono capitalize rounded border transition-colors ${
                      styling.position === pos
                        ? 'bg-indigo-600 border-indigo-500 text-white font-bold'
                        : 'bg-navy-800 border-navy-700 text-slate-300 hover:bg-navy-750'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* The Subtitle Overlay Banner */}
        {activeSubtitle && (
          <div
            className={`absolute left-4 right-4 flex justify-center pointer-events-none z-20 ${
              positionStyles[styling.position || 'bottom']
            }`}
          >
            <div
              className={`text-center font-sans font-semibold tracking-wide max-w-xl transition-all duration-100 ${
                fontSizes[styling.fontSize || 'md']
              } ${bgStyles[styling.bgOpacity || 'medium']}`}
              style={{ color: styling.color || '#ffffff' }}
            >
              {activeSubtitle.text}
            </div>
          </div>
        )}
      </>
    );
  }

  // Audio Mode: Active Subtitle Teleprompter Card
  return (
    <div className="bg-navy-900 border border-navy-800 rounded-xl p-4 shadow-lg space-y-3">
      <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-navy-800 pb-2">
        <span className="flex items-center gap-1.5 text-indigo-400 font-semibold">
          <Eye className="w-3.5 h-3.5" />
          Active Subtitle Sync
        </span>
        {activeSubtitle && (
          <span className="bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/20">
            {activeSubtitle.start.toFixed(2)}s → {activeSubtitle.end.toFixed(2)}s
          </span>
        )}
      </div>

      <div className="min-h-[64px] flex items-center justify-center p-3 rounded-lg bg-navy-950/70 border border-navy-850">
        {activeSubtitle ? (
          <p className="text-center font-sans font-medium text-base sm:text-lg text-slate-100 leading-relaxed animate-fade-in">
            {activeSubtitle.text}
          </p>
        ) : (
          <p className="text-center text-xs text-slate-500 italic font-sans">
            (Silence or background audio — no active subtitle at {currentTime.toFixed(2)}s)
          </p>
        )}
      </div>
    </div>
  );
}
