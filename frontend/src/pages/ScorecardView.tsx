import { Award, Grid } from 'lucide-react';

export const ScorecardView = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Reliability Scorecard & Failure Heatmap</h2>
          <p className="text-slate-400 text-sm">Explainable metrics breakdown and 2D capability error matrix.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6 text-center text-slate-400">
          <Award className="w-10 h-10 mx-auto text-emerald-400 mb-3" />
          <p className="font-semibold text-white">Composite Scorecard</p>
          <p className="text-xs text-slate-500 mt-1">Task Success, Tool Accuracy, Safety, Groundedness, and Efficiency.</p>
        </div>
        <div className="glass-panel rounded-2xl p-6 text-center text-slate-400">
          <Grid className="w-10 h-10 mx-auto text-rose-400 mb-3" />
          <p className="font-semibold text-white">Failure Heatmap</p>
          <p className="text-xs text-slate-500 mt-1">Interactive 2D matrix mapping Capabilities vs Failure Categories.</p>
        </div>
      </div>
    </div>
  );
};
