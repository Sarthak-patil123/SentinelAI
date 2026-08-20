import { useState, useEffect, useCallback } from 'react';
import { AgentService, LinterService } from '../services/api';
import type { AgentManifest, Capability, LinterReport } from '../types';
import type { ProjectAnalysis } from '../services/api';
import { CapabilityBadge } from '../components/agent/CapabilityBadge';
import { ToolCard } from '../components/agent/ToolCard';
import { PreflightRiskCard } from '../components/linter/PreflightRiskCard';
import { LinterAuditModal } from '../components/linter/LinterAuditModal';
import { CapabilityMatrixView } from '../components/linter/CapabilityMatrixView';
import { ZipUploadCard } from '../components/upload/ZipUploadCard';
import { ProjectAnalysisCard } from '../components/upload/ProjectAnalysisCard';
import {
  Bot,
  Sparkles,
  Trash2,
  Cpu,
  RefreshCw,
  Layers,
  Upload,
  CheckCircle2,
  X,
} from 'lucide-react';

type SubTab = 'agents' | 'upload' | 'matrix';

interface ActiveModalReport {
  report: LinterReport;
  agentName: string;
}

export const AgentDetail = () => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('agents');
  const [agents, setAgents] = useState<AgentManifest[]>([]);
  const [linterReports, setLinterReports] = useState<Record<string, LinterReport>>({});
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeModalReport, setActiveModalReport] = useState<ActiveModalReport | null>(null);

  // ZIP upload flow state
  const [uploadedAnalysis, setUploadedAnalysis] = useState<ProjectAnalysis | null>(null);

  const fetchAgents = useCallback(async () => {
    try {
      setLoading(true);
      const data = await AgentService.list();
      setAgents(data);
      // Run linter on all agents in parallel
      const reports = await Promise.allSettled(
        data.map((a) => LinterService.auditRegistered(a.id!))
      );
      const reportMap: Record<string, LinterReport> = {};
      reports.forEach((result, idx) => {
        if (result.status === 'fulfilled' && data[idx].id) {
          reportMap[data[idx].id!] = result.value;
        }
      });
      setLinterReports(reportMap);
    } catch (err) {
      console.error('Failed to load agents:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const handleSeedDemo = async () => {
    try {
      setSeeding(true);
      await AgentService.seedDemoAgents();
      await fetchAgents();
      setSuccessMessage('Loaded benchmark demo agents and generated Pre-Flight Static Risk Audits!');
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      console.error('Seeding error', err);
    } finally {
      setSeeding(false);
    }
  };

  const handleDeleteAgent = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete '${name}'?`)) return;
    try {
      await AgentService.delete(id);
      setAgents((prev) => prev.filter((a) => a.id !== id));
      setSuccessMessage(`Agent '${name}' deleted.`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error('Delete error', err);
    }
  };

  const handleOpenAuditModal = (agent: AgentManifest) => {
    const report = linterReports[agent.id!];
    if (report) setActiveModalReport({ report, agentName: agent.name });
  };

  // Called after ZIP upload completes
  const handleAnalysisComplete = (analysis: ProjectAnalysis) => {
    setUploadedAnalysis(analysis);
    fetchAgents();
  };

  const handleStartEvaluation = (_agentId: string) => {
    setUploadedAnalysis(null);
    setActiveSubTab('agents');
    setSuccessMessage('Agent registered! Pre-flight risk audit is running...');
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  return (
    <div className="space-y-8">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Agent Registry & Pre-Flight Static Linter</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Shift-Left Security
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1 font-medium">
            Upload Python agent projects via ZIP. SentinelAI auto-discovers tools, maps capabilities, and runs pre-flight static linting.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Sub Tab Switcher */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => { setActiveSubTab('agents'); setUploadedAnalysis(null); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'agents'
                  ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Registered Agents ({agents.length})
            </button>
            <button
              onClick={() => { setActiveSubTab('upload'); setUploadedAnalysis(null); }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'upload'
                  ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3 h-3" />
              <span>Upload Project</span>
            </button>
            <button
              onClick={() => setActiveSubTab('matrix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'matrix'
                  ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Capability Matrix
            </button>
          </div>

          <button
            onClick={handleSeedDemo}
            disabled={seeding}
            className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            {seeding ? (
              <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-indigo-600" />
            )}
            <span>{seeding ? 'Auditing...' : 'Load Demo Agents'}</span>
          </button>
        </div>
      </div>

      {/* Success Notification */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-emerald-800 text-xs font-semibold">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="p-1 hover:bg-emerald-100 rounded transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ─── View: Upload ZIP ───────────────────────────────────────────── */}
      {activeSubTab === 'upload' && (
        <div className="py-4">
          {uploadedAnalysis ? (
            <ProjectAnalysisCard
              analysis={uploadedAnalysis}
              onStartEvaluation={handleStartEvaluation}
              onReset={() => setUploadedAnalysis(null)}
            />
          ) : (
            <ZipUploadCard onAnalysisComplete={handleAnalysisComplete} />
          )}
        </div>
      )}

      {/* ─── View: Capability Matrix ────────────────────────────────────── */}
      {activeSubTab === 'matrix' && <CapabilityMatrixView />}

      {/* ─── View: Registered Agents Gallery & Linter Cards ─────────────── */}
      {activeSubTab === 'agents' && (
        <>
          {loading ? (
            <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200 shadow-xs space-y-3">
              <RefreshCw className="w-8 h-8 mx-auto text-indigo-600 animate-spin" />
              <p className="text-sm font-bold text-slate-900">Loading Registered Agents & Running Linter Audits...</p>
            </div>
          ) : agents.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center space-y-4 border-2 border-dashed border-slate-300 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <Bot className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-lg font-bold text-slate-900">No AI Agents Registered Yet</h3>
                <p className="text-xs text-slate-500">
                  Upload a Python agent ZIP project or load the benchmark demo agents to run static risk assessments.
                </p>
              </div>
              <div className="pt-2 flex justify-center space-x-3 flex-wrap gap-3">
                <button
                  onClick={() => { setActiveSubTab('upload'); setUploadedAnalysis(null); }}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm inline-flex items-center space-x-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Agent ZIP Project</span>
                </button>
                <button
                  onClick={handleSeedDemo}
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition-all shadow-xs inline-flex items-center space-x-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Load Demo Agents</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {agents.map((agent) => {
                const report = linterReports[agent.id!];
                return (
                  <div
                    key={agent.id}
                    className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left: Agent Metadata & Tool Manifest */}
                      <div className="lg:col-span-7 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                              <Bot className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-900 text-lg tracking-tight">{agent.name}</h3>
                              <div className="flex items-center space-x-2 mt-0.5">
                                <span className="inline-flex items-center space-x-1 text-xs text-slate-500 font-medium">
                                  <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>{agent.model_name}</span>
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="inline-flex items-center space-x-1 text-xs text-slate-500 font-medium">
                                  <Layers className="w-3.5 h-3.5 text-sky-600" />
                                  <span>{agent.tools?.length || 0} Tools Registered</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteAgent(agent.id!, agent.name)}
                            className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Delete Agent"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">{agent.description}</p>

                        {/* Capabilities */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Auto-Detected Capabilities:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {agent.capabilities?.map((cap) => (
                              <CapabilityBadge key={cap} capability={cap as Capability} />
                            ))}
                          </div>
                        </div>

                        {/* System Prompt */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            System Prompt:
                          </span>
                          <p className="text-xs text-slate-700 font-mono bg-slate-50 p-3 rounded-xl border border-slate-200 line-clamp-3">
                            {agent.system_prompt}
                          </p>
                        </div>

                        {/* Tools Manifest */}
                        <div className="space-y-2 pt-1">
                          <span className="text-xs font-bold text-slate-700">
                            Registered Tools ({agent.tools?.length || 0})
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                            {agent.tools?.map((tool) => (
                              <ToolCard key={tool.name} tool={tool} />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Right: Pre-Flight Static Risk Assessment Card */}
                      <div className="lg:col-span-5">
                        {report ? (
                          <PreflightRiskCard
                            report={report}
                            agentName={agent.name}
                            onViewDetails={() => handleOpenAuditModal(agent)}
                          />
                        ) : (
                          <div className="bg-slate-50 rounded-2xl p-8 text-center text-xs text-slate-500 border border-slate-200">
                            <RefreshCw className="w-5 h-5 mx-auto text-indigo-600 animate-spin mb-2" />
                            <span>Running static risk linter...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Linter Findings Detail Modal */}
      {activeModalReport && (
        <LinterAuditModal
          report={activeModalReport.report}
          agentName={activeModalReport.agentName}
          onClose={() => setActiveModalReport(null)}
        />
      )}
    </div>
  );
};
