import { useState, useCallback, useRef } from 'react';
import type { DragEvent, ReactNode } from 'react';
import { AgentService } from '../../services/api';
import type { ProjectAnalysis } from '../../services/api';
import {
  Upload,
  Archive,
  FolderOpen,
  Sparkles,
  Loader2,
  AlertCircle,
  FileCode2,
  FileText,
  File,
  Zap,
} from 'lucide-react';

interface ZipUploadCardProps {
  onAnalysisComplete: (analysis: ProjectAnalysis) => void;
}

const SAMPLE_AGENTS = [
  { key: 'email_agent', label: '📧 Email Agent', color: 'text-blue-700 border-blue-200 bg-blue-50 hover:bg-blue-100' },
  { key: 'file_agent', label: '📁 File Agent', color: 'text-amber-700 border-amber-200 bg-amber-50 hover:bg-amber-100' },
  { key: 'calendar_agent', label: '📅 Calendar Agent', color: 'text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100' },
];

const FILE_ICON_MAP: Record<string, ReactNode> = {
  '.py': <FileCode2 className="w-3.5 h-3.5 text-amber-600" />,
  '.yaml': <FileText className="w-3.5 h-3.5 text-sky-600" />,
  '.yml': <FileText className="w-3.5 h-3.5 text-sky-600" />,
  '.txt': <FileText className="w-3.5 h-3.5 text-slate-500" />,
  '.env': <FileText className="w-3.5 h-3.5 text-rose-600" />,
};

const getFileIcon = (name: string) => {
  const ext = '.' + name.split('.').pop();
  return FILE_ICON_MAP[ext] || <File className="w-3.5 h-3.5 text-slate-400" />;
};

type UploadState = 'idle' | 'dragging' | 'uploading' | 'error';

