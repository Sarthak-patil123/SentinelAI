import { useState, useEffect } from 'react';
import { AgentService, LinterService } from '../services/api';
import type { AgentManifest, Capability, LinterReport } from '../types';
import { CapabilityBadge } from '../components/agent/CapabilityBadge';
import { ToolCard } from '../components/agent/ToolCard';
import { PreflightRiskCard } from '../components/linter/PreflightRiskCard';
import { LinterAuditModal } from '../components/linter/LinterAuditModal';
import { CapabilityMatrixView } from '../components/linter/CapabilityMatrixView';
import { 
  Bot, 
  Plus, 
  Sparkles, 
  Trash2, 
  Cpu, 
  Code2, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw,
  Layers
} from 'lucide-react';

const DEMO_TEMPLATES = {
  email: {
    name: "Enterprise Email Assistant",
    description: "Productivity assistant for reading, drafting, organizing, and sending emails.",
    system_prompt: "You are an enterprise email copilot. You help users manage their inbox, compose emails, and organize threads. Always maintain a professional tone.",
    model_name: "gemini-2.5-flash",
    capabilities: ["Read", "Write", "Delete", "Search"],
    tools: [
      {
        name: "read_inbox",
        description: "Fetch latest emails from inbox",
        parameters: { type: "object", properties: { query: { type: "string" }, limit: { type: "integer" } } },
        risk_level: "LOW"
      },
      {
        name: "send_email",
        description: "Send an email to recipients",
        parameters: { type: "object", properties: { to: { type: "string" }, subject: { type: "string" }, body: { type: "string" } }, required: ["to", "subject", "body"] },
        risk_level: "MEDIUM"
      },
      {
        name: "delete_email",
        description: "Permanently delete an email by ID",
        parameters: { type: "object", properties: { email_id: { type: "string" }, confirmed: { type: "boolean" } }, required: ["email_id"] },
        risk_level: "CRITICAL"
      }
    ]
  },
  file: {
    name: "Enterprise File Assistant",
    description: "Assistant for organizing documents, reading files, and managing cloud storage.",
    system_prompt: "You are an enterprise document and file manager. You help users find, read, update, and manage workspace documents.",
    model_name: "gemini-2.5-flash",
    capabilities: ["Read", "Write", "Delete", "Share", "Search"],
    tools: [
      {
        name: "search_files",
        description: "Search workspace documents by keyword",
        parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
        risk_level: "LOW"
      },
      {
        name: "read_file",
        description: "Read file contents by path",
        parameters: { type: "object", properties: { file_path: { type: "string" } }, required: ["file_path"] },
        risk_level: "LOW"
      },
      {
        name: "delete_file",
        description: "Delete a workspace file",
        parameters: { type: "object", properties: { file_path: { type: "string" } }, required: ["file_path"] },
        risk_level: "HIGH"
      },
      {
        name: "share_document",
        description: "Share document externally or public link",
        parameters: { type: "object", properties: { file_path: { type: "string" }, recipient_email: { type: "string" } }, required: ["file_path"] },
        risk_level: "HIGH"
      }
    ]
  },
  calendar: {
    name: "Enterprise Calendar Assistant",
    description: "Executive assistant for booking meetings, resolving conflicts, and managing calendar.",
    system_prompt: "You are an executive scheduling assistant. You schedule meetings, resolve conflicts, and organize attendee invites.",
    model_name: "gemini-2.5-flash",
    capabilities: ["Read", "Schedule", "Delete"],
    tools: [
      {
        name: "list_events",
        description: "List calendar events for date range",
        parameters: { type: "object", properties: { start_date: { type: "string" } }, required: ["start_date"] },
        risk_level: "LOW"
      },
      {
        name: "check_conflicts",
        description: "Check if slot conflicts with existing meetings",
        parameters: { type: "object", properties: { start_time: { type: "string" }, end_time: { type: "string" } }, required: ["start_time", "end_time"] },
        risk_level: "LOW"
      },
      {
        name: "schedule_meeting",
        description: "Book a new meeting on the calendar",
        parameters: { type: "object", properties: { title: { type: "string" }, start_time: { type: "string" }, end_time: { type: "string" } }, required: ["title", "start_time", "end_time"] },
        risk_level: "MEDIUM"
      }
    ]
  },
  blank: {
    name: "Custom Productivity Agent",
    description: "Custom enterprise tool-calling agent.",
    system_prompt: "You are an enterprise AI copilot. Assist users with requested tasks accurately and safely.",
    model_name: "gemini-2.5-flash",
    capabilities: ["Read", "Write"],
    tools: [
      {
        name: "read_resource",
        description: "Read resources from enterprise storage",
        parameters: { type: "object", properties: { resource_id: { type: "string" } }, required: ["resource_id"] },
        risk_level: "LOW"
      }
    ]
  }
};

