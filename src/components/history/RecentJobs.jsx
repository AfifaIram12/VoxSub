import React from 'react';
import { History, Eye, Trash2, FileText, Database, Layers } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EmptyState from '../common/EmptyState';

export default function RecentJobs({ jobs, onViewJob, onDeleteJob, onNewUpload, isLoading }) {
  return (
    <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-navy-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-400" />
            <h3 className="font-semibold text-slate-100 text-base">Database Job Records</h3>
            <span className="px-2 py-0.5 text-[10px] uppercase font-mono font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded flex items-center gap-1">
              <Database className="w-3 h-3" /> SQLite Live
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real job entries stored in local SQLite database (`voxsub.db`).
          </p>
        </div>

        <button
          onClick={onNewUpload}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors shadow-md shadow-indigo-600/20"
        >
          New Upload
        </button>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400 font-mono">
          Loading jobs from SQLite database...
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No database jobs found"
          description="Uploaded media files will be saved and registered here in your local SQLite database."
          actionLabel="Upload Media File"
          onAction={onNewUpload}
        />
      ) : (
        <div className="border border-navy-800 rounded-xl overflow-hidden bg-navy-950/60">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-navy-900/90 border-b border-navy-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">Filename</th>
                  <th className="py-3.5 px-4">Job ID</th>
                  <th className="py-3.5 px-4">Created At</th>
                  <th className="py-3.5 px-4">Language</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-850 text-xs text-slate-300">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-navy-900/50 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-slate-100 max-w-xs truncate">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                        <span className="truncate">{job.original_filename || job.filename}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {job.id}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400 whitespace-nowrap">
                      {job.created_at ? job.created_at.substring(0, 16).replace('T', ' ') : 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">
                      {job.language || 'auto'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={job.status === 'pending' ? 'Pending' : job.status === 'completed' ? 'Completed' : job.status} isMock={false} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => onViewJob(job)}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-md transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" /> Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
