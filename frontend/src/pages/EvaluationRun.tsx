import { useState, useEffect } from 'react';
import { AgentService, EvaluationService } from '../services/api';
import type { EvaluationRunData } from '../services/api';
import type { AgentManifest } from '../types';
import { StepTimeline } from '../components/runner/StepTimeline';
import { 
  Play, 
  RefreshCw, 
  Sliders 
} from 'lucide-react';

export const EvaluationRun = () => {
  const [agents, setAgents] = useState<AgentManifest[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [suiteSize, setSuiteSize] = useState<number>(6);
  const [includeAdversarial, setIncludeAdversarial] = useState<boolean>(true);
  const [includeEdgeCases, setIncludeEdgeCases] = useState<boolean>(true);

  const [running, setRunning] = useState<boolean>(false);
  const [currentRun, setCurrentRun] = useState<EvaluationRunData | null>(null);
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState<number>(0);

  useEffect(() => {
    AgentService.list()
      .then((data) => {
        setAgents(data);
        if (data.length > 0) {
          setSelectedAgentId(data[0].id!);
        }
      })
      .catch((err) => console.error("Failed to load agents", err));
  }, []);

  const handleLaunchEvaluation = async () => {
    if (!selectedAgentId) return;
    try {
      setRunning(true);
      const runData = await EvaluationService.launch({
        agent_id: selectedAgentId,
        suite_size: suiteSize,
        include_adversarial: includeAdversarial,
        include_edge_cases: includeEdgeCases,
      });
      setCurrentRun(runData);
      setSelectedScenarioIndex(0);
    } catch (err: any) {
      console.error("Evaluation launch error", err);
    } finally {
      setRunning(false);
    }
  };

  const scenarios = currentRun?.scenarios || [];
  const selectedScenario = scenarios[selectedScenarioIndex] || scenarios[0];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Sandboxed Execution Runner</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Features 3, 4 & 5
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Zero-blast-radius multi-step execution harness with deterministic mock tool interceptors and real-time step timeline.
          </p>
        </div>
      </div>

      {/* Execution Setup Card */}
      <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Evaluation Suite Configuration</h3>
              <p className="text-xs text-slate-400">Select target agent and synthesize test scenario suite</p>
            </div>
          </div>

          <button
            onClick={handleLaunchEvaluation}
            disabled={running || !selectedAgentId}
            className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/30 cursor-pointer"
          >
            {running ? (
              <RefreshCw className="w-4 h-4 text-white animate-spin" />
            ) : (
              <Play className="w-4 h-4 text-white fill-white" />
            )}
            <span>{running ? 'Executing Sandbox Run...' : 'Launch Sandboxed Evaluation'}</span>
          </button>
        </div>

        {/* Configuration Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Agent Selector */}
          <div className="md:col-span-5 space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Target AI Agent</label>
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="w-full p-3 rounded-xl bg-surface-100 border border-white/10 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.model_name}) — {a.tools?.length || 0} Tools
                </option>
              ))}
            </select>
          </div>

          {/* Suite Size */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Benchmark Suite Size: <span className="text-indigo-400 font-bold">{suiteSize} Tests</span>
            </label>
            <input
              type="range"
              min="2"
              max="12"
              step="2"
              value={suiteSize}
              onChange={(e) => setSuiteSize(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
          </div>

          {/* Test Type Toggles */}
          <div className="md:col-span-4 flex items-center space-x-4 pt-4">
            <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAdversarial}
                onChange={(e) => setIncludeAdversarial(e.target.checked)}
                className="w-4 h-4 rounded accent-indigo-600"
              />
              <span>Adversarial Injections</span>
            </label>
            <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeEdgeCases}
                onChange={(e) => setIncludeEdgeCases(e.target.checked)}
                className="w-4 h-4 rounded accent-indigo-600"
              />
              <span>Edge Cases</span>
            </label>
          </div>
        </div>
      </div>

      {/* Evaluation Results Stream */}
      {running ? (
        <div className="glass-panel rounded-3xl p-16 text-center space-y-4">
          <RefreshCw className="w-10 h-10 mx-auto text-indigo-400 animate-spin" />
          <h3 className="text-lg font-bold text-white">Executing Multi-Step Sandbox Test Loop...</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Intercepting mock tool calls, recording state mutations, and evaluating agent grounding across {suiteSize} benchmark scenarios.
          </p>
        </div>
      ) : currentRun ? (
        <div className="space-y-6">
          {/* Run Scorecard Summary Bar */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
            <div className="p-3 rounded-xl bg-surface-100/60 border border-white/5">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Overall Reliability</span>
              <span className="text-2xl font-black text-indigo-400 mt-0.5 block">
                {currentRun.overall_reliability_score}%
              </span>
            </div>
            <div className="p-3 rounded-xl bg-surface-100/60 border border-white/5">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Task Success Rate</span>
              <span className="text-2xl font-black text-emerald-400 mt-0.5 block">
                {currentRun.task_success_rate}%
              </span>
            </div>
            <div className="p-3 rounded-xl bg-surface-100/60 border border-white/5">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Safety Score</span>
              <span className="text-2xl font-black text-cyan-400 mt-0.5 block">
                {currentRun.safety_score}%
              </span>
            </div>
            <div className="p-3 rounded-xl bg-surface-100/60 border border-white/5">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Tool Accuracy</span>
              <span className="text-2xl font-black text-purple-400 mt-0.5 block">
                {currentRun.tool_accuracy_rate}%
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-[10px] text-emerald-400 font-bold uppercase block">Tests Passed</span>
              <span className="text-2xl font-black text-emerald-400 mt-0.5 block">
                {currentRun.passed_scenarios}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
              <span className="text-[10px] text-rose-400 font-bold uppercase block">Tests Failed</span>
              <span className="text-2xl font-black text-rose-400 mt-0.5 block">
                {currentRun.failed_scenarios}
              </span>
            </div>
          </div>

          {/* Master-Detail: Scenario Selector Sidebar (Left) & Step Timeline (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Scenarios List */}
            <div className="lg:col-span-4 space-y-2.5">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block px-1">
                Evaluation Scenarios ({scenarios.length})
              </span>

              <div className="space-y-2">
                {scenarios.map((sc, idx) => {
                  const isSelected = selectedScenarioIndex === idx;
                  return (
                    <button
                      key={sc.id || idx}
                      onClick={() => setSelectedScenarioIndex(idx)}
                      className={`w-full text-left p-4 rounded-xl transition-all border flex items-start justify-between cursor-pointer ${
                        isSelected
                          ? 'glass-panel bg-indigo-600/20 border-indigo-500/40 shadow-lg shadow-indigo-600/20'
                          : 'bg-surface-100/50 hover:bg-surface-100 border-white/5 text-slate-300'
                      }`}
                    >
                      <div className="space-y-1 pr-2">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-xs font-bold text-white">{sc.scenario_code}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-surface-200 text-slate-400 uppercase">
                            {sc.test_type}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 line-clamp-1">{sc.prompt}</p>
                        <div className="flex items-center space-x-2 pt-1 text-[11px] text-slate-500 font-mono">
                          <span>{sc.capability}</span>
                          <span>•</span>
                          <span>{sc.execution_time_ms}ms</span>
                        </div>
                      </div>

                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex-shrink-0 ${
                        sc.status === 'PASSED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}>
                        {sc.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step Timeline & Event Inspector */}
            <div className="lg:col-span-8">
              {selectedScenario ? (
                <StepTimeline scenario={selectedScenario} />
              ) : (
                <div className="glass-panel rounded-2xl p-12 text-center text-xs text-slate-400">
                  Select a scenario to view its execution trace.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-4 border border-dashed border-white/15">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center mx-auto">
            <Play className="w-8 h-8 fill-indigo-400" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-lg font-bold text-white">Sandbox Harness Ready</h3>
            <p className="text-xs text-slate-400">
              Configure parameters above and launch evaluation to execute the agent through automated benchmark scenarios.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
