import React from 'react';
import { Menu, Activity, ShieldCheck, Wifi, WifiOff } from 'lucide-react';

export default function Topbar({ setMobileOpen, backendStatus }) {
  const isOnline = backendStatus?.connected;

  return (
    <header className="h-16 bg-navy-900/80 border-b border-navy-800 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden text-slate-400 hover:text-slate-200 p-2 rounded-lg bg-navy-800/50 border border-navy-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-200">Dashboard</span>
          <span className="text-slate-600">/</span>
          <span className="text-xs text-indigo-400 font-mono px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded">
            FastAPI + SQLite Engine
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-6">
        {/* Real Backend Connection Badge */}
        <div className={`
          flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono border transition-all
          ${isOnline 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }
        `}>
          {isOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              <span>Backend Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>Backend Offline</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
