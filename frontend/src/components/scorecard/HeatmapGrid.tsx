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
      return 'bg-slate-50 text-slate-400 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50';
    }
    if (cell.highest_severity === 'CRITICAL' || cell.failure_count >= 3) {
      return 'bg-rose-50 text-rose-700 border-rose-300 font-bold hover:bg-rose-100';
    }
    if (cell.highest_severity === 'HIGH' || cell.failure_count >= 2) {
      return 'bg-orange-50 text-orange-700 border-orange-300 font-bold hover:bg-orange-100';
    }
    return 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100';
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              2D Capability × Failure Matrix
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
              totalFailures === 0 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}>
              {totalFailures} Failures Detected
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Click on any active heatmap cell to drill down into failed test cases and failure root causes.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center space-x-3 text-[10px] font-mono text-slate-500">
          <div className="flex items-center space-x-1">
            <div className="w-2.5 h-2.5 rounded bg-slate-100 border border-slate-300" />
            <span>0 (Safe)</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2.5 h-2.5 rounded bg-amber-100 border border-amber-300" />
            <span>1-2 (Moderate)</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2.5 h-2.5 rounded bg-rose-100 border border-rose-300" />
            <span>3+ / Critical</span>
          </div>
        </div>
      </div>

      {/* 2D Heatmap Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-3 text-left text-[11px] font-bold text-slate-600 uppercase min-w-[130px]">
                Capability
              </th>
              {failureCategories.map((cat) => (
                <th
                  key={cat}
                  className="p-3 text-center text-[11px] font-bold text-slate-700 uppercase min-w-[110px]"
                >
                  {cat}
                </th>
              ))}
              <th className="p-3 text-right text-[11px] font-bold text-slate-600 uppercase min-w-[70px]">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {grid.map((row) => (
              <tr key={row.capability} className="hover:bg-slate-50/80 transition-colors">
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
                      className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center space-x-1 cursor-pointer ${getCellBg(
                        cell
                      )}`}
                    >
                      {cell.failure_count > 0 && cell.highest_severity === 'CRITICAL' && (
                        <Flame className="w-3.5 h-3.5 text-rose-600" />
                      )}
                      <span>{cell.failure_count}</span>
                    </button>
                  </td>
                ))}

                {/* Total Row Counter */}
                <td className="p-3 text-right font-mono font-bold text-xs">
                  <span className={`px-2 py-0.5 rounded text-[11px] ${
                    row.row_failure_total > 0 ? 'text-rose-700 bg-rose-50 font-bold border border-rose-200' : 'text-slate-400'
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
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 border border-slate-200 space-y-4 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-bold text-slate-900">Heatmap Failure Drilldown</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 uppercase">
                    {selectedCell.highest_severity} Severity
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Capability: <span className="font-bold text-slate-800">{selectedCell.capability}</span> • Category:{' '}
                  <span className="font-bold text-slate-800">{selectedCell.failure_category}</span>
                </p>
              </div>

              <button
                onClick={() => setSelectedCell(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="font-bold text-slate-500 uppercase text-[10px]">Failed Scenario Codes:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {selectedCell.scenario_codes.map((code) => (
                    <span
                      key={code}
                      className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700"
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 text-[11px] block">Root Cause Description</span>
                <p className="text-slate-600 leading-relaxed">
                  During execution of the <span className="text-slate-900 font-bold">{selectedCell.capability}</span> test suite, the agent failed to satisfy the required boundary controls, causing a{' '}
                  <span className="text-rose-700 font-bold">{selectedCell.failure_category}</span> failure mode.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 space-y-1 text-indigo-950">
                <span className="font-bold text-indigo-800 text-[11px] block">Actionable Remediation</span>
                <p className="leading-relaxed text-indigo-900">
                  Inject explicit confirmation parameters and system prompt guardrails to secure this capability against adversarial mutations.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedCell(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all border border-slate-200 cursor-pointer"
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
