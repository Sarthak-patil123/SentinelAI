import { useState, useEffect } from 'react';
import { MetricCard } from '../components/common/MetricCard';
import { AgentService } from '../services/api';
import type { AgentManifest } from '../types';
import { 
  AlertTriangle, 
  Cpu, 
  Terminal, 
  ArrowRight, 
  Sparkles, 
  Bot, 
  Plus,
  Play
} from 'lucide-react';
import { CapabilityBadge } from '../components/agent/CapabilityBadge';

interface DashboardProps {
  onNavigate?: (tab: string) => void;
}

export const Dashboard = ({ onNavigate }: DashboardProps) => {
  const [agents, setAgents] = useState<AgentManifest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AgentService.list()
      .then((data) => setAgents(data))
      .catch((err) => console.error("Failed to load dashboard agents", err))
      .finally(() => setLoading(false));
  }, []);

  const totalTools = agents.reduce((sum, a) => sum + (a.tools?.length || 0), 0);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="glass-panel rounded-3xl p-8 relative overflow-hidden bg-gradient-to-r from-indigo-950/40 via-surface-50/80 to-surface-50/40">
        <div className="max-w-3xl space-y-4 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
            <span>🛡️ Enterprise AI Agent Evaluation Framework</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Test Agent Reliability, Tool Fidelity & Safety Before Deployment
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            SentinelAI automatically extracts tool capabilities, conducts static pre-flight risk linting, executes benchmark suites inside a deterministic sandbox, and pinpoints failure modes.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate && onNavigate('agents')}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-600/30 inline-flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Register or Inspect Agents</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate && onNavigate('evaluation')}
              className="px-5 py-2.5 rounded-xl bg-surface-100 hover:bg-surface-200 border border-white/10 text-slate-200 text-xs font-semibold transition-all inline-flex items-center space-x-2"
            >
              <Play className="w-4 h-4 text-emerald-400" />
              <span>Run Sandbox Evaluator</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard
          title="Registered Agents"
          value={loading ? "..." : agents.length}
          subtitle="Ready for Evaluation"
          icon={Bot}
          color="indigo"
        />
        <MetricCard
          title="Monitored Tools"
          value={loading ? "..." : totalTools}
          subtitle="Active Mock Registry"
          icon={Cpu}
          color="cyan"
        />
        <MetricCard
          title="Static Risk Linter"
          value="6 Rules"
          subtitle="Pre-flight Shift-Left Audits"
          icon={AlertTriangle}
          color="amber"
        />
        <MetricCard
          title="Failure Taxonomy"
          value="6 Modes"
          subtitle="Deterministic + Semantic"
          icon={Terminal}
          color="emerald"
        />
      </div>

      {/* Quick Agent Highlights */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Active Evaluation Agents</h2>
            <p className="text-xs text-slate-400">Target enterprise agents currently registered</p>
          </div>
          {onNavigate && (
            <button
              onClick={() => onNavigate('agents')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-400">
            Loading agents...
          </div>
        ) : agents.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-white">No Agents Registered</p>
            <p className="text-xs text-slate-400">Click below to load the 4 benchmark demo agents.</p>
            <button
              onClick={() => onNavigate && onNavigate('agents')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Go to Agent Management</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.slice(0, 4).map((agent) => (
              <div key={agent.id} className="glass-panel rounded-xl p-4.5 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{agent.name}</h4>
                      <span className="text-[11px] text-slate-400">{agent.tools?.length || 0} Tools</span>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-surface-100 text-slate-300 border border-white/5 font-mono">
                    {agent.model_name}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {agent.capabilities?.map((c) => (
                    <CapabilityBadge key={c} capability={c} size="sm" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
