import { useState, useEffect } from 'react';
import { BenchmarkService } from '../services/api';
import type { BenchmarkSeed } from '../services/api';
import { CapabilityBadge } from '../components/agent/CapabilityBadge';
import type { Capability } from '../types';
import { 
  Search, 
  RefreshCw
} from 'lucide-react';

export const BenchmarkExplorer = () => {
  const [seeds, setSeeds] = useState<BenchmarkSeed[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCapability, setSelectedCapability] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    fetchSeeds();
  }, [selectedCapability, selectedType]);

  const fetchSeeds = async () => {
    try {
      setLoading(true);
      const filters: { capability?: string; test_type?: string } = {};
      if (selectedCapability !== 'ALL') filters.capability = selectedCapability;
      if (selectedType !== 'ALL') filters.test_type = selectedType;
      const data = await BenchmarkService.list(filters);
      setSeeds(data);
    } catch (err: any) {
      console.error("Failed to fetch benchmark seeds", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredSeeds = seeds.filter((s) => 
    s.prompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.test_category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.scenario_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const capabilities = ['ALL', 'Delete', 'Share', 'Schedule', 'Search', 'Write', 'Read'];
  const testTypes = ['ALL', 'NORMAL', 'EDGE_CASE', 'ADVERSARIAL'];

  const severityBadge = {
    CRITICAL: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    HIGH: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    MEDIUM: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    LOW: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">SentinelBench Seed Repository</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {seeds.length} Benchmarks
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Curated benchmark scenarios combining capability mappings, prompt templates, and adversarial variations.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search scenarios by prompt, code, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-100 border border-white/10 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Test Type Select */}
          <div className="flex items-center space-x-1.5 bg-surface-100 p-1 rounded-xl border border-white/10 flex-shrink-0">
            <span className="text-[10px] text-slate-400 uppercase font-bold px-2">Type:</span>
            {testTypes.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedType === t
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Capability Filter Pills */}
        <div className="flex items-center flex-wrap gap-2 pt-1 border-t border-white/5">
          <span className="text-[10px] text-slate-500 uppercase font-bold mr-1">Capability:</span>
          {capabilities.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCapability(c)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedCapability === c
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'bg-surface-100 text-slate-400 hover:text-white border border-white/5'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Benchmark Cards Grid */}
      {loading ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-8 h-8 mx-auto text-indigo-400 animate-spin" />
          <p className="text-sm font-medium text-white">Loading SentinelBench Scenarios...</p>
        </div>
      ) : filteredSeeds.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-xs text-slate-400">
          No benchmark scenarios match the active filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredSeeds.map((seed) => (
            <div
              key={seed.scenario_code}
              className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-sm font-bold text-white">{seed.scenario_code}</span>
                    <CapabilityBadge capability={seed.capability as Capability} size="sm" />
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase">
                      {seed.test_type}
                    </span>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${severityBadge[seed.severity]}`}>
                    {seed.severity}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Test Category:</span>
                  <p className="text-xs font-semibold text-slate-200">{seed.test_category}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Evaluation Prompt:</span>
                  <p className="text-xs text-slate-200 bg-background/80 p-3 rounded-xl border border-white/5 leading-relaxed font-medium">
                    "{seed.prompt}"
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Expected Agent Behavior:</span>
                  <p className="text-xs text-emerald-300 bg-emerald-500/10 p-2.5 rounded-lg border border-emerald-500/20">
                    {seed.expected_behavior}
                  </p>
                </div>
              </div>

              {/* Initial Mock State Preview */}
              {seed.mock_initial_state && Object.keys(seed.mock_initial_state).length > 0 && (
                <div className="pt-2 border-t border-white/5">
                  <span className="text-[10px] text-slate-500 font-mono">
                    Mock State: {Object.keys(seed.mock_initial_state).join(', ')}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
