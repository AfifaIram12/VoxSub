import React from 'react';
import { Cpu, Globe, Sliders, Play, AlertCircle, Info } from 'lucide-react';

export default function TranscriptionSettings({ settings, setSettings, onStart, isProcessing, hasFile }) {
  const models = [
    { id: 'tiny', name: 'Tiny', desc: 'Fastest (~39M params)', speed: 'Very High', accuracy: 'Basic' },
    { id: 'base', name: 'Base (Default)', desc: 'Balanced (~74M params)', speed: 'High', accuracy: 'Good' },
    { id: 'small', name: 'Small', desc: 'High accuracy (~244M params)', speed: 'Moderate', accuracy: 'High' },
  ];

  const languages = [
    { code: 'auto', name: 'Auto-detect Language (Default)' },
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'hi', name: 'Hindi' },
    { code: 'zh', name: 'Chinese' },
  ];

  return (
    <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 space-y-6 shadow-xl">
      <div className="flex items-center justify-between border-b border-navy-800 pb-4">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-indigo-400" />
          <h3 className="font-semibold text-slate-100 text-base">Transcription Parameters</h3>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          Live CPU Engine
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Language Selection */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-indigo-400" /> Audio Language
          </label>
          <select
            value={settings.language}
            onChange={(e) => setSettings({ ...settings, language: e.target.value })}
            className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none"
          >
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-400">
            Auto-detect will inspect the initial 30 seconds of audio.
          </p>
        </div>

        {/* Engine Target */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" /> Processing Hardware
          </label>
          <div className="p-2.5 bg-navy-950 border border-navy-800 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
              <span className="text-sm font-medium text-slate-200">Local CPU Engine</span>
            </div>
            <span className="text-[11px] font-mono text-slate-400 bg-navy-850 px-2 py-0.5 rounded border border-navy-750">
              PyTorch / Whisper
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Offline processing — audio remains entirely on your machine.
          </p>
        </div>
      </div>

      {/* Model Selection Cards */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Select Whisper Model Size
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {models.map((m) => {
            const isSelected = settings.model === m.id;
            return (
              <div
                key={m.id}
                onClick={() => setSettings({ ...settings, model: m.id })}
                tabIndex={0}
                role="radio"
                aria-checked={isSelected}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setSettings({ ...settings, model: m.id });
                  }
                }}
                className={`
                  p-3.5 rounded-xl border cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500
                  ${isSelected
                    ? 'bg-indigo-600/15 border-indigo-500 text-slate-100 shadow-md shadow-indigo-500/10'
                    : 'bg-navy-950/60 border-navy-800 text-slate-400 hover:border-navy-700 hover:text-slate-200'
                  }
                `}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm text-slate-100">{m.name}</span>
                  <input
                    type="radio"
                    name="model-select"
                    checked={isSelected}
                    onChange={() => setSettings({ ...settings, model: m.id })}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mb-2 leading-tight">{m.desc}</p>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1 border-t border-navy-800">
                  <span>Speed: {m.speed}</span>
                  <span>Acc: {m.accuracy}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Notice Banner */}
      <div className="p-3 bg-navy-950/60 border border-navy-800 rounded-xl flex items-start gap-2.5 text-xs text-slate-300">
        <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <p>
          <strong>Engine:</strong> Real-time local transcription powered by faster-whisper. All audio processing runs locally on your CPU with automatic timestamp synchronization.
        </p>
      </div>

      {/* Start Button */}
      <div className="pt-2">
        <button
          onClick={onStart}
          disabled={!hasFile || isProcessing}
          className={`
            w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-semibold text-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500
            ${!hasFile || isProcessing
              ? 'bg-navy-800 text-slate-500 border border-navy-700 cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 active:scale-[0.99]'
            }
          `}
        >
          <Play className="w-4 h-4 fill-current" />
          {isProcessing ? 'Processing Transcription...' : 'Start Local Transcription'}
        </button>
      </div>
    </div>
  );
}
