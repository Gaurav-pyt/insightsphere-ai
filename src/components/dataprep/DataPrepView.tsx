import React, { useState } from 'react';
import {
  Wand2,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Download,
} from 'lucide-react';
import type { Dataset, UserRole } from '../../types/bi';
import { cleanDataset } from '../../utils/statEngine';
import { exportToCsv } from '../../utils/exportUtils';

interface DataPrepViewProps {
  dataset: Dataset;
  onUpdateDataset: (cleaned: Dataset) => void;
  userRole: UserRole;
}

export const DataPrepView: React.FC<DataPrepViewProps> = ({
  dataset,
  onUpdateDataset,
  userRole,
}) => {
  const [fillMethod, setFillMethod] = useState<'mean' | 'zero' | 'ffill'>('mean');
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [trimStrings, setTrimStrings] = useState(true);
  const [cleaningResult, setCleaningResult] = useState<{
    cleanedDataset: Dataset;
    rowsRemoved: number;
    cellsFixed: number;
  } | null>(null);

  const totalCells = dataset.rows.length * dataset.columns.length;
  const missingCells = dataset.columns.reduce((acc, c) => acc + c.missingCount, 0);

  const handleRunCleaning = () => {
    const res = cleanDataset(dataset, {
      fillMissingMethod: fillMethod,
      removeDuplicates,
      trimStrings,
    });
    setCleaningResult(res);
    onUpdateDataset(res.cleanedDataset);
  };

  const handleDownloadCleanedCsv = () => {
    exportToCsv(`${dataset.name}_Cleaned`, dataset.rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Interactive Data Cleaning & Prep</h1>
          <p className="text-xs text-slate-400">
            Audit data quality, resolve missing values, remove duplicates, and standardize schemas
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleDownloadCleanedCsv}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-bold transition-all"
          >
            <Download className="w-4 h-4 text-blue-400" />
            <span>Export Cleaned CSV</span>
          </button>

          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Health Rating:</span>
            <span className="font-extrabold text-emerald-400">{dataset.healthScore}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <span>Dataset Quality Audit</span>
          </h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Total Matrix Cells:</span>
              <span className="font-bold text-white">{totalCells.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Missing / Null Cells:</span>
              <span className={`font-bold ${missingCells > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {missingCells} ({Math.round((missingCells / (totalCells || 1)) * 100)}%)
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Total Records (Rows):</span>
              <span className="font-bold text-white">{dataset.rows.length.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Column Features:</span>
              <span className="font-bold text-white">{dataset.columns.length}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800">
            <div className="w-full bg-slate-900 rounded-full h-3 overflow-hidden p-0.5 border border-slate-800">
              <div
                className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${dataset.healthScore}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800 space-y-5">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Wand2 className="w-5 h-5 text-blue-400" />
            <span>Automated Cleaning Rules</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Missing Values Imputation Strategy
              </label>
              <select
                value={fillMethod}
                onChange={(e) => setFillMethod(e.target.value as any)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value="mean">Replace missing numbers with Column Mean</option>
                <option value="zero">Fill with Zero (0) / Default N/A</option>
                <option value="ffill">Forward Fill from Previous Row</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300 mb-2">Options</label>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="remove-dup"
                  checked={removeDuplicates}
                  onChange={(e) => setRemoveDuplicates(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="remove-dup" className="text-xs text-slate-300 cursor-pointer">
                  Remove Duplicate Rows
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="trim-str"
                  checked={trimStrings}
                  onChange={(e) => setTrimStrings(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="trim-str" className="text-xs text-slate-300 cursor-pointer">
                  Trim Whitespace & Standardize Strings
                </label>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Changes will update active models in real-time.
            </p>

            {userRole !== 'viewer' && (
              <button
                onClick={handleRunCleaning}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all transform active:scale-95"
              >
                <Wand2 className="w-4 h-4" />
                <span>Execute Cleaning Suite</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {cleaningResult && (
        <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-emerald-300">Cleaning Successfully Applied!</h4>
              <p className="text-xs text-slate-300">
                Fixed {cleaningResult.cellsFixed} missing cells and purged {cleaningResult.rowsRemoved} duplicate rows.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-xl">
            Health Score: {cleaningResult.cleanedDataset.healthScore}%
          </span>
        </div>
      )}

      <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-white">Live Data Table Inspection</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                {dataset.columns.map((c) => (
                  <th key={c.name} className="p-3">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs font-mono text-slate-300">
              {dataset.rows.slice(0, 10).map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-900/40">
                  {dataset.columns.map((c) => (
                    <td key={c.name} className="p-3">
                      {String(row[c.name] ?? 'N/A')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