export const ZipUploadCard = ({ onAnalysisComplete }: ZipUploadCardProps) => {
  const [state, setState] = useState<UploadState>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [stepLabel, setStepLabel] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.zip')) {
      setState('error');
      setErrorMsg('Only .zip files are accepted. Please upload a zipped AI agent project.');
      return;
    }

    setState('uploading');
    setProgress(0);

    const steps = [
      'Uploading ZIP archive...',
      'Extracting project files...',
      'Scanning project structure...',
      'Reading config.yaml...',
      'Running AST tool discovery...',
      'Mapping capabilities...',
      'Registering agent...',
    ];

    let stepIdx = 0;
    setStepLabel(steps[0]);
    const stepInterval = setInterval(() => {
      stepIdx = Math.min(stepIdx + 1, steps.length - 1);
      setStepLabel(steps[stepIdx]);
    }, 600);

    try {
      const analysis = await AgentService.uploadZip(file, (pct) => setProgress(pct));
      clearInterval(stepInterval);
      setProgress(100);
      setStepLabel('Analysis complete!');
      setTimeout(() => onAnalysisComplete(analysis), 400);
    } catch (err: any) {
      clearInterval(stepInterval);
      setState('error');
      setErrorMsg(
        err?.response?.data?.detail ||
        err?.message ||
        'Upload failed. Please ensure your ZIP is a valid Python agent project.'
      );
    }
  }, [onAnalysisComplete]);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setState('idle');
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleSampleDownload = (agentType: string) => {
    const url = AgentService.downloadSampleZip(agentType);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agentType}.zip`;
    a.click();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Developer-First Upload Experience</span>
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Upload AI Agent Project</h2>
        <p className="text-sm text-slate-600">
          Upload a ZIP containing your Python AI agent project. SentinelAI will automatically discover tools,
          map capabilities, and configure your agent — no manual input required.
        </p>
      </div>

      {/* Drop Zone */}
      <div
        onDragEnter={(e) => { e.preventDefault(); if (state !== 'uploading') setState('dragging'); }}
        onDragOver={(e) => { e.preventDefault(); }}
        onDragLeave={(e) => { e.preventDefault(); if (state !== 'uploading') setState('idle'); }}
        onDrop={handleDrop}
        onClick={() => state === 'idle' && fileInputRef.current?.click()}
        className={`
          relative rounded-3xl border-2 border-dashed transition-all duration-300
          flex flex-col items-center justify-center py-16 px-8 text-center cursor-pointer shadow-xs
          ${state === 'dragging'
            ? 'border-indigo-500 bg-indigo-50/50 scale-[1.01]'
            : state === 'uploading'
              ? 'border-sky-500 bg-sky-50/40 cursor-default'
              : state === 'error'
                ? 'border-rose-400 bg-rose-50/40 cursor-default'
                : 'border-slate-300 bg-white hover:border-indigo-500 hover:bg-slate-50'
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip"
          className="hidden"
          onChange={handleFileInput}
        />

        {state === 'uploading' && (
          <div className="space-y-5 w-full max-w-xs">
            <div className="flex items-center justify-center">
              <div className="relative">
                <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
                <Archive className="w-5 h-5 text-indigo-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-bold text-slate-900">{stepLabel}</p>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 font-mono font-medium">{progress}% complete</p>
            </div>
          </div>
        )}

        {state === 'error' && (
          <div className="space-y-3">
            <AlertCircle className="w-12 h-12 text-rose-600 mx-auto" />
            <p className="text-sm font-bold text-rose-800">Upload Failed</p>
            <p className="text-xs text-slate-600 max-w-xs">{errorMsg}</p>
            <button
              onClick={(e) => { e.stopPropagation(); setState('idle'); setErrorMsg(''); }}
              className="mt-2 px-4 py-1.5 rounded-xl bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-200 transition-all cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {(state === 'idle' || state === 'dragging') && (
          <div className="space-y-4">
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto transition-all ${
              state === 'dragging' ? 'bg-indigo-100 scale-110' : 'bg-slate-100'
            }`}>
              <Upload className={`w-8 h-8 transition-colors ${state === 'dragging' ? 'text-indigo-600' : 'text-slate-500'}`} />
            </div>

            <div>
              <p className="text-base font-bold text-slate-900">
                {state === 'dragging' ? 'Drop your ZIP here' : 'Drag & drop your agent ZIP'}
              </p>
              <p className="text-xs text-slate-500 mt-1">or click to browse</p>
            </div>

            <button
              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-all shadow-sm shadow-indigo-600/30 cursor-pointer"
            >
              Choose ZIP File
            </button>

            <p className="text-[11px] text-slate-500">Accepted format: <span className="font-mono font-semibold text-slate-700">.zip</span></p>
          </div>
        )}
      </div>

      {/* Expected project structure */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center space-x-2">
          <FolderOpen className="w-4 h-4 text-amber-600" />
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Expected Project Structure</span>
        </div>
        <div className="font-mono text-xs text-slate-700 space-y-1 pl-2 border-l-2 border-slate-200">
          <div className="text-slate-500 font-bold">your-agent.zip</div>
          {[
            { name: 'agent.py', note: '← entry point class', ext: '.py' },
            { name: 'tools.py', note: '← tool functions (auto-discovered)', ext: '.py' },
            { name: 'config.yaml', note: '← optional configuration', ext: '.yaml' },
            { name: 'prompts.py', note: '← system prompts (optional)', ext: '.py' },
            { name: 'requirements.txt', note: '← dependencies', ext: '.txt' },
          ].map((f) => (
            <div key={f.name} className="flex items-center space-x-2 pl-4">
              <span className="text-slate-400">├──</span>
              {getFileIcon(f.name)}
              <span className="text-slate-900 font-medium">{f.name}</span>
              <span className="text-slate-500">{f.note}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Sample downloads */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <Zap className="w-3.5 h-3.5 text-indigo-600" />
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Try Sample Agent Projects</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_AGENTS.map((s) => (
            <button
              key={s.key}
              onClick={() => handleSampleDownload(s.key)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${s.color}`}
            >
              <span>{s.label} ZIP</span>
              <span className="opacity-60 text-[10px]">↓</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          Download a sample ZIP, then drag it back above to see SentinelAI's automatic project analysis in action.
        </p>
      </div>
    </div>
  );
};
