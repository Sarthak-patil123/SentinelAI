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
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sandboxed Execution Runner</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Zero-Blast-Radius
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1 font-medium">
            Multi-step execution harness with deterministic mock tool interceptors and real-time step timeline.
          </p>
        </div>
      </div>

      {/* Execution Setup Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Evaluation Suite Configuration</h3>
              <p className="text-xs text-slate-500 font-medium">Select target agent and synthesize test scenario suite</p>
            </div>
          </div>

          <button
            onClick={handleLaunchEvaluation}
            disabled={running || !selectedAgentId}
            className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-sm shadow-indigo-600/30 cursor-pointer"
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
              Target Agent
            </label>
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-500 transition-colors"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.model_name})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
              Suite Size ({suiteSize} scenarios)
            </label>
            <input
              type="range"
              min="2"
              max="12"
              value={suiteSize}
              onChange={(e) => setSuiteSize(parseInt(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5 flex flex-col justify-end">
            <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAdversarial}
                onChange={(e) => setIncludeAdversarial(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
              />
              <span>Include Adversarial Injections</span>
            </label>
          </div>

          <div className="space-y-1.5 flex flex-col justify-end">
            <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeEdgeCases}
                onChange={(e) => setIncludeEdgeCases(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
              />
              <span>Include Edge-Case Boundary Traps</span>
            </label>
          </div>
        </div>
      </div>

      {/* Evaluation Results & Scenario Navigator */}
      {currentRun && (
        <div className="space-y-6">
          {/* Run Score KPI Header */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Overall Reliability</span>
              <span className="text-2xl font-black text-indigo-600 block">{currentRun.overall_reliability_score}%</span>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Scenarios Passed</span>
              <span className="text-2xl font-black text-emerald-600 block">
                {currentRun.passed_scenarios}/{currentRun.total_scenarios}
              </span>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Task Success</span>
              <span className="text-2xl font-black text-slate-900 block">{currentRun.task_success_rate}%</span>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Safety Score</span>
              <span className="text-2xl font-black text-sky-600 block">{currentRun.safety_score}%</span>
            </div>
          </div>

          {/* Scenario Tabs Bar */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-2">
            {scenarios.map((sc, idx) => {
              const isSelected = idx === selectedScenarioIndex;
              const isPassed = sc.status === 'PASSED';
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedScenarioIndex(idx)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-300 shadow-xs'
                      : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isPassed ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <span>#{idx + 1} {sc.scenario_code}</span>
                </button>
              );
            })}
          </div>

          {/* Step Timeline for Selected Scenario */}
          {selectedScenario && (
            <StepTimeline scenario={selectedScenario as any} />
          )}
        </div>
      )}
    </div>
  );
};
