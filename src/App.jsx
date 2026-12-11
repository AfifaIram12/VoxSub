import React, { useState, useEffect } from 'react';
import AppLayout from './components/layout/AppLayout';
import UploadDropzone from './components/upload/UploadDropzone';
import FileDetails from './components/upload/FileDetails';
import TranscriptionSettings from './components/config/TranscriptionSettings';
import ProcessingStatus from './components/results/ProcessingStatus';
import TranscriptViewer from './components/results/TranscriptViewer';
import SubtitleSegments from './components/results/SubtitleSegments';
import ExportMenu from './components/results/ExportMenu';
import SubtitleEditor from './components/editor/SubtitleEditor';
import RecentJobs from './components/history/RecentJobs';
import Toast from './components/common/Toast';
import { submitTranscriptionJob, fetchRecentJobs, fetchJobById } from './services/transcriptionService';
import { Sparkles, FileText, Subtitles, Database, CheckCircle2, Info, AlertTriangle, Edit3 } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('transcribe');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [settings, setSettings] = useState({
    language: 'auto',
    model: 'base',
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [resultTab, setResultTab] = useState('editor'); // 'editor' | 'transcript' | 'segments'
  const [recentJobs, setRecentJobs] = useState([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [toast, setToast] = useState(null);

  const loadJobs = async () => {
    setIsLoadingJobs(true);
    try {
      const jobs = await fetchRecentJobs();
      setRecentJobs(jobs);
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  const handleFileSelected = (file) => {
    setSelectedFile(file);
    setFileError(null);
    setResult(null);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFileError(null);
    setResult(null);
  };

  const handleStartTranscription = async () => {
    if (!selectedFile) return;

    setIsProcessing(true);
    setResult(null);
    setProgress({ status: 'uploading', message: 'Validating and uploading media...' });

    try {
      const res = await submitTranscriptionJob(selectedFile, settings, (statusUpdate) => {
        setProgress(statusUpdate);
      });

      setResult(res);
      setResultTab('editor');
      setIsProcessing(false);
      setProgress(null);
      showToast('Speech recognition completed successfully!', 'success');

      // Refresh jobs history
      await loadJobs();
    } catch (err) {
      setIsProcessing(false);
      setProgress(null);
      showToast(err.message || 'Transcription failed', 'error');
      // Refresh jobs in case failure was recorded
      await loadJobs();
    }
  };

  const handleCancelTranscription = () => {
    setIsProcessing(false);
    setProgress(null);
    showToast('Transcription polling paused.', 'info');
  };

  const handleViewJob = async (job) => {
    try {
      const jobDetails = await fetchJobById(job.id);
      setSelectedFile(null); // Ensure media player streams from server storage
      setResult({
        jobId: jobDetails.id,
        filename: jobDetails.original_filename,
        stored_filename: jobDetails.stored_filename,
        fileSize: jobDetails.stored_filename ? 'Stored on Server' : 'N/A',
        duration: jobDetails.duration ? `${jobDetails.duration}s` : 'N/A',
        engine: `faster-whisper (${settings.model || 'base'}) - CPU`,
        language: jobDetails.language 
          ? `${jobDetails.language.toUpperCase()}${jobDetails.language_confidence ? ` (${(jobDetails.language_confidence * 100).toFixed(1)}% conf)` : ''}`
          : 'auto',
        processedAt: jobDetails.created_at,
        status: jobDetails.status,
        error_message: jobDetails.error_message,
        fullText: jobDetails.transcript || (jobDetails.status === 'failed' ? `Error: ${jobDetails.error_message}` : '(No speech detected)'),
        segments: jobDetails.segments || [],
        original_segments: jobDetails.original_segments || jobDetails.segments || []
      });
      setResultTab('editor');
      setActiveTab('transcribe');
      showToast(`Loaded results for job ${job.id}`, 'info');
    } catch (err) {
      showToast(err.message || 'Failed to load job details', 'error');
    }
  };

  return (
    <AppLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-100">Engine & Local Configuration</h2>
            <p className="text-xs text-slate-400 mt-1">
              Configure OpenAI faster-whisper parameters, int8 quantization, and local CPU worker settings.
            </p>
          </div>
          <TranscriptionSettings
            settings={settings}
            setSettings={setSettings}
            onStart={handleStartTranscription}
            isProcessing={isProcessing}
            hasFile={!!selectedFile}
          />
        </div>
      )}

      {/* Recent Jobs Tab */}
      {activeTab === 'history' && (
        <RecentJobs
          jobs={recentJobs}
          isLoading={isLoadingJobs}
          onViewJob={handleViewJob}
          onNewUpload={() => setActiveTab('transcribe')}
        />
      )}

      {/* Main Transcribe Tab */}
      {activeTab === 'transcribe' && (
        <div className="space-y-8">
          {/* Hero Banner */}
          <div className="bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 border border-navy-800 rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
            <div className="max-w-2xl relative z-10 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-xs font-mono text-indigo-300">
                <Database className="w-3.5 h-3.5 text-indigo-400" />
                <span>faster-whisper CPU Engine Active</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight leading-tight">
                Local Speech-to-Text & Subtitle Generator
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Offline speech recognition powered by CTranslate2 and faster-whisper. Decode audio and video into clean transcripts and timecoded SRT/VTT subtitles directly on your CPU.
              </p>
            </div>

            <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>
          </div>

          {/* Grid Layout: Upload & Config */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Upload & Processing (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-slate-200">1. Select Media File</h3>
                <p className="text-xs text-slate-400">
                  Upload audio or video (MP3, WAV, M4A, FLAC, MP4, MKV, WEBM, etc.).
                </p>
              </div>

              {!selectedFile ? (
                <UploadDropzone
                  onFileSelected={handleFileSelected}
                  selectedFile={selectedFile}
                  error={fileError}
                  setError={setFileError}
                />
              ) : (
                <FileDetails
                  file={selectedFile}
                  onRemove={handleRemoveFile}
                  onReplace={() => {
                    setSelectedFile(null);
                    setFileError(null);
                  }}
                />
              )}

              {/* Progress Indicator */}
              {isProcessing && (
                <ProcessingStatus
                  progress={progress}
                  onCancel={handleCancelTranscription}
                />
              )}
            </div>

            {/* Right Column: Parameters & Start Action (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-slate-200">2. Configure & Run</h3>
                <p className="text-xs text-slate-400">
                  Select model size (Tiny for speed, Base for balanced, Small for accuracy).
                </p>
              </div>

              <TranscriptionSettings
                settings={settings}
                setSettings={setSettings}
                onStart={handleStartTranscription}
                isProcessing={isProcessing}
                hasFile={!!selectedFile}
              />
            </div>
          </div>

          {/* Results Workspace Section */}
          {result && (
            <div className="bg-navy-900 border border-navy-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 animate-fade-in">
              {/* Status Banner */}
              {result.status === 'completed' ? (
                <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl flex items-start gap-3 text-xs text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <strong className="font-semibold block text-emerald-300">Transcription Completed</strong>
                    <span>
                      Audio processed successfully using {result.engine}. Language: <strong>{result.language}</strong> • Duration: <strong>{result.duration}</strong>.
                    </span>
                  </div>
                </div>
              ) : result.status === 'failed' ? (
                <div className="p-3.5 bg-rose-950/40 border border-rose-500/30 rounded-xl flex items-start gap-3 text-xs text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <strong className="font-semibold block text-rose-300">Transcription Failed</strong>
                    <span>{result.error_message || 'An error occurred during speech recognition.'}</span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 bg-indigo-950/40 border border-indigo-500/20 rounded-xl flex items-start gap-3 text-xs text-indigo-200">
                  <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <strong className="font-semibold block text-indigo-300">Job Status: {result.status}</strong>
                    <span>Job ID: {result.jobId}</span>
                  </div>
                </div>
              )}

              {/* Result Header & Actions */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-navy-800 pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-indigo-400" />
                    <h3 className="font-bold text-slate-100 text-lg">{result.filename}</h3>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 font-mono mt-1">
                    <span>Duration: <strong>{result.duration}</strong></span>
                    <span>•</span>
                    <span>Engine: <strong>{result.engine}</strong></span>
                    <span>•</span>
                    <span>Language: <strong>{result.language}</strong></span>
                  </div>
                </div>

                {/* Export Download Buttons */}
                <ExportMenu result={result} onNotify={showToast} />
              </div>

              {/* Result Tabs */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-navy-800">
                  <button
                    onClick={() => setResultTab('editor')}
                    className={`
                      flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all focus:outline-none
                      ${resultTab === 'editor'
                        ? 'border-indigo-500 text-indigo-400'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                      }
                    `}
                  >
                    <Edit3 className="w-4 h-4" />
                    Interactive Subtitle Editor
                  </button>

                  <button
                    onClick={() => setResultTab('transcript')}
                    className={`
                      flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all focus:outline-none
                      ${resultTab === 'transcript'
                        ? 'border-indigo-500 text-indigo-400'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                      }
                    `}
                  >
                    <FileText className="w-4 h-4" />
                    Transcript Text
                  </button>

                  <button
                    onClick={() => setResultTab('segments')}
                    className={`
                      flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all focus:outline-none
                      ${resultTab === 'segments'
                        ? 'border-indigo-500 text-indigo-400'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                      }
                    `}
                  >
                    <Subtitles className="w-4 h-4" />
                    Raw Segments Table ({result.segments?.length || 0})
                  </button>
                </div>

                {/* Tab Views */}
                {resultTab === 'editor' ? (
                  <SubtitleEditor
                    result={result}
                    selectedFile={selectedFile}
                    onUpdateResult={setResult}
                    onNotify={showToast}
                  />
                ) : resultTab === 'transcript' ? (
                  <TranscriptViewer result={result} />
                ) : (
                  <SubtitleSegments segments={result.segments} />
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
