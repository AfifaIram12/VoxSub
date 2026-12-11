import React from 'react';

export default function StatusBadge({ status, isMock = false }) {
  const styles = {
    Completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    Processing: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 animate-pulse',
    Failed: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    Pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
  };

  const styleClass = styles[status] || 'bg-slate-500/10 text-slate-400 border-slate-500/20';

  return (
    <div className="inline-flex items-center gap-1.5">
      <span className={`px-2.5 py-0.5 text-xs font-medium border rounded-full ${styleClass}`}>
        {status}
      </span>
      {isMock && (
        <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-mono font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded">
          DEMO
        </span>
      )}
    </div>
  );
}
