import React from 'react';
import { Job } from '../types';
import { Download, Clock, FileText, Trash2, CheckCircle2 } from 'lucide-react';

interface JobHistoryProps {
  jobs: Job[];
  onDeleteJob: (id: string) => void;
  onClearAll: () => void;
}

export const JobHistory: React.FC<JobHistoryProps> = ({ jobs, onDeleteJob, onClearAll }) => {
  if (jobs.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500 border border-slate-800 rounded-xl bg-slate-900/30">
        <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p>No split jobs finished yet.</p>
      </div>
    );
  }

  // Create blobs on demand for download links if not already present
  // Note: In a real app, we might need to handle blob lifecycle more carefully.
  // Here we just generate data URIs or Blobs on render if needed, but for simplicity
  // we'll assume the 'download' action handles the blob creation to save memory, 
  // or we render it dynamically.
  
  const handleDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/srt' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-200 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-indigo-500" />
          Finished Jobs
        </h2>
        <button 
          onClick={onClearAll}
          className="text-xs text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1 px-3 py-1 rounded-full hover:bg-rose-950/30"
        >
          <Trash2 className="w-3 h-3" />
          Clear History
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {jobs.map((job) => (
          <div key={job.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg transition-all hover:border-slate-700">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-slate-100 text-lg">{job.fileName}</h3>
                <div className="flex gap-4 mt-2 text-sm text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(job.createdAt).toLocaleDateString()} {new Date(job.createdAt).toLocaleTimeString()}
                  </span>
                  <span className="px-2 py-0.5 bg-indigo-950 text-indigo-300 rounded text-xs border border-indigo-900">
                    {job.splitIntervalMinutes} min intervals
                  </span>
                  {job.resetTimestamps && (
                    <span className="px-2 py-0.5 bg-emerald-950 text-emerald-300 rounded text-xs border border-emerald-900">
                      Timestamps Reset
                    </span>
                  )}
                </div>
              </div>
              <button 
                onClick={() => onDeleteJob(job.id)}
                className="text-slate-500 hover:text-rose-400 transition-colors p-2"
                title="Delete Job"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
              {job.parts.map((part) => (
                <button
                  key={part.partNumber}
                  onClick={() => handleDownload(part.content, `${job.fileName.replace('.srt', '')}_part${part.partNumber}.srt`)}
                  className="flex items-center justify-between p-3 bg-slate-800/50 hover:bg-indigo-600/20 border border-slate-700/50 hover:border-indigo-500/50 rounded-lg group transition-all text-left"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-300 group-hover:text-indigo-200">
                      Part {part.partNumber}
                    </div>
                    <div className="text-xs text-slate-500 group-hover:text-indigo-300/70 truncate">
                      {part.startTimeLabel} - {part.endTimeLabel}
                    </div>
                  </div>
                  <Download className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};