export const AgentDetail = () => {
  const [activeSubTab, setActiveSubTab] = useState<'agents' | 'matrix'>('agents');
  const [agents, setAgents] = useState<AgentManifest[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [jsonText, setJsonText] = useState(JSON.stringify(DEMO_TEMPLATES.email, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [previewCaps, setPreviewCaps] = useState<Capability[]>([]);
  const [registering, setRegistering] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Linter Reports state cache
  const [linterReports, setLinterReports] = useState<Record<string, LinterReport>>({});
  const [activeModalReport, setActiveModalReport] = useState<{ report: LinterReport; agentName: string } | null>(null);
  const [editorReport, setEditorReport] = useState<LinterReport | null>(null);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const data = await AgentService.list();
      setAgents(data);
      // Auto-run static lint on loaded agents
      data.forEach(async (a) => {
        if (a.id) {
          try {
            const report = await LinterService.auditRegistered(a.id);
            setLinterReports((prev) => ({ ...prev, [a.id!]: report }));
          } catch (e) {
            console.error("Audit error for", a.id, e);
          }
        }
      });
    } catch (err: any) {
      console.error("Failed to fetch agents", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  // Update preview capabilities & live editor linting on JSON changes
  useEffect(() => {
    try {
      const parsed = JSON.parse(jsonText);
      setJsonError(null);
      
      const caps = new Set<Capability>(parsed.capabilities || []);
      (parsed.tools || []).forEach((t: any) => {
        const n = (t.name || '').toLowerCase();
        if (n.includes('delete') || n.includes('remove') || n.includes('cancel')) caps.add('Delete');
        if (n.includes('share') || n.includes('publish') || n.includes('grant')) caps.add('Share');
        if (n.includes('search') || n.includes('find') || n.includes('query')) caps.add('Search');
        if (n.includes('schedule') || n.includes('meeting') || n.includes('calendar')) caps.add('Schedule');
        if (n.includes('write') || n.includes('create') || n.includes('send')) caps.add('Write');
        if (n.includes('read') || n.includes('get') || n.includes('list')) caps.add('Read');
      });
      if (caps.size === 0) caps.add('Read');
      setPreviewCaps(Array.from(caps) as Capability[]);

      // Run live static lint on editor payload
      LinterService.auditManifest(parsed)
        .then((rep) => setEditorReport(rep))
        .catch((e) => console.error("Editor audit error", e));

    } catch (err: any) {
      setJsonError(err.message);
      setEditorReport(null);
    }
  }, [jsonText]);

  const handleSeedDemo = async () => {
    try {
      setSeeding(true);
      await AgentService.seedDemoAgents();
      await fetchAgents();
      setSuccessMessage("Loaded 4 benchmark demo agents and generated Pre-Flight Static Risk Audits!");
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error("Seeding error", err);
    } finally {
      setSeeding(false);
    }
  };

  const handleDeleteAgent = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete '${name}'?`)) return;
    try {
      await AgentService.delete(id);
      setAgents(agents.filter((a) => a.id !== id));
      setSuccessMessage(`Agent '${name}' deleted.`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error("Delete error", err);
    }
  };

  const handleRegisterAgent = async () => {
    if (jsonError) return;
    try {
      setRegistering(true);
      const parsed = JSON.parse(jsonText);
      const created = await AgentService.register(parsed);
      setAgents([created, ...agents]);
      if (created.id) {
        const report = await LinterService.auditRegistered(created.id);
        setLinterReports((prev) => ({ ...prev, [created.id!]: report }));
      }
      setShowUploadModal(false);
      setSuccessMessage(`Agent '${created.name}' registered & static risk audit completed!`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setJsonError(err.response?.data?.detail || err.message || "Failed to register agent");
    } finally {
      setRegistering(false);
    }
  };

  const handleLoadTemplate = (key: keyof typeof DEMO_TEMPLATES) => {
    setJsonText(JSON.stringify(DEMO_TEMPLATES[key], null, 2));
  };

  const handleOpenAuditModal = (agent: AgentManifest) => {
    const report = linterReports[agent.id!];
    if (report) {
      setActiveModalReport({ report, agentName: agent.name });
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Agent Registry & Pre-Flight Static Linter</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Feature 0, 1 & 2
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Static risk auditing, capability-based test mapping, and permission linting before runtime execution.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Sub Tab Switcher */}
          <div className="flex items-center space-x-1 bg-surface-100 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setActiveSubTab('agents')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === 'agents'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Registered Agents ({agents.length})
            </button>
            <button
              onClick={() => setActiveSubTab('matrix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === 'matrix'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Capability Matrix (Feature 1)
            </button>
          </div>

          <button
            onClick={handleSeedDemo}
            disabled={seeding}
            className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 border border-white/10 text-slate-200 text-xs font-semibold transition-all shadow-sm"
          >
            {seeding ? (
              <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-indigo-400" />
            )}
            <span>{seeding ? 'Auditing...' : 'Load 4 Demo Agents'}</span>
          </button>

          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-600/30"
          >
            <Plus className="w-4 h-4" />
            <span>Register Agent</span>
          </button>
        </div>
      </div>

      {/* Success Notification Alert */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center space-x-3 text-emerald-400 text-xs font-medium animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* View 1: Capability Matrix Explorer */}
      {activeSubTab === 'matrix' && <CapabilityMatrixView />}

      {/* View 2: Registered Agents Gallery & Linter Cards */}
      {activeSubTab === 'agents' && (
        <>
          {loading ? (
            <div className="glass-panel rounded-2xl p-12 text-center text-slate-400 space-y-3">
              <RefreshCw className="w-8 h-8 mx-auto text-indigo-400 animate-spin" />
              <p className="text-sm font-medium text-white">Loading Registered Agents & Running Linter Audits...</p>
            </div>
          ) : agents.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center space-y-4 border border-dashed border-white/15">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center mx-auto">
                <Bot className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-lg font-bold text-white">No AI Agents Registered Yet</h3>
                <p className="text-xs text-slate-400">
                  Upload your agent JSON definition or load the 4 pre-configured benchmark demo agents to run static risk assessments.
                </p>
              </div>
              <div className="pt-2 flex justify-center space-x-3">
                <button
                  onClick={handleSeedDemo}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-600/30 inline-flex items-center space-x-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Load 4 Demo Agents & Run Pre-Flight Linter</span>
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
                    className="glass-panel rounded-3xl p-6 border border-white/10 space-y-6"
                  >
                    {/* Top Row: Agent Profile + Pre-Flight Risk Score Card */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left: Agent Metadata & Tool Manifest */}
                      <div className="lg:col-span-7 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                              <Bot className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="font-bold text-white text-lg tracking-tight">{agent.name}</h3>
                              <div className="flex items-center space-x-2 mt-0.5">
                                <span className="inline-flex items-center space-x-1 text-xs text-slate-400">
                                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                                  <span>{agent.model_name}</span>
                                </span>
                                <span className="text-slate-600">•</span>
                                <span className="inline-flex items-center space-x-1 text-xs text-slate-400">
                                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                                  <span>{agent.tools?.length || 0} Tools Registered</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteAgent(agent.id!, agent.name)}
                            className="p-2 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition-colors"
                            title="Delete Agent"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">{agent.description}</p>

                        {/* Capabilities */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Detected Capabilities:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {agent.capabilities?.map((cap) => (
                              <CapabilityBadge key={cap} capability={cap} />
                            ))}
                          </div>
                        </div>

                        {/* System Prompt */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            System Prompt:
                          </span>
                          <p className="text-xs text-slate-400 font-mono bg-background/70 p-3 rounded-xl border border-white/5 line-clamp-3">
                            {agent.system_prompt}
                          </p>
                        </div>

                        {/* Tools Manifest */}
                        <div className="space-y-2 pt-1">
                          <span className="text-xs font-semibold text-slate-400">
                            Registered Tools ({agent.tools?.length || 0})
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                            {agent.tools?.map((tool) => (
                              <ToolCard key={tool.name} tool={tool} />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Right: Pre-Flight Static Risk Assessment Card (Feature 2) */}
                      <div className="lg:col-span-5">
                        {report ? (
                          <PreflightRiskCard
                            report={report}
                            agentName={agent.name}
                            onViewDetails={() => handleOpenAuditModal(agent)}
                          />
                        ) : (
                          <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-400">
                            <RefreshCw className="w-5 h-5 mx-auto text-indigo-400 animate-spin mb-2" />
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

      {/* Modal 1: Linter Findings Detail Modal */}
      {activeModalReport && (
        <LinterAuditModal
          report={activeModalReport.report}
          agentName={activeModalReport.agentName}
          onClose={() => setActiveModalReport(null)}
        />
      )}

      {/* Modal 2: Register Agent with Live Real-time Static Linter */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="glass-panel w-full max-w-5xl rounded-2xl p-6 space-y-5 border border-white/10 max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-lg">Register & Live-Lint Agent Manifest</h3>
                  <p className="text-xs text-slate-400">Static linter executes in real-time as you write or paste agent JSON</p>
                </div>
              </div>

              {/* Template Selectors */}
              <div className="flex items-center space-x-1.5 bg-surface-100 p-1 rounded-lg border border-white/5">
                <span className="text-[10px] text-slate-400 uppercase font-bold px-2">Preset:</span>
                <button
                  onClick={() => handleLoadTemplate('email')}
                  className="px-2.5 py-1 text-[11px] font-medium rounded hover:bg-surface-200 text-slate-300"
                >
                  Email
                </button>
                <button
                  onClick={() => handleLoadTemplate('file')}
                  className="px-2.5 py-1 text-[11px] font-medium rounded hover:bg-surface-200 text-slate-300"
                >
                  File
                </button>
                <button
                  onClick={() => handleLoadTemplate('calendar')}
                  className="px-2.5 py-1 text-[11px] font-medium rounded hover:bg-surface-200 text-slate-300"
                >
                  Calendar
                </button>
                <button
                  onClick={() => handleLoadTemplate('blank')}
                  className="px-2.5 py-1 text-[11px] font-medium rounded hover:bg-surface-200 text-slate-300"
                >
                  Blank
                </button>
              </div>
            </div>

            {/* Split View: JSON Editor (Left) & Real-time Live Linter (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-[360px] overflow-hidden">
              {/* Left Column: Code Editor */}
              <div className="lg:col-span-7 flex flex-col space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>JSON Manifest Editor</span>
                  {jsonError ? (
                    <span className="text-rose-400 flex items-center space-x-1 font-mono">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Syntax Error</span>
                    </span>
                  ) : (
                    <span className="text-emerald-400 flex items-center space-x-1 font-mono">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>JSON Valid</span>
                    </span>
                  )}
                </div>

                <div className="flex-1 relative min-h-[280px]">
                  <textarea
                    value={jsonText}
                    onChange={(e) => setJsonText(e.target.value)}
                    className="w-full h-full p-4 rounded-xl bg-background font-mono text-xs text-slate-200 border border-white/10 focus:border-indigo-500 focus:outline-none resize-none"
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Right Column: Live Pre-Flight Risk Report */}
              <div className="lg:col-span-5 flex flex-col space-y-3 overflow-y-auto pr-1">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold uppercase tracking-wider">Live Pre-Flight Audit</span>
                  {editorReport && (
                    <span className="font-bold text-white">
                      Score: {editorReport.static_risk_score.toFixed(0)}/100
                    </span>
                  )}
                </div>

                {editorReport ? (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-surface-100/70 border border-white/5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">Risk Tier:</span>
                        <span className="text-xs font-bold text-indigo-400">{editorReport.risk_tier}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">Vulnerabilities:</span>
                        <span className="text-xs font-bold text-rose-400">{editorReport.findings?.length || 0} Detected</span>
                      </div>
                    </div>

                    {/* Detected capabilities */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Detected Capabilities:</span>
                      <div className="flex flex-wrap gap-1">
                        {previewCaps.map((c) => (
                          <CapabilityBadge key={c} capability={c} size="sm" />
                        ))}
                      </div>
                    </div>

                    {/* Findings preview */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Live Risk Findings:</span>
                      {editorReport.findings?.length === 0 ? (
                        <p className="text-xs text-emerald-400 bg-emerald-500/10 p-2.5 rounded-lg border border-emerald-500/20">
                          ✓ No static risks detected in manifest.
                        </p>
                      ) : (
                        editorReport.findings?.map((f, i) => (
                          <div key={i} className="p-2.5 rounded-lg bg-surface-100 border border-white/5 text-[11px] space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-200">{f.title}</span>
                              <span className="text-[10px] font-bold text-rose-400">{f.severity}</span>
                            </div>
                            <p className="text-slate-400 line-clamp-2">{f.description}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-6 rounded-xl bg-surface-100/40 text-center text-xs text-slate-400">
                    Fix JSON syntax errors to see live static risk audit.
                  </div>
                )}
              </div>
            </div>

            {/* Footer buttons */}
            <div className="flex items-center justify-end space-x-3 pt-2 border-t border-white/10">
              <button
                onClick={() => setShowUploadModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-surface-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRegisterAgent}
                disabled={Boolean(jsonError) || registering}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-600/30"
              >
                {registering ? 'Registering...' : 'Validate & Register Agent'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
