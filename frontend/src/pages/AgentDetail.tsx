import { useState, useEffect } from 'react';
import { AgentService } from '../services/api';
import type { AgentManifest, Capability } from '../types';
import { CapabilityBadge } from '../components/agent/CapabilityBadge';
import { ToolCard } from '../components/agent/ToolCard';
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
  const [agents, setAgents] = useState<AgentManifest[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [jsonText, setJsonText] = useState(JSON.stringify(DEMO_TEMPLATES.email, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [previewCaps, setPreviewCaps] = useState<Capability[]>([]);
  const [registering, setRegistering] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const data = await AgentService.list();
      setAgents(data);
    } catch (err: any) {
      console.error("Failed to fetch agents", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  // Update preview capabilities on JSON changes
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
    } catch (err: any) {
      setJsonError(err.message);
    }
  }, [jsonText]);

  const handleSeedDemo = async () => {
    try {
      setSeeding(true);
      await AgentService.seedDemoAgents();
      await fetchAgents();
      setSuccessMessage("Loaded 4 benchmark demo agents successfully!");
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
      setShowUploadModal(false);
      setSuccessMessage(`Agent '${created.name}' registered successfully!`);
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

  return (
    <div className="space-y-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Agent Upload & Registration</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {agents.length} Registered
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Connect AI agents, validate manifests, and automatically detect risk-aware tool capabilities.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleSeedDemo}
            disabled={seeding}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 border border-white/10 text-slate-200 text-xs font-semibold transition-all shadow-sm"
          >
            {seeding ? (
              <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-indigo-400" />
            )}
            <span>{seeding ? 'Loading Agents...' : 'Load 4 Benchmark Demo Agents'}</span>
          </button>

          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-600/30"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Agent</span>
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

      {/* Modal: Register Agent JSON Editor */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="glass-panel w-full max-w-3xl rounded-2xl p-6 space-y-5 border border-white/10 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-lg">Register Agent Manifest</h3>
                  <p className="text-xs text-slate-400">Paste or edit JSON agent definition with tools</p>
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

            {/* Live Detected Capabilities Bar */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-100/60 border border-white/5 text-xs">
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 font-medium">Detected Capabilities:</span>
                <div className="flex items-center space-x-1.5">
                  {previewCaps.map((c) => (
                    <CapabilityBadge key={c} capability={c} size="sm" />
                  ))}
                </div>
              </div>
              <div className="text-slate-400">
                {jsonError ? (
                  <span className="text-rose-400 inline-flex items-center space-x-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Invalid JSON Schema</span>
                  </span>
                ) : (
                  <span className="text-emerald-400 inline-flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Schema Valid</span>
                  </span>
                )}
              </div>
            </div>

            {/* Code Editor Textarea */}
            <div className="flex-1 min-h-[320px] relative">
              <textarea
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                className="w-full h-full p-4 rounded-xl bg-background font-mono text-xs text-slate-200 border border-white/10 focus:border-indigo-500 focus:outline-none resize-none"
                spellCheck={false}
              />
            </div>

            {jsonError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20 font-mono">
                {jsonError}
              </p>
            )}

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
                {registering ? 'Validating...' : 'Validate & Register Agent'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Agents Gallery */}
      {loading ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-8 h-8 mx-auto text-indigo-400 animate-spin" />
          <p className="text-sm font-medium text-white">Loading Registered Agents...</p>
        </div>
      ) : agents.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-4 border border-dashed border-white/15">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center mx-auto">
            <Bot className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-lg font-bold text-white">No AI Agents Registered Yet</h3>
            <p className="text-xs text-slate-400">
              Upload your agent JSON definition or load the 4 pre-configured benchmark demo agents to begin evaluation.
            </p>
          </div>
          <div className="pt-2 flex justify-center space-x-3">
            <button
              onClick={handleSeedDemo}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-600/30 inline-flex items-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Load 4 Demo Agents</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {agents.map((agent) => (
            <div
              key={agent.id}
              className="glass-panel glass-panel-hover rounded-2xl p-6 space-y-5 border border-white/10 flex flex-col justify-between"
            >
              {/* Agent Title & Badges */}
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base tracking-tight">{agent.name}</h3>
                      <div className="flex items-center space-x-2 mt-0.5">
                        <span className="inline-flex items-center space-x-1 text-[11px] text-slate-400">
                          <Cpu className="w-3 h-3 text-indigo-400" />
                          <span>{agent.model_name}</span>
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="inline-flex items-center space-x-1 text-[11px] text-slate-400">
                          <Layers className="w-3 h-3 text-cyan-400" />
                          <span>{agent.tools?.length || 0} Tools</span>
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

                <p className="text-xs text-slate-300 line-clamp-2">{agent.description}</p>

                {/* Capabilities Badges */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Detected Capabilities:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {agent.capabilities?.map((cap) => (
                      <CapabilityBadge key={cap} capability={cap} />
                    ))}
                  </div>
                </div>

                {/* System Prompt Peek */}
                <div className="space-y-1 pt-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    System Prompt:
                  </span>
                  <p className="text-xs text-slate-400 font-mono bg-background/60 p-2.5 rounded-lg border border-white/5 line-clamp-2">
                    {agent.system_prompt}
                  </p>
                </div>

                {/* Tool List Inspector */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                    <span>Tool Manifest ({agent.tools?.length || 0})</span>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {agent.tools?.map((tool) => (
                      <ToolCard key={tool.name} tool={tool} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 font-mono">
                  ID: {agent.id?.slice(0, 8)}...
                </span>
                <span className="px-3 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
                  Ready for Evaluation
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
