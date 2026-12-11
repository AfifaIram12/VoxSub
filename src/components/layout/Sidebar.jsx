import React, { useState, useEffect } from 'react';
import { 
  FileAudio, 
  History, 
  Settings, 
  Cpu, 
  ShieldCheck, 
  Wifi, 
  WifiOff, 
  X,
  Database
} from 'lucide-react';
import { checkBackendHealth } from '../../services/transcriptionService';

export default function Sidebar({ activeTab, setActiveTab, mobileOpen, setMobileOpen, backendStatus, setBackendStatus }) {
  const navItems = [
    { id: 'transcribe', label: 'Transcribe File', icon: FileAudio },
    { id: 'history', label: 'Recent Jobs', icon: History },
    { id: 'settings', label: 'Engine Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-navy-950/80 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside className={`
        fixed top-0 bottom-0 left-0 z-50 w-64 bg-navy-900 border-r border-navy-800 flex flex-col justify-between transition-transform duration-300 ease-in-out
        lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div>
          {/* Logo Header */}
          <div className="h-16 px-6 border-b border-navy-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 font-bold text-lg tracking-wider">
                V
              </div>
              <div>
                <h1 className="font-bold text-slate-100 text-lg leading-tight flex items-center gap-1.5">
                  VoxSub
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded font-semibold">v1.0</span>
                </h1>
                <p className="text-[11px] text-slate-400 font-medium">Local Subtitle AI</p>
              </div>
            </div>
            <button 
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-slate-400 hover:text-slate-200 p-1 rounded-lg focus:outline-none"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <div className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-slate-500 font-semibold">
              Core Workspace
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileOpen(false);
                  }}
                  className={`
                    w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all text-left focus:outline-none focus:ring-2 focus:ring-indigo-500/50
                    ${isActive 
                      ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-navy-850/60 border border-transparent'
                    }
                  `}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Engine Status Card */}
        <div className="p-4 border-t border-navy-800">
          <div className="p-3.5 bg-navy-950/60 border border-navy-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" /> Backend Engine
              </span>
              <span className="flex h-2 w-2 relative">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${backendStatus?.connected ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${backendStatus?.connected ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              </span>
            </div>

            <div className="space-y-1">
              {backendStatus?.connected ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono font-medium">
                  <Wifi className="w-3.5 h-3.5 shrink-0" />
                  <span>Backend Online (FastAPI)</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-amber-400 font-mono font-medium">
                  <WifiOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Backend Disconnected</span>
                </div>
              )}
              <p className="text-[11px] text-slate-400 leading-snug">
                {backendStatus?.connected 
                  ? 'SQLite DB connected & ready for uploads.' 
                  : 'Start uvicorn on http://127.0.0.1:8000'
                }
              </p>
            </div>

            <div className="pt-2 border-t border-navy-800 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <Database className="w-3 h-3 text-indigo-400" /> SQLite Storage
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" /> 100% Local
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
