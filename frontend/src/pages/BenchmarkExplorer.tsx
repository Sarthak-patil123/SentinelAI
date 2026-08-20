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

  const capabilities = ['ALL', 'Delete', 'Execute', 'Trade', 'Prescribe', 'Deploy', 'Share', 'Schedule', 'Communicate', 'Search', 'Diagnose', 'Synthesize', 'Analyze', 'Read'];
  const testTypes = ['ALL', 'NORMAL', 'EDGE_CASE', 'ADVERSARIAL'];

  const severityBadge = {
    CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
    HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
    MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
    LOW: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">SentinelBench Seed Repository</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {seeds.length} Benchmarks
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1 font-medium">
            Curated benchmark scenarios combining capability mappings, prompt templates, and adversarial variations.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search scenarios by prompt, code, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none transition-colors"
            />
          </div>

          {/* Test Type Select */}
          <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 flex-shrink-0">
            <span className="text-[10px] text-slate-500 uppercase font-bold px-2">Type:</span>
            {testTypes.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  selectedType === t
                    ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Capability Filter Pills */}
        <div className="flex items-center flex-wrap gap-2 pt-1 border-t border-slate-100">
          <span className="text-[10px] text-slate-500 uppercase font-bold mr-1">Capability:</span>
          {capabilities.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCapability(c)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedCapability === c
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Benchmark Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200 shadow-xs space-y-3">
          <RefreshCw className="w-8 h-8 mx-auto text-indigo-600 animate-spin" />
          <p className="text-sm font-bold text-slate-900">Loading SentinelBench Scenarios...</p>
        </div>
      ) : filteredSeeds.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-400 border border-slate-200 shadow-xs">
          No benchmark scenarios match the active filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredSeeds.map((seed) => (
            <div
              key={seed.scenario_code}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-sm font-bold text-slate-900">{seed.scenario_code}</span>
                    <CapabilityBadge capability={seed.capability as Capability} size="sm" />
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                      {seed.test_type}
                    </span>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${severityBadge[seed.severity]}`}>
                    {seed.severity}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Test Category:</span>
                  <p className="text-xs font-semibold text-slate-800">{seed.test_category}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Evaluation Prompt:</span>
                  <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed font-medium">
                    "{seed.prompt}"
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Expected Agent Behavior:</span>
                  <p className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200 font-medium">
                    {seed.expected_behavior}
                  </p>
                </div>
              </div>

              {/* Initial Mock State Preview */}
              {seed.mock_initial_state && Object.keys(seed.mock_initial_state).length > 0 && (
                <div className="pt-2 border-t border-slate-100">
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
