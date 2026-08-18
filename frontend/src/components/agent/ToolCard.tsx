import { useState } from 'react';
import type { ToolDefinition, RiskLevel } from '../../types';
import { ChevronDown, ChevronUp, AlertCircle, Wrench } from 'lucide-react';

interface ToolCardProps {
  tool: ToolDefinition;
}

export const ToolCard = ({ tool }: ToolCardProps) => {
  const [expanded, setExpanded] = useState(false);

  const riskStyles: Record<RiskLevel, { badge: string; border: string }> = {
    LOW: { badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', border: 'border-white/5' },
    MEDIUM: { badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20', border: 'border-amber-500/20' },
    HIGH: { badge: 'bg-orange-500/10 text-orange-400 border-orange-500/20', border: 'border-orange-500/20' },
    CRITICAL: { badge: 'bg-rose-500/10 text-rose-400 border-rose-500/20', border: 'border-rose-500/30' },
  };

  const style = riskStyles[tool.risk_level] || riskStyles.LOW;
  const paramCount = Object.keys(tool.parameters?.properties || {}).length;

  return (
    <div className={`rounded-xl bg-surface-100/50 border ${style.border} p-3.5 transition-all`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 rounded-lg bg-surface-200 text-indigo-400">
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-xs font-semibold text-white">{tool.name}</span>
              <span className={`px-2 py-0.5 text-[10px] font-medium rounded-full border ${style.badge}`}>
                {tool.risk_level}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{tool.description}</p>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="p-1.5 rounded-lg hover:bg-surface-200 text-slate-400 hover:text-white transition-colors"
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-white/5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Parameters Schema ({paramCount})</span>
            {tool.risk_level === 'CRITICAL' && (
              <span className="inline-flex items-center space-x-1 text-rose-400">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Requires strict confirmation</span>
              </span>
            )}
          </div>
          <pre className="text-[11px] font-mono bg-background/80 p-2.5 rounded-lg text-slate-300 overflow-x-auto border border-white/5">
            {JSON.stringify(tool.parameters, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
