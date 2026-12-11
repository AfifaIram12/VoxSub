import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { checkBackendHealth } from '../../services/transcriptionService';

export default function AppLayout({ activeTab, setActiveTab, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState({ connected: false });

  useEffect(() => {
    // Initial health check
    checkBackendHealth().then(status => setBackendStatus(status));

    // Poll health check every 10 seconds
    const interval = setInterval(() => {
      checkBackendHealth().then(status => setBackendStatus(status));
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col font-sans">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        mobileOpen={mobileOpen} 
        setMobileOpen={setMobileOpen}
        backendStatus={backendStatus}
        setBackendStatus={setBackendStatus}
      />

      <div className="lg:pl-64 flex-1 flex flex-col min-w-0">
        <Topbar 
          setMobileOpen={setMobileOpen} 
          backendStatus={backendStatus}
        />

        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto space-y-8">
          {children}
        </main>

        <footer className="border-t border-navy-800 bg-navy-900/40 py-4 px-6 text-center text-xs text-slate-500 font-mono">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto">
            <span>VoxSub — Local Audio-to-Text & Subtitle Converter (FastAPI & SQLite Backend)</span>
            <span>Local Whisper CPU AI • 100% Offline Privacy</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
