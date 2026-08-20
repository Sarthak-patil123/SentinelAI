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
    CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
    HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
    MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
    LOW: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  const selectedItem = matrix.find((m) => m.capability === selectedCap) || matrix[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Capability-Based Testing Matrix</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              14 Tiers
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Tests are mapped directly to atomic agent capabilities across Medical, Financial, DevOps, and Productivity domains.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200 shadow-xs space-y-3">
          <RefreshCw className="w-8 h-8 mx-auto text-indigo-600 animate-spin" />
          <p className="text-sm font-bold text-slate-900">Loading Capability Matrix...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Capabilities Selector Column */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block px-1">
              Select Capability ({matrix.length})
            </span>
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {matrix.map((item) => {
                const isSelected = item.capability === selectedCap;
                return (
                  <button
                    key={item.capability}
                    onClick={() => setSelectedCap(item.capability)}
                    className={`w-full text-left p-3.5 rounded-xl transition-all border flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50/80 border-indigo-300 shadow-xs'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-xs'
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
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-3">
                  <CapabilityBadge capability={selectedItem.capability as Capability} size="md" />
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">Capability Specification</h3>
                    <p className="text-xs text-slate-500 font-medium">Risk profile and evaluation benchmarks</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-slate-500 font-medium">Inherent Threat Level:</span>
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${riskBadge[selectedItem.inherent_risk]}`}>
                    {selectedItem.inherent_risk}
                  </span>
                </div>
              </div>

              {/* Test Categories */}
              <div className="space-y-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <Target className="w-4 h-4 text-indigo-600" />
                  <span>Automated Test Categories Generated for this Capability</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedItem.test_categories?.map((cat, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 flex items-center space-x-2.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-semibold">{cat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sample Attack & Failure Threats */}
              <div className="space-y-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-rose-700 uppercase tracking-wider">
                  <Flame className="w-4 h-4 text-rose-600" />
                  <span>Sample Failure Modes & Threat Vectors</span>
                </div>
                <div className="space-y-2">
                  {selectedItem.sample_threats?.map((threat, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start space-x-2">
                      <span className="text-rose-600 font-bold">•</span>
                      <span>{threat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Guardrails */}
              <div className="space-y-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Recommended Architectural Guardrails</span>
                </div>
                <div className="space-y-2">
                  {selectedItem.recommended_guardrails?.map((guard, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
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
