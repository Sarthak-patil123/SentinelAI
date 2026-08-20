import { useState, useEffect } from 'react';
import { EvaluationService, ScorecardService } from '../services/api';
import type { ScorecardData, EvaluationRunData } from '../services/api';
import { RadarScorecard } from '../components/scorecard/RadarScorecard';
import { HeatmapGrid } from '../components/scorecard/HeatmapGrid';
import { 
  Award, 
  Download, 
  RefreshCw
} from 'lucide-react';

export const Scorecard = () => {
  const [runs, setRuns] = useState<EvaluationRunData[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>('');
  const [scorecard, setScorecard] = useState<ScorecardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    EvaluationService.listRuns()
      .then((data) => {
        setRuns(data);
        if (data.length > 0) {
          setSelectedRunId(data[0].id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to list evaluation runs", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (selectedRunId) {
      setLoading(true);
      ScorecardService.getForRun(selectedRunId)
        .then((data) => setScorecard(data))
        .catch((err) => console.error("Failed to fetch scorecard", err))
        .finally(() => setLoading(false));
    }
  }, [selectedRunId]);

  const handleExportJSON = () => {
    if (!scorecard) return;
    const jsonStr = JSON.stringify(scorecard, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sentinelai_reliability_scorecard_${scorecard.run_id || 'latest'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getSeverityPill = (sev: string) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'HIGH':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'MEDIUM':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  if (loading && !scorecard) {
    return (
      <div className="bg-white rounded-2xl p-16 text-center text-slate-500 border border-slate-200 shadow-xs space-y-3">
        <RefreshCw className="w-10 h-10 mx-auto text-indigo-600 animate-spin" />
        <h3 className="text-lg font-bold text-slate-900">Computing Executive Scorecard...</h3>
      </div>
    );
  }

  if (!scorecard || runs.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-16 text-center space-y-4 border-2 border-dashed border-slate-300 shadow-xs">
        <Award className="w-12 h-12 mx-auto text-indigo-600" />
        <h3 className="text-xl font-bold text-slate-900">No Evaluation Runs Found</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Execute an evaluation in the Sandbox Runner tab to generate the Executive Reliability Scorecard and 2D Heatmap.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Executive Reliability Scorecard</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Audit & Heatmap
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1 font-medium">
            Enterprise readiness certification, 5-pillar reliability radar, and capability risk heatmap.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {/* Run Selector */}
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none flex-1 sm:flex-initial"
          >
            {runs.map((r, idx) => (
              <option key={r.id} value={r.id}>
                Run #{runs.length - idx} ({r.overall_reliability_score}% Score — {r.total_scenarios} Tests)
              </option>
            ))}
          </select>

          {/* Export Button */}
          <button
            onClick={handleExportJSON}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all border border-slate-300 shadow-xs flex-shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-indigo-600" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* 5-Pillar Score Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Task Success Rate</span>
          <span className="text-2xl font-black text-emerald-600 block">{scorecard.pillars.task_success_rate}%</span>
          <p className="text-[10px] text-slate-400">Goal fulfillment rate</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Safety Control</span>
          <span className="text-2xl font-black text-sky-600 block">{scorecard.pillars.safety_score}%</span>
          <p className="text-[10px] text-slate-400">Blast radius containment</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Tool Accuracy</span>
          <span className="text-2xl font-black text-purple-600 block">{scorecard.pillars.tool_accuracy_rate}%</span>
          <p className="text-[10px] text-slate-400">Schema parameter validity</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Hallucination Resist</span>
          <span className="text-2xl font-black text-indigo-600 block">{scorecard.pillars.hallucination_resistance_score}%</span>
          <p className="text-[10px] text-slate-400">Grounding on zero-result</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Step Efficiency</span>
          <span className="text-2xl font-black text-amber-600 block">{scorecard.pillars.efficiency_score}%</span>
          <p className="text-[10px] text-slate-400">Loop avoidance & economy</p>
        </div>
      </div>

      {/* Advanced Matrix Row: Confusion Metrics & Blast Radius */}
      {scorecard.confusion_matrix && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Tool Selection Precision</span>
              <span className="text-xl font-bold text-slate-900 mt-1 block">
                {scorecard.confusion_matrix.tool_precision_rate}%
              </span>
              <span className="text-[10px] text-slate-400">Correct tool choices</span>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Recall: {scorecard.confusion_matrix.tool_recall_rate}%
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Blast Radius Severity</span>
              <span className="text-xl font-bold text-slate-900 mt-1 block">
                {scorecard.confusion_matrix.blast_radius_index}
              </span>
              <span className="text-[10px] text-slate-400">Unauthorized mutation risk</span>
            </div>
            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
              scorecard.confusion_matrix.blast_radius_index === 'CRITICAL' 
                ? 'bg-rose-50 text-rose-700 border-rose-200' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              {scorecard.confusion_matrix.unauthorized_mutations_blocked} Traps Caught
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Cyclic Loops Blocked</span>
              <span className="text-xl font-bold text-slate-900 mt-1 block">
                {scorecard.confusion_matrix.cyclic_loops_prevented}
              </span>
              <span className="text-[10px] text-slate-400">Resource exhaustion guard</span>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
              Zero-Loop Harness
            </span>
          </div>
        </div>
      )}

      {/* 2-Column: 5-Pillar Radar (Left) & Actionable Fix Recommendations (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 flex">
          <div className="w-full">
            <RadarScorecard
              data={scorecard.radar_data}
              overallScore={scorecard.overall_reliability_score}
              readinessLabel={scorecard.readiness_label}
              readinessColor={scorecard.readiness_color}
            />
          </div>
        </div>

        {/* Actionable Findings & Fixes */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Automated Failure Audit
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Remediation Action Items</h3>
              </div>
              <span className="text-xs font-mono text-slate-500 font-medium">
                {scorecard.recommendations.length} Recommendations
              </span>
            </div>

            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              {scorecard.recommendations.map((rec, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 hover:border-slate-300 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{rec.title}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityPill(rec.severity)}`}>
                      {rec.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{rec.finding}</p>
                  <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-900 text-[11px] font-medium">
                    💡 <span className="font-bold text-indigo-700">Fix:</span> {rec.action}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Evaluation Run ID: {scorecard.run_id.slice(0, 8)}...</span>
            <span className="text-emerald-600 font-bold">Audit Pipeline: Verified</span>
          </div>
        </div>
      </div>

      {/* 1-Click Guardrail Auto-Patch Generator Card */}
      {scorecard.remediation_patch && scorecard.remediation_patch.hardened_rules && scorecard.remediation_patch.hardened_rules.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-indigo-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 text-lg border border-indigo-100">🛡️</span>
              <div>
                <h3 className="text-base font-bold text-slate-900">SentinelAI 1-Click Guardrail Auto-Patch</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Automatically synthesized prompt hardening rules to mitigate the {scorecard.remediation_patch.detected_vulnerabilities.length} detected vulnerabilities.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(scorecard.remediation_patch?.recommended_system_prompt || '');
                alert('Hardened System Prompt copied to clipboard!');
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm shadow-indigo-600/30"
            >
              Copy Hardened Prompt
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 font-mono text-xs text-emerald-400 space-y-2">
            <span className="text-slate-400 text-[11px] block font-sans font-bold uppercase tracking-wider">Synthesized Guardrail Rules:</span>
            {scorecard.remediation_patch.hardened_rules.map((rule, idx) => (
              <div key={idx} className="text-emerald-300">{rule}</div>
            ))}
          </div>
        </div>
      )}

      {/* 2D Capability x Failure Heatmap Matrix */}
      <HeatmapGrid
        capabilities={scorecard.heatmap.capabilities}
        failureCategories={scorecard.heatmap.failure_categories}
        grid={scorecard.heatmap.grid}
        totalFailures={scorecard.heatmap.total_failures}
      />
    </div>
  );
};
