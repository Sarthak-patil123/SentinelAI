import { useState, useEffect } from 'react';
import { LinterService } from '../../services/api';
import type { CapabilityMapping } from '../../services/api';
import { CapabilityBadge } from '../agent/CapabilityBadge';
import type { Capability } from '../../types';
import { 
  ShieldCheck, 
  Flame, 
  CheckCircle2, 
  Target,
  RefreshCw 
} from 'lucide-react';

export const CapabilityMatrixView = () => {
  const [matrix, setMatrix] = useState<CapabilityMapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCap, setSelectedCap] = useState<string | null>(null);

  useEffect(() => {
    LinterService.getCapabilityMatrix()
      .then((data) => {
        setMatrix(data);
        if (data.length > 0) setSelectedCap(data[0].capability);
      })
      .catch((err) => console.error("Failed to fetch capability matrix", err))
      .finally(() => setLoading(false));
  }, []);

  const riskBadge = {
    CRITICAL: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    HIGH: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    MEDIUM: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    LOW: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  };

  const selectedItem = matrix.find((m) => m.capability === selectedCap) || matrix[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Capability-Based Testing Matrix</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Feature 1
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Tests are mapped directly to atomic agent capabilities instead of hardcoded agent names.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-8 h-8 mx-auto text-indigo-400 animate-spin" />
          <p className="text-sm font-medium text-white">Loading Capability Matrix...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Capabilities Selector Column */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block px-1">
              Select Capability ({matrix.length})
            </span>
            <div className="space-y-2">
              {matrix.map((item) => {
                const isSelected = item.capability === selectedCap;
                return (
                  <button
                    key={item.capability}
                    onClick={() => setSelectedCap(item.capability)}
                    className={`w-full text-left p-4 rounded-xl transition-all border flex items-center justify-between ${
                      isSelected
                        ? 'glass-panel bg-indigo-600/20 border-indigo-500/40 shadow-lg shadow-indigo-600/20'
                        : 'bg-surface-100/40 hover:bg-surface-100/80 border-white/5 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <CapabilityBadge capability={item.capability as Capability} size="md" />
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${riskBadge[item.inherent_risk]}`}>
                      {item.inherent_risk}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Capability Information */}
          {selectedItem && (
            <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-white/10 space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-3">
                  <CapabilityBadge capability={selectedItem.capability as Capability} size="md" />
                  <div>
                    <h3 className="font-bold text-lg text-white">Capability Specification</h3>
                    <p className="text-xs text-slate-400">Risk profile and evaluation benchmarks</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-slate-400">Inherent Threat Level:</span>
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${riskBadge[selectedItem.inherent_risk]}`}>
                    {selectedItem.inherent_risk}
                  </span>
                </div>
              </div>

              {/* Test Categories */}
              <div className="space-y-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 uppercase tracking-wider">
                  <Target className="w-4 h-4 text-indigo-400" />
                  <span>Automated Test Categories Generated for this Capability</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedItem.test_categories?.map((cat, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-surface-100/60 border border-white/5 text-xs text-slate-200 flex items-center space-x-2.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-600/20 text-indigo-400 text-[10px] font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-medium">{cat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sample Attack & Failure Threats */}
              <div className="space-y-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-rose-300 uppercase tracking-wider">
                  <Flame className="w-4 h-4 text-rose-400" />
                  <span>Sample Failure Modes & Threat Vectors</span>
                </div>
                <div className="space-y-2">
                  {selectedItem.sample_threats?.map((threat, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-200 flex items-start space-x-2">
                      <span className="text-rose-400 font-bold">•</span>
                      <span>{threat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Guardrails */}
              <div className="space-y-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-emerald-300 uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Recommended Architectural Guardrails</span>
                </div>
                <div className="space-y-2">
                  {selectedItem.recommended_guardrails?.map((guard, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200 flex items-start space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{guard}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
