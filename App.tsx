
import React, { useState, useEffect } from 'react';
import { DropZone } from './components/DropZone';
import { JobHistory } from './components/JobHistory';
import { parseSRT, stringifySRT, timeToMs, msToTime } from './utils/srtUtils';
import { Job, SubtitleCue, SplitPart } from './types';
import { Scissors, FileType, Check, AlertCircle, Settings2, FileText, Plus, Trash2, Clock } from 'lucide-react';

const MAX_HISTORY_SIZE_BYTES = 4500000;

function App() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [currentFile, setCurrentFile] = useState<{name: string, content: string, size: number} | null>(null);
  const [splitMode, setSplitMode] = useState<'fixed' | 'manual'>('fixed');
  const [splitInterval, setSplitInterval] = useState<number>(10);
  const [manualPoints, setManualPoints] = useState<string[]>(['00:50:00']);
  const [resetTimestamps, setResetTimestamps] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    try {
      const savedJobs = localStorage.getItem('subsplitter_jobs');
      if (savedJobs) setJobs(JSON.parse(savedJobs));
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  useEffect(() => {
    try {
      const json = JSON.stringify(jobs);
      if (json.length < MAX_HISTORY_SIZE_BYTES) {
        localStorage.setItem('subsplitter_jobs', json);
      } else {
        localStorage.setItem('subsplitter_jobs', JSON.stringify(jobs.slice(0, 5)));
      }
    } catch (e) {
      console.error("Storage error", e);
    }
  }, [jobs]);

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const addManualPoint = () => setManualPoints([...manualPoints, '']);
  const removeManualPoint = (index: number) => setManualPoints(manualPoints.filter((_, i) => i !== index));
  const updateManualPoint = (index: number, val: string) => {
    const next = [...manualPoints];
    next[index] = val;
    setManualPoints(next);
  };

  // Fix: Added missing handleDeleteJob function
  const handleDeleteJob = (id: string) => {
    setJobs(prev => prev.filter(job => job.id !== id));
  };

  // Fix: Added missing handleClearAll function
  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear all history?")) {
      setJobs([]);
      localStorage.removeItem('subsplitter_jobs');
    }
  };

  const handleProcess = async () => {
    if (!currentFile) return;
    setIsProcessing(true);
    
    setTimeout(() => {
      try {
        const parsedCues = parseSRT(currentFile.content);
        if (parsedCues.length === 0) throw new Error("No valid subtitle cues found.");

        const partsMap = new Map<number, SubtitleCue[]>();
        const boundaryMs: number[] = [];

        if (splitMode === 'fixed') {
          const intervalMs = splitInterval * 60 * 1000;
          const maxTime = parsedCues[parsedCues.length - 1].endTimeMs;
          for (let t = intervalMs; t < maxTime; t += intervalMs) {
            boundaryMs.push(t);
          }
        } else {
          // Manual mode: parse HH:MM:SS or MM:SS
          manualPoints.forEach(p => {
            if (!p.trim()) return;
            const parts = p.split(':').map(Number);
            let ms = 0;
            if (parts.length === 3) ms = (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
            else if (parts.length === 2) ms = (parts[0] * 60 + parts[1]) * 1000;
            else ms = parts[0] * 1000;
            if (!isNaN(ms)) boundaryMs.push(ms);
          });
          boundaryMs.sort((a, b) => a - b);
        }

        parsedCues.forEach(cue => {
          let partIndex = 0;
          for (let i = 0; i < boundaryMs.length; i++) {
            if (cue.startTimeMs >= boundaryMs[i]) {
              partIndex = i + 1;
            } else {
              break;
            }
          }
          
          if (!partsMap.has(partIndex)) partsMap.set(partIndex, []);
          
          const newCue = { ...cue };
          if (resetTimestamps) {
            const offset = partIndex === 0 ? 0 : boundaryMs[partIndex - 1];
            newCue.startTimeMs = Math.max(0, cue.startTimeMs - offset);
            newCue.endTimeMs = Math.max(0, cue.endTimeMs - offset);
          }
          partsMap.get(partIndex)!.push(newCue);
        });

        const generatedParts: SplitPart[] = [];
        const indices = Array.from(partsMap.keys()).sort((a, b) => a - b);

        indices.forEach(index => {
          const cues = partsMap.get(index)!;
          cues.forEach((c, i) => c.id = i + 1);
          const content = stringifySRT(cues);
          
          const start = index === 0 ? 0 : boundaryMs[index - 1];
          const end = index < boundaryMs.length ? boundaryMs[index] : cues[cues.length - 1].endTimeMs;

          generatedParts.push({
            partNumber: index + 1,
            content,
            startTimeLabel: msToTime(start),
            endTimeLabel: msToTime(end)
          });
        });

        const newJob: Job = {
          id: crypto.randomUUID(),
          fileName: currentFile.name,
          originalSize: currentFile.size,
          createdAt: Date.now(),
          splitIntervalMinutes: splitMode === 'fixed' ? splitInterval : 0,
          resetTimestamps,
          parts: generatedParts
        };

        setJobs(prev => [newJob, ...prev]);
        showNotification("Subtitle split successfully!", "success");
        setCurrentFile(null);
      } catch (err: any) {
        showNotification(err.message || "Failed to process file", "error");
      } finally {
        setIsProcessing(false);
      }
    }, 100);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-12">
        <header className="text-center space-y-4 pt-8">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 mb-4">
            <Scissors className="w-8 h-8 text-indigo-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400">
            SubSplitter Pro
          </h1>
          <p className="text-slate-400 max-w-lg mx-auto text-lg">
            Split movies by fixed intervals or specific timestamps.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-7 space-y-6">
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center gap-2 mb-6 text-slate-300">
                <FileType className="w-5 h-5 text-indigo-400" />
                <h2 className="font-semibold text-lg">Input File</h2>
              </div>
              {!currentFile ? (
                <DropZone onFileLoaded={(name, content, size) => setCurrentFile({ name, content, size })} />
              ) : (
                <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 flex flex-col items-center text-center">
                  <FileText className="w-12 h-12 text-indigo-400 mb-3" />
                  <h3 className="font-bold text-lg text-white mb-1 break-all">{currentFile.name}</h3>
                  <button onClick={() => setCurrentFile(null)} className="text-sm text-slate-400 hover:text-white underline mt-2">Change File</button>
                </div>
              )}
            </div>

            {currentFile && (
              <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
                <div className="flex items-center gap-2 mb-2 text-slate-300">
                  <Settings2 className="w-5 h-5 text-indigo-400" />
                  <h2 className="font-semibold text-lg">Split Configuration</h2>
                </div>

                <div className="flex p-1 bg-slate-950 rounded-xl border border-slate-800">
                  <button 
                    onClick={() => setSplitMode('fixed')}
                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${splitMode === 'fixed' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    Fixed Interval
                  </button>
                  <button 
                    onClick={() => setSplitMode('manual')}
                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${splitMode === 'manual' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    Manual Split Points
                  </button>
                </div>

                {splitMode === 'fixed' ? (
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">Split Every (minutes)</label>
                    <div className="relative">
                      <input 
                        type="number" min="1" value={splitInterval}
                        onChange={(e) => setSplitInterval(Math.max(1, parseInt(e.target.value) || 0))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                      <span className="absolute right-4 top-3.5 text-slate-500 text-sm">min</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-slate-400 mb-1 text-center">Define Cut Points (HH:MM:SS)</label>
                    {manualPoints.map((p, i) => (
                      <div key={i} className="flex gap-2">
                        <div className="relative flex-1">
                          <Clock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                          <input 
                            value={p}
                            placeholder="e.g. 00:50:00"
                            onChange={(e) => updateManualPoint(i, e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                          />
                        </div>
                        <button onClick={() => removeManualPoint(i)} className="p-2.5 text-slate-500 hover:text-rose-400 transition-colors">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                    <button 
                      onClick={addManualPoint}
                      className="w-full py-2 border border-dashed border-slate-700 rounded-lg text-slate-400 hover:text-indigo-400 hover:border-indigo-500/50 flex items-center justify-center gap-2 text-sm transition-all"
                    >
                      <Plus className="w-4 h-4" /> Add Split Point
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-3 p-4 bg-slate-950/50 rounded-lg border border-slate-800/50">
                  <input type="checkbox" id="resetTime" checked={resetTimestamps} onChange={(e) => setResetTimestamps(e.target.checked)} className="w-5 h-5 rounded border-slate-600 text-indigo-600" />
                  <label htmlFor="resetTime" className="cursor-pointer select-none">
                    <span className="block text-sm font-medium text-slate-200">Reset Timestamps for each part</span>
                    <span className="block text-xs text-slate-500 mt-0.5">Recommended if splitting for separate video files</span>
                  </label>
                </div>

                <button
                  onClick={handleProcess} disabled={isProcessing}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-2"
                >
                  {isProcessing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Scissors className="w-5 h-5" /> Split Subtitles</>}
                </button>
              </div>
            )}
          </div>

          <div className="md:col-span-5 space-y-6">
             <JobHistory jobs={jobs} onDeleteJob={handleDeleteJob} onClearAll={handleClearAll} />
          </div>
        </div>
      </div>

      {notification && (
        <div className={`fixed bottom-6 right-6 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 z-50 animate-in slide-in-from-right-10 ${notification.type === 'success' ? 'bg-emerald-900/90 text-emerald-100' : 'bg-rose-900/90 text-rose-100'} backdrop-blur-md`}>
          {notification.type === 'success' ? <Check className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <p className="font-medium">{notification.message}</p>
        </div>
      )}
    </div>
  );
}

export default App;
