import { useState } from 'react';
import type { ToolDefinition, RiskLevel } from '../../types';
import { ChevronDown, ChevronUp, AlertCircle, Wrench } from 'lucide-react';

interface ToolCardProps {
  tool: ToolDefinition;
}

export const ToolCard = ({ tool }: ToolCardProps) => {
  const [expanded, setExpanded] = useState(false);

  const riskStyles: Record<RiskLevel, { badge: string; border: string }> = {
    LOW: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', border: 'border-slate-200' },
    MEDIUM: { badge: 'bg-amber-50 text-amber-700 border-amber-200', border: 'border-amber-200' },
    HIGH: { badge: 'bg-orange-50 text-orange-700 border-orange-200', border: 'border-orange-200' },
    CRITICAL: { badge: 'bg-rose-50 text-rose-700 border-rose-200', border: 'border-rose-200' },
  };

  const style = riskStyles[tool.risk_level] || riskStyles.LOW;
  const paramCount = Object.keys(tool.parameters?.properties || {}).length;

  return (
    <div className={`rounded-xl bg-white border ${style.border} p-3.5 shadow-xs transition-all`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-xs font-bold text-slate-900">{tool.name}</span>
              <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${style.badge}`}>
                {tool.risk_level}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{tool.description}</p>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Parameters Schema ({paramCount})</span>
            {tool.risk_level === 'CRITICAL' && (
              <span className="inline-flex items-center space-x-1 text-rose-600 font-semibold">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Requires strict confirmation</span>
              </span>
            )}
          </div>
          <pre className="text-[11px] font-mono bg-slate-900 p-2.5 rounded-lg text-slate-200 overflow-x-auto border border-slate-800">
            {JSON.stringify(tool.parameters, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
