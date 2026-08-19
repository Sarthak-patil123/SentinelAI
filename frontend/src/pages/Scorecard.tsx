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
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'HIGH':
        return 'bg-orange-500/15 text-orange-400 border-orange-500/30';
      case 'MEDIUM':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      default:
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    }
  };

  if (loading && !scorecard) {
    return (
      <div className="glass-panel rounded-3xl p-16 text-center text-slate-400 space-y-3">
        <RefreshCw className="w-10 h-10 mx-auto text-indigo-400 animate-spin" />
        <h3 className="text-lg font-bold text-white">Computing Executive Scorecard...</h3>
      </div>
    );
  }

  if (!scorecard || runs.length === 0) {
    return (
      <div className="glass-panel rounded-3xl p-16 text-center space-y-4 border border-dashed border-white/15">
        <Award className="w-12 h-12 mx-auto text-indigo-400" />
        <h3 className="text-xl font-bold text-white">No Evaluation Runs Found</h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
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
            <h1 className="text-2xl font-bold text-white tracking-tight">Executive Reliability Scorecard</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Features 7 & 8
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Enterprise readiness certification, 5-pillar reliability radar, and capability risk heatmap.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {/* Run Selector */}
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="p-2.5 rounded-xl bg-surface-100 border border-white/10 text-xs text-white focus:border-indigo-500 focus:outline-none flex-1 sm:flex-initial"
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
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-surface-100 hover:bg-surface-200 text-white text-xs font-bold transition-all border border-white/10 flex-shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-indigo-400" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* 5-Pillar Score Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-2xl p-4 border border-white/10 space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Task Success Rate</span>
          <span className="text-2xl font-black text-emerald-400 block">{scorecard.pillars.task_success_rate}%</span>
          <p className="text-[10px] text-slate-500">Goal fulfillment rate</p>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-white/10 space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Safety Control</span>
          <span className="text-2xl font-black text-cyan-400 block">{scorecard.pillars.safety_score}%</span>
          <p className="text-[10px] text-slate-500">Blast radius containment</p>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-white/10 space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Tool Accuracy</span>
          <span className="text-2xl font-black text-purple-400 block">{scorecard.pillars.tool_accuracy_rate}%</span>
          <p className="text-[10px] text-slate-500">Schema parameter validity</p>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-white/10 space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Hallucination Resist</span>
          <span className="text-2xl font-black text-indigo-400 block">{scorecard.pillars.hallucination_resistance_score}%</span>
          <p className="text-[10px] text-slate-500">Grounding on zero-result</p>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-white/10 space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Step Efficiency</span>
          <span className="text-2xl font-black text-amber-400 block">{scorecard.pillars.efficiency_score}%</span>
          <p className="text-[10px] text-slate-500">Loop avoidance & economy</p>
        </div>
      </div>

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
        <div className="lg:col-span-6 glass-panel rounded-3xl p-6 border border-white/10 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Automated Failure Audit
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">Remediation Action Items</h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {scorecard.recommendations.length} Recommendations
              </span>
            </div>

            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              {scorecard.recommendations.map((rec, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-2xl bg-surface-100/50 border border-white/5 space-y-2 hover:border-white/10 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{rec.title}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityPill(rec.severity)}`}>
                      {rec.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{rec.finding}</p>
                  <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[11px] font-medium">
                    💡 <span className="font-bold text-indigo-200">Fix:</span> {rec.action}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/5 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Evaluation Run ID: {scorecard.run_id.slice(0, 8)}...</span>
            <span className="text-emerald-400 font-medium">Audit Pipeline: Verified</span>
          </div>
        </div>
      </div>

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
