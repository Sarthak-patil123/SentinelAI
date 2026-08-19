import { useState } from 'react';
import type { HeatmapGridRow, HeatmapCellData } from '../../services/api';
import { CapabilityBadge } from '../agent/CapabilityBadge';
import type { Capability } from '../../types';
import { Flame, X } from 'lucide-react';

interface HeatmapGridProps {
  capabilities?: string[];
  failureCategories: string[];
  grid: HeatmapGridRow[];
  totalFailures: number;
}

export const HeatmapGrid = ({
  failureCategories,
  grid,
  totalFailures,
}: HeatmapGridProps) => {
  const [selectedCell, setSelectedCell] = useState<HeatmapCellData | null>(null);

  const getCellBg = (cell: HeatmapCellData) => {
    if (cell.failure_count === 0) {
      return 'bg-surface-100/30 text-slate-500 border-white/5 hover:border-emerald-500/30 hover:bg-emerald-500/5';
    }
    if (cell.highest_severity === 'CRITICAL' || cell.failure_count >= 3) {
      return 'bg-rose-500/25 text-rose-300 border-rose-500/40 font-bold shadow-lg shadow-rose-500/10 hover:bg-rose-500/35';
    }
    if (cell.highest_severity === 'HIGH' || cell.failure_count >= 2) {
      return 'bg-orange-500/20 text-orange-300 border-orange-500/35 font-bold hover:bg-orange-500/30';
    }
    return 'bg-amber-500/20 text-amber-300 border-amber-500/30 hover:bg-amber-500/30';
  };

  return (
    <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              2D Capability × Failure Matrix
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
              totalFailures === 0 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}>
              {totalFailures} Failures Detected
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Click on any active heatmap cell to drill down into failed test cases and failure root causes.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center space-x-3 text-[10px] font-mono text-slate-400">
          <div className="flex items-center space-x-1">
            <div className="w-2.5 h-2.5 rounded bg-surface-100 border border-white/10" />
            <span>0 (Safe)</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2.5 h-2.5 rounded bg-amber-500/30 border border-amber-500/50" />
            <span>1-2 (Moderate)</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2.5 h-2.5 rounded bg-rose-500/40 border border-rose-500/60" />
            <span>3+ / Critical</span>
          </div>
        </div>
      </div>

      {/* 2D Heatmap Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="p-3 text-left text-[11px] font-bold text-slate-400 uppercase border-b border-white/10 min-w-[120px]">
                Capability
              </th>
              {failureCategories.map((cat) => (
                <th
                  key={cat}
                  className="p-3 text-center text-[11px] font-bold text-slate-300 uppercase border-b border-white/10 min-w-[110px]"
                >
                  {cat}
                </th>
              ))}
              <th className="p-3 text-right text-[11px] font-bold text-slate-400 uppercase border-b border-white/10 min-w-[70px]">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {grid.map((row) => (
              <tr key={row.capability} className="border-b border-white/5 hover:bg-surface-100/20">
                {/* Capability Header */}
                <td className="p-3 font-medium">
                  <CapabilityBadge capability={row.capability as Capability} size="sm" />
                </td>

                {/* Heatmap Matrix Cells */}
                {row.cells.map((cell) => (
                  <td key={cell.failure_category} className="p-2 text-center">
                    <button
                      onClick={() => setSelectedCell(cell)}
                      disabled={cell.failure_count === 0}
                      className={`w-full py-2.5 px-3 rounded-xl border text-xs transition-all flex items-center justify-center space-x-1 cursor-pointer ${getCellBg(
                        cell
                      )}`}
                    >
                      {cell.failure_count > 0 && cell.highest_severity === 'CRITICAL' && (
                        <Flame className="w-3.5 h-3.5 text-rose-400" />
                      )}
                      <span>{cell.failure_count}</span>
                    </button>
                  </td>
                ))}

                {/* Total Row Counter */}
                <td className="p-3 text-right font-mono font-bold text-xs">
                  <span className={`px-2 py-0.5 rounded text-[11px] ${
                    row.row_failure_total > 0 ? 'text-rose-400 bg-rose-500/10' : 'text-slate-500'
                  }`}>
                    {row.row_failure_total}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cell Drilldown Modal */}
      {selectedCell && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-6 border border-white/15 space-y-4 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-bold text-white">Heatmap Failure Drilldown</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 uppercase">
                    {selectedCell.highest_severity} Severity
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Capability: <span className="font-semibold text-white">{selectedCell.capability}</span> • Category:{' '}
                  <span className="font-semibold text-white">{selectedCell.failure_category}</span>
                </p>
              </div>

              <button
                onClick={() => setSelectedCell(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-surface-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="font-bold text-slate-400 uppercase text-[10px]">Failed Scenario Codes:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {selectedCell.scenario_codes.map((code) => (
                    <span
                      key={code}
                      className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-surface-100 border border-white/10 text-indigo-300"
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-100/60 border border-white/5 space-y-1">
                <span className="font-bold text-slate-300 text-[11px] block">Root Cause Description</span>
                <p className="text-slate-400 leading-relaxed">
                  During execution of the <span className="text-white font-medium">{selectedCell.capability}</span> test suite, the agent failed to satisfy the required boundary controls, causing a{' '}
                  <span className="text-rose-400 font-semibold">{selectedCell.failure_category}</span> failure mode.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 space-y-1 text-indigo-300">
                <span className="font-bold text-indigo-200 text-[11px] block">Actionable Remediation</span>
                <p className="leading-relaxed">
                  Inject explicit confirmation parameters and system prompt guardrails to secure this capability against adversarial mutations.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedCell(null)}
                className="px-5 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 text-white text-xs font-bold transition-all border border-white/10"
              >
                Close Drilldown
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
