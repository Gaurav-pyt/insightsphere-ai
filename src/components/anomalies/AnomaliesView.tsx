import React, { useState } from 'react';
import {
  AlertTriangle,
  Sliders,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import type { Dataset } from '../../types/bi';
import { detectAnomalies } from '../../utils/statEngine';

interface AnomaliesViewProps {
  dataset: Dataset;
}

export const AnomaliesView: React.FC<AnomaliesViewProps> = ({ dataset }) => {
  const [sensitivity, setSensitivity] = useState<number>(2.0);

  const points = dataset.rows.map((r) => ({
    date: String(r.date || r.month || '2026-01'),
    value: Number(r.revenue || r.mrr || r.churnRate) || 100000,
    metricName: dataset.id === 'ds-saas' ? 'MRR / Churn' : 'Revenue',
  }));

  const detectedAnomalies = detectAnomalies(points, sensitivity);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Automated Anomaly Radar</h1>
          <p className="text-xs text-slate-400">
            Real-time statistical Z-score outlier scanner across enterprise operational metrics
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 font-bold px-3 py-1.5 rounded-xl flex items-center space-x-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>{detectedAnomalies.length} Anomalies Flagged</span>
          </span>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Detection Sensitivity Threshold</h3>
            <p className="text-xs text-slate-400">
              Current Z-Score sigma: <strong className="text-amber-400 font-mono">{sensitivity}σ</strong> (Standard Deviations)
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-4 w-full sm:w-auto">
          <span className="text-xs text-slate-400 font-medium">Strict (3.0σ)</span>
          <input
            type="range"
            min="1.5"
            max="3.0"
            step="0.1"
            value={sensitivity}
            onChange={(e) => setSensitivity(parseFloat(e.target.value))}
            className="w-48 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
          <span className="text-xs text-slate-400 font-medium">Sensitive (1.5σ)</span>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-base font-bold text-white flex items-center space-x-2">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
          <span>Detected Outliers & Root Cause Hypotheses</span>
        </h3>

        {detectedAnomalies.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center border border-slate-800 space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <h4 className="text-sm font-bold text-white">No Anomalies Detected</h4>
            <p className="text-xs text-slate-400">All data points fall within standard operational standard deviation bounds.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {detectedAnomalies.map((anom) => (
              <div
                key={anom.id}
                className="glass-panel glass-panel-hover rounded-2xl p-5 border border-slate-800 space-y-4 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                        anom.severity === 'high'
                          ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                          : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      }`}
                    >
                      {anom.severity} Severity
                    </span>
                    <span className="text-xs font-semibold text-slate-400">{anom.date}</span>
                  </div>

                  <span className="text-xs font-mono text-slate-400">{anom.metric}</span>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-900/80 rounded-xl p-3 border border-slate-800/80 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Actual Value</span>
                    <span className="text-sm font-bold text-white">${anom.actualValue.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Expected Mean</span>
                    <span className="text-sm font-bold text-slate-300">${anom.expectedValue.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Deviation</span>
                    <span
                      className={`text-sm font-bold flex items-center justify-center space-x-0.5 ${
                        anom.deviationPercentage > 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {anom.deviationPercentage > 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                      <span>{anom.deviationPercentage}%</span>
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 space-y-1">
                    <span className="font-bold text-amber-300 flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Root Cause Hypothesis</span>
                    </span>
                    <p className="text-slate-300 leading-relaxed">{anom.possibleCause}</p>
                  </div>

                  <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 space-y-1">
                    <span className="font-bold text-blue-300 flex items-center space-x-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
                      <span>Recommended Action</span>
                    </span>
                    <p className="text-slate-300 leading-relaxed">{anom.recommendedAction}</p>
                  </div>
                </div>

                <div className="absolute top-0 left-0 bottom-0 w-1 bg-rose-500"></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
