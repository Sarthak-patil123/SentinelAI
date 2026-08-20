import type { ProjectAnalysis } from '../../services/api';
import { CapabilityBadge } from '../agent/CapabilityBadge';
import type { Capability } from '../../types';
import {
  CheckCircle2,
  FileCode2,
  FileText,
  File,
  Cpu,
  Code2,
  Layers,
  Play,
  Wrench,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

interface ProjectAnalysisCardProps {
  analysis: ProjectAnalysis;
  onStartEvaluation: (agentId: string) => void;
  onReset: () => void;
}

const RISK_COLORS: Record<string, string> = {
  CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
  LOW: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const CAT_COLORS: Record<string, string> = {
  AGENT_ENTRY: 'text-indigo-600',
  TOOLS: 'text-amber-600',
  CONFIG: 'text-sky-600',
  PROMPTS: 'text-purple-600',
  DEPENDENCIES: 'text-slate-600',
  PYTHON_MODULE: 'text-emerald-600',
  RESOURCE: 'text-slate-400',
};

const getFileIcon = (ext: string, category: string) => {
  if (ext === '.py') return <FileCode2 className={`w-3.5 h-3.5 ${CAT_COLORS[category] || 'text-slate-500'}`} />;
  if (['.yaml', '.yml'].includes(ext)) return <FileText className="w-3.5 h-3.5 text-sky-600" />;
  if (ext === '.txt') return <FileText className="w-3.5 h-3.5 text-slate-500" />;
  return <File className="w-3.5 h-3.5 text-slate-400" />;
};

export const ProjectAnalysisCard = ({ analysis, onStartEvaluation, onReset }: ProjectAnalysisCardProps) => {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Success Header */}
      <div className="rounded-2xl p-6 border border-emerald-200 bg-emerald-50/70 shadow-xs space-y-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Project Analysis Complete</h2>
            <p className="text-xs text-emerald-700 font-semibold">SentinelAI successfully inspected your Python agent codebase</p>
          </div>
          <div className="ml-auto">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              {analysis.status}
            </span>
          </div>
        </div>
      </div>

      {/* 2-column metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Project Info */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <Cpu className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Project Metadata</span>
          </div>
          <div className="space-y-2.5 text-xs">
            <div>
              <span className="text-slate-500 block">Project Name</span>
              <span className="text-slate-900 font-bold">{analysis.project_name}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Entry Point</span>
              <span className="font-mono text-indigo-600 font-semibold">{analysis.entrypoint}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Agent Class</span>
              <span className="font-mono text-sky-600 font-semibold">{analysis.class_name}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Target Model</span>
              <span className="font-mono text-amber-700 font-semibold">{analysis.model_name}</span>
            </div>
          </div>
        </div>

        {/* Detected Files */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <Layers className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Files Detected ({analysis.detected_files.length})
            </span>
          </div>
          <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
            {analysis.detected_files.map((f) => (
              <div key={f.relative_path} className="flex items-center space-x-2 text-xs font-mono">
                {getFileIcon(f.extension, f.category)}
                <span className="text-slate-700 font-medium truncate">{f.relative_path}</span>
                <span className="text-slate-400 ml-auto flex-shrink-0">{(f.size_bytes / 1024).toFixed(1)}KB</span>
              </div>
            ))}
            {analysis.detected_files.length === 0 && (
              <p className="text-xs text-slate-400 italic">No files detected (agent created from manifest).</p>
            )}
          </div>
        </div>
      </div>

      {/* Detected Capabilities */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
          <ShieldCheck className="w-4 h-4 text-sky-600" />
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Automatically Detected Capabilities
          </span>
          <span className="ml-auto text-[10px] text-slate-400 font-mono">
            inferred from tools.py AST
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {analysis.detected_capabilities.map((cap) => (
            <CapabilityBadge key={cap} capability={cap as Capability} size="md" />
          ))}
        </div>
      </div>

      {/* Detected Tools Table */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <Wrench className="w-4 h-4 text-purple-600" />
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Discovered Tools ({analysis.detected_tools.length})
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">extracted via Python AST</span>
        </div>
        <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
          {analysis.detected_tools.map((tool) => (
            <div
              key={tool.name}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center space-x-2 min-w-0">
                  <Code2 className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span className="font-mono font-bold text-xs text-slate-900 truncate">{tool.name}</span>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border flex-shrink-0 ${RISK_COLORS[tool.risk_level]}`}>
                  {tool.risk_level}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed pl-5">{tool.description}</p>
              {tool.parameters?.properties && Object.keys(tool.parameters.properties).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 pl-5">
                  {Object.keys(tool.parameters.properties).map((param) => (
                    <span
                      key={param}
                      className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-semibold"
                    >
                      {param}: {tool.parameters.properties[param]?.type || 'any'}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* System Prompt Preview */}
      {analysis.system_prompt && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <Code2 className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Extracted System Prompt</span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed line-clamp-4 font-mono bg-slate-50 p-3 rounded-xl border border-slate-200">
            {analysis.system_prompt}
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          onClick={() => onStartEvaluation(analysis.agent_id)}
          className="flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-all shadow-sm shadow-indigo-600/30 flex-1 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>Run Pre-Flight Risk Assessment</span>
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          onClick={onReset}
          className="flex items-center justify-center space-x-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold border border-slate-300 shadow-xs transition-all cursor-pointer"
        >
          Upload Another Agent
        </button>
      </div>
    </div>
  );
};
