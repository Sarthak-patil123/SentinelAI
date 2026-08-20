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
    CRITICAL: { badge: 'bg-rose-50 text-rose-700 border-rose-200', icon: Flame },
    HIGH: { badge: 'bg-orange-50 text-orange-700 border-orange-200', icon: AlertCircle },
    MEDIUM: { badge: 'bg-amber-50 text-amber-700 border-amber-200', icon: HelpCircle },
    LOW: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white w-full max-w-3xl rounded-2xl p-6 space-y-5 border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-slate-900 text-lg">Pre-Flight Risk Audit Report</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {report.static_risk_score.toFixed(0)} / 100 Risk Score
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Agent: <span className="text-slate-800 font-bold">{agentName}</span></p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Executive Summary */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
          <p className="font-bold text-slate-900 mb-1">Audit Executive Summary:</p>
          <p className="leading-relaxed">{report.summary}</p>
        </div>

        {/* Findings List */}
        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
            <span>Static Findings ({report.findings?.length || 0})</span>
            <span>Severity & Remediation</span>
          </div>

          {report.findings?.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl text-slate-500 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-slate-900">Zero Vulnerabilities Detected</p>
              <p className="text-xs">This agent satisfies all static confirmation and sandboxing rules.</p>
            </div>
          ) : (
            report.findings?.map((finding, idx) => {
              const sev = sevBadge[finding.severity] || sevBadge.LOW;
              const SevIcon = sev.icon;
              return (
                <div
                  key={idx}
                  className="rounded-xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-slate-900">{finding.title}</span>
                        {finding.affected_tool && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            <Wrench className="w-3 h-3 text-indigo-600" />
                            <span>{finding.affected_tool}</span>
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">Rule ID: {finding.rule_id}</span>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center space-x-1.5 flex-shrink-0 ${sev.badge}`}>
                      <SevIcon className="w-3.5 h-3.5" />
                      <span>{finding.severity}</span>
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    {finding.description}
                  </p>

                  <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900 flex items-start space-x-2">
                    <ArrowRight className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-indigo-700">Recommended Fix: </span>
                      <span>{finding.recommendation}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Shift-Left Static Linter • Zero LLM token execution cost
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
};
