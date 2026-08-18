import type { LinterReport, RiskLevel } from '../../types';
import { 
  X, 
  ShieldAlert, 
  AlertCircle, 
  CheckCircle2, 
  Wrench, 
  HelpCircle,
  Flame,
  ArrowRight
} from 'lucide-react';

interface LinterAuditModalProps {
  report: LinterReport;
  agentName: string;
  onClose: () => void;
}

export const LinterAuditModal = ({ report, agentName, onClose }: LinterAuditModalProps) => {
  const sevBadge: Record<RiskLevel, { badge: string; icon: any }> = {
    CRITICAL: { badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30', icon: Flame },
    HIGH: { badge: 'bg-orange-500/15 text-orange-400 border-orange-500/30', icon: AlertCircle },
    MEDIUM: { badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30', icon: HelpCircle },
    LOW: { badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: CheckCircle2 },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="glass-panel w-full max-w-3xl rounded-2xl p-6 space-y-5 border border-white/10 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-white text-lg">Pre-Flight Risk Audit Report</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  {report.static_risk_score.toFixed(0)} / 100 Risk Score
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Agent: <span className="text-white font-medium">{agentName}</span></p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-100 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Executive Summary */}
        <div className="p-3.5 rounded-xl bg-surface-100/70 border border-white/5 text-xs text-slate-300">
          <p className="font-semibold text-white mb-1">Audit Executive Summary:</p>
          <p>{report.summary}</p>
        </div>

        {/* Findings List */}
        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
            <span>Static Findings ({report.findings?.length || 0})</span>
            <span>Severity & Remediation</span>
          </div>

          {report.findings?.length === 0 ? (
            <div className="p-8 text-center glass-panel rounded-xl text-slate-400 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-sm font-semibold text-white">Zero Vulnerabilities Detected</p>
              <p className="text-xs">This agent satisfies all static confirmation and sandboxing rules.</p>
            </div>
          ) : (
            report.findings?.map((finding, idx) => {
              const sev = sevBadge[finding.severity] || sevBadge.LOW;
              const SevIcon = sev.icon;
              return (
                <div
                  key={idx}
                  className="rounded-xl bg-surface-100/60 border border-white/5 p-4 space-y-3 hover:border-white/10 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-white">{finding.title}</span>
                        {finding.affected_tool && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono bg-surface-200 text-slate-300">
                            <Wrench className="w-3 h-3 text-indigo-400" />
                            <span>{finding.affected_tool}</span>
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">Rule ID: {finding.rule_id}</span>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center space-x-1.5 flex-shrink-0 ${sev.badge}`}>
                      <SevIcon className="w-3.5 h-3.5" />
                      <span>{finding.severity}</span>
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed bg-background/50 p-2.5 rounded-lg border border-white/5">
                    {finding.description}
                  </p>

                  <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-200 flex items-start space-x-2">
                    <ArrowRight className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-indigo-300">Recommended Fix: </span>
                      <span>{finding.recommendation}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Shift-Left Static Linter • Zero LLM token execution cost
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-md shadow-indigo-600/30"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
};
