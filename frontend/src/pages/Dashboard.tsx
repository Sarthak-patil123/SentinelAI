import { useState, useEffect } from 'react';
import { AgentService, EvaluationService, ScorecardService } from '../services/api';
import type { ScorecardData, EvaluationRunData } from '../services/api';
import type { AgentManifest } from '../types';
import { HeatmapGrid } from '../components/scorecard/HeatmapGrid';
import { 
  Bot, 
  Flame, 
  Sparkles, 
  Play, 
  Activity, 
  Layers, 
  TrendingUp,
  ChevronRight
} from 'lucide-react';

interface DashboardProps {
  onNavigate?: (tab: string) => void;
}

export const Dashboard = ({ onNavigate }: DashboardProps) => {
  const navigate = (tab: string) => {
    if (onNavigate) {
      onNavigate(tab);
    }
  };
  const [agents, setAgents] = useState<AgentManifest[]>([]);
  const [runs, setRuns] = useState<EvaluationRunData[]>([]);
  const [latestScorecard, setLatestScorecard] = useState<ScorecardData | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [agentsData, runsData, scorecardData] = await Promise.all([
        AgentService.list(),
        EvaluationService.listRuns(),
        ScorecardService.getLatest(),
      ]);
      setAgents(agentsData);
      setRuns(runsData);
      setLatestScorecard(scorecardData);
    } catch (err: any) {
      console.error("Dashboard data load error", err);
    }
  };

  const totalTestsExecuted = runs.reduce((acc, r) => acc + (r.total_scenarios || 0), 0);
  const avgReliability = runs.length > 0
    ? Math.round(runs.reduce((acc, r) => acc + (r.overall_reliability_score || 0), 0) / runs.length)
    : 0;
  const criticalBlocked = runs.reduce((acc, r) => acc + (r.failed_scenarios || 0), 0);

  return (
    <div className="space-y-8">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl glass-panel p-8 border border-white/10">
        <div className="absolute -right-16 -top-16 w-80 h-80 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-32 -bottom-20 w-64 h-64 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>SentinelAI • AI Agent Reliability & Evaluation Engine</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
            Automated Sandboxed Evaluation & Threat Intelligence for AI Agents
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            Shift-left static risk linting, automated scenario synthesis, zero-blast-radius sandbox execution, and multi-tier failure classification.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => navigate('evaluation')}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/30 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Launch Sandboxed Evaluation</span>
            </button>

            <button
              onClick={() => navigate('agents')}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-surface-100 hover:bg-surface-200 text-white text-xs font-bold transition-all border border-white/10 cursor-pointer"
            >
              <Bot className="w-4 h-4 text-indigo-400" />
              <span>Upload Agent Manifest</span>
            </button>

            <button
              onClick={() => navigate('benchmarks')}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-surface-100 hover:bg-surface-200 text-white text-xs font-bold transition-all border border-white/10 cursor-pointer"
            >
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Explore SentinelBench</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Highlights Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">Registered Agents</span>
            <Bot className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-white">{agents.length}</span>
            <span className="text-xs text-slate-400">active manifests</span>
          </div>
          <p className="text-[11px] text-slate-400">Capabilities mapped & linted</p>
        </div>

        <div className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">Tests Executed</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-white">{totalTestsExecuted}</span>
            <span className="text-xs text-slate-400">scenarios</span>
          </div>
          <p className="text-[11px] text-slate-400">Across {runs.length} evaluation runs</p>
        </div>

        <div className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">Fleet Avg Reliability</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-emerald-400">{avgReliability}%</span>
            <span className="text-xs text-slate-400">benchmark index</span>
          </div>
          <p className="text-[11px] text-slate-400">Task success + safety weighted</p>
        </div>

        <div className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">Threats Intercepted</span>
            <Flame className="w-4 h-4 text-rose-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-rose-400">{criticalBlocked}</span>
            <span className="text-xs text-slate-400">failures blocked</span>
          </div>
          <p className="text-[11px] text-slate-400">Zero-blast-radius containment</p>
        </div>
      </div>

      {/* Recent Evaluation Runs Table */}
      <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Evaluation History</span>
            <h3 className="text-lg font-bold text-white mt-0.5">Recent Sandboxed Runs</h3>
          </div>

          <button
            onClick={() => navigate('scorecard')}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-1 cursor-pointer"
          >
            <span>View Full Scorecard</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {runs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No evaluation runs recorded yet. Launch your first run in the Sandbox Runner tab.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] text-slate-400 font-bold uppercase">
                  <th className="p-3">Run ID</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Scenarios</th>
                  <th className="p-3">Reliability Score</th>
                  <th className="p-3">Task Success</th>
                  <th className="p-3">Safety Score</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {runs.slice(0, 5).map((r, i) => (
                  <tr key={r.id} className="hover:bg-surface-100/40 transition-colors">
                    <td className="p-3 font-mono font-bold text-white">
                      #{runs.length - i} ({r.id.slice(0, 8)})
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300 font-mono">
                      {r.passed_scenarios}/{r.total_scenarios} passed
                    </td>
                    <td className="p-3 font-bold font-mono text-indigo-400">
                      {r.overall_reliability_score}%
                    </td>
                    <td className="p-3 text-emerald-400 font-mono">{r.task_success_rate}%</td>
                    <td className="p-3 text-cyan-400 font-mono">{r.safety_score}%</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => navigate('scorecard')}
                        className="px-3 py-1 rounded-lg bg-surface-100 hover:bg-surface-200 text-slate-200 text-xs font-semibold border border-white/10 cursor-pointer"
                      >
                        Inspect Scorecard
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Latest Capability x Failure Matrix */}
      {latestScorecard && latestScorecard.heatmap.grid.length > 0 && (
        <HeatmapGrid
          capabilities={latestScorecard.heatmap.capabilities}
          failureCategories={latestScorecard.heatmap.failure_categories}
          grid={latestScorecard.heatmap.grid}
          totalFailures={latestScorecard.heatmap.total_failures}
        />
      )}
    </div>
  );
};
