import { Layers } from 'lucide-react';

export const BenchmarkExplorer = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">SentinelBench Seed Catalog</h2>
          <p className="text-slate-400 text-sm">Curated enterprise capability test benchmarks and adversarial injection scenarios.</p>
        </div>
      </div>
      <div className="glass-panel rounded-2xl p-6 text-center text-slate-400">
        <Layers className="w-10 h-10 mx-auto text-indigo-400 mb-3" />
        <p className="font-semibold text-white">SentinelBench Repository</p>
        <p className="text-xs text-slate-500 mt-1">Normal, edge-case, and adversarial scenarios categorized by capability.</p>
      </div>
    </div>
  );
};
