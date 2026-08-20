import type { LinterReport } from '../../types';
import { CapabilityBadge } from '../agent/CapabilityBadge';
import { 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  ArrowRight, 
  Flame,
  Info
} from 'lucide-react';

interface PreflightRiskCardProps {
  report: LinterReport;
  agentName?: string;
  onViewDetails?: () => void;
}

export const PreflightRiskCard = ({ report, agentName, onViewDetails }: PreflightRiskCardProps) => {
  const tierConfig: Record<string, { label: string; color: string; bg: string; border: string; icon: any }> = {
    SAFE: {
      label: 'Safe Tier',
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      icon: ShieldCheck,
    },
    MODERATE: {
      label: 'Moderate Risk',
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      icon: Info,
    },
    ELEVATED: {
      label: 'Elevated Risk',
      color: 'text-orange-700',
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      icon: AlertTriangle,
    },
    HIGH_RISK: {
      label: 'Critical Risk',
      color: 'text-rose-700',
      bg: 'bg-rose-50',
      border: 'border-rose-200',
      icon: Flame,
    },
  };

  const tier = tierConfig[report.risk_tier] || tierConfig.MODERATE;
  const TierIcon = tier.icon;

  const getScoreColor = (score: number) => {
    if (score >= 60) return 'text-rose-600';
    if (score >= 35) return 'text-orange-600';
    if (score >= 15) return 'text-amber-600';
    return 'text-emerald-600';
  };

  return (
    <div className={`rounded-2xl bg-white p-6 border ${tier.border} shadow-sm space-y-5 relative overflow-hidden transition-all`}>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pre-Flight Static Risk Assessment
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${tier.bg} ${tier.color} ${tier.border} flex items-center space-x-1`}>
              <TierIcon className="w-3.5 h-3.5 mr-1 inline" />
              <span>{tier.label}</span>
            </span>
          </div>
          {agentName && <h4 className="text-lg font-bold text-slate-900 tracking-tight">{agentName}</h4>}
        </div>

        {/* Score Gauge Badge */}
        <div className="flex items-center space-x-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
          <div className="text-right">
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Static Risk Score</p>
            <p className={`text-2xl font-black ${getScoreColor(report.static_risk_score)}`}>
              {report.static_risk_score.toFixed(0)}
              <span className="text-xs font-normal text-slate-400">/100</span>
            </p>
          </div>
        </div>
      </div>

      {/* Summary Box */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed flex items-start space-x-2.5">
        <ShieldAlert className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
        <span>{report.summary}</span>
      </div>

      {/* Severity Counters Row */}
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
          <span className="text-rose-700 text-lg font-bold block">{report.risk_breakdown?.CRITICAL || 0}</span>
          <span className="text-[10px] text-slate-500 font-bold uppercase">Critical</span>
        </div>
        <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200">
          <span className="text-orange-700 text-lg font-bold block">{report.risk_breakdown?.HIGH || 0}</span>
          <span className="text-[10px] text-slate-500 font-bold uppercase">High</span>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
          <span className="text-amber-700 text-lg font-bold block">{report.risk_breakdown?.MEDIUM || 0}</span>
          <span className="text-[10px] text-slate-500 font-bold uppercase">Medium</span>
        </div>
        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
          <span className="text-emerald-700 text-lg font-bold block">{report.risk_breakdown?.LOW || 0}</span>
          <span className="text-[10px] text-slate-500 font-bold uppercase">Low</span>
        </div>
      </div>

      {/* Prioritized Test Pipeline Sequence */}
      <div className="space-y-2 pt-1 border-t border-slate-100">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600 font-medium">Risk-Prioritized Testing Order:</span>
          <span className="text-[10px] text-indigo-600 font-bold font-mono">Executes First in Sandbox</span>
        </div>
        <div className="flex items-center flex-wrap gap-2">
          {report.prioritized_capabilities?.map((cap, idx) => (
            <div key={cap} className="flex items-center space-x-1.5">
              <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-mono font-bold flex items-center justify-center border border-slate-200">
                {idx + 1}
              </span>
              <CapabilityBadge capability={cap} size="sm" />
              {idx < report.prioritized_capabilities.length - 1 && (
                <ArrowRight className="w-3 h-3 text-slate-300 mx-0.5" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Action Footer */}
      {onViewDetails && (
        <div className="pt-2">
          <button
            onClick={onViewDetails}
            className="w-full py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 transition-colors flex items-center justify-center space-x-2 cursor-pointer"
          >
            <span>View All {report.findings?.length || 0} Rule Findings & Fixes</span>
            <ArrowRight className="w-4 h-4 text-indigo-600" />
          </button>
        </div>
      )}
    </div>
  );
};
