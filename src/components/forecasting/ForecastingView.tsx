import React, { useState } from 'react';
import {
  TrendingUp,
  Sparkles,
  ShieldCheck,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { Dataset } from '../../types/bi';
import { calculateForecast } from '../../utils/statEngine';
import { exportToCsv } from '../../utils/exportUtils';

interface ForecastingViewProps {
  dataset: Dataset;
}

export const ForecastingView: React.FC<ForecastingViewProps> = ({ dataset }) => {
  const [horizonPeriods, setHorizonPeriods] = useState<number>(6);
  const [scenarioMultiplier, setScenarioMultiplier] = useState<number>(1.0);
  const [modelType, setModelType] = useState<'holt-winters' | 'linear'>('holt-winters');

  const points = dataset.rows.map((r) => ({
    date: String(r.date || r.month || '2026-01'),
    value: Number(r.revenue || r.mrr) || 100000,
  }));

  const forecastResult = calculateForecast(points, horizonPeriods, scenarioMultiplier);

  const handleExportForecast = () => {
    const exportRows = forecastResult.points.map((pt) => ({
      Date: pt.date,
      Actual: pt.actual ?? 'N/A',
      Point_Forecast: pt.forecast,
      Lower_Bound_95: pt.lowerBound,
      Upper_Bound_95: pt.upperBound,
    }));
    exportToCsv(`${dataset.name}_ML_Forecast`, exportRows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">ML Predictive Analytics & Forecasting</h1>
          <p className="text-xs text-slate-400">
            Time-series revenue prediction using Holt-Winters Triple Exponential Smoothing with 95% confidence bounds
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleExportForecast}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-bold transition-all"
          >
            <Download className="w-4 h-4 text-blue-400" />
            <span>Export Forecast CSV</span>
          </button>

          <span className="text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold px-3 py-1.5 rounded-xl flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Confidence Score: {forecastResult.confidenceScore}%</span>
          </span>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5 border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">Forecast Horizon</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: '90 Days', periods: 3 },
              { label: '6 Months', periods: 6 },
              { label: '1 Year', periods: 12 },
            ].map((item) => (
              <button
                key={item.periods}
                onClick={() => setHorizonPeriods(item.periods)}
                className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                  horizonPeriods === item.periods
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
            <span>Scenario Multiplier</span>
            <span className="text-blue-400 font-mono">
              {scenarioMultiplier === 1.15
                ? 'Bull Case (+15%)'
                : scenarioMultiplier === 0.9
                ? 'Bear Case (-10%)'
                : 'Baseline Trend'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Bear (-10%)', val: 0.9 },
              { label: 'Baseline', val: 1.0 },
              { label: 'Bull (+15%)', val: 1.15 },
            ].map((sc) => (
              <button
                key={sc.val}
                onClick={() => setScenarioMultiplier(sc.val)}
                className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                  scenarioMultiplier === sc.val
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">ML Model Engine</label>
          <select
            value={modelType}
            onChange={(e) => setModelType(e.target.value as any)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-medium"
          >
            <option value="holt-winters">Holt-Winters Triple Exponential Smoothing</option>
            <option value="linear">Ordinary Least Squares (OLS) Linear Trend</option>
          </select>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              <span>Projected Revenue & 95% Confidence Interval</span>
            </h3>
            <p className="text-xs text-slate-400">Shaded area represents upper and lower confidence bounds</p>
          </div>

          <div className="flex items-center space-x-3 text-xs text-slate-300">
            <span className="flex items-center space-x-1">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span>
              <span>Point Forecast</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-3 h-3 rounded bg-blue-500/20 border border-blue-500/40"></span>
              <span>95% Bounds</span>
            </span>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={forecastResult.points}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  color: '#fff',
                }}
                formatter={(val: any, name: any) => [`$${Number(val).toLocaleString()}`, name]}
              />
              <Area type="monotone" dataKey="upperBound" stroke="transparent" fill="#3b82f6" fillOpacity={0.15} name="Upper Bound (95%)" />
              <Area type="monotone" dataKey="lowerBound" stroke="transparent" fill="#3b82f6" fillOpacity={0.15} name="Lower Bound (95%)" />
              <Line type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} name="Historical Actual" />
              <Line type="monotone" dataKey="forecast" stroke="#3b82f6" strokeWidth={2.5} strokeDasharray="5 5" name="Predicted Forecast" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
          <span>{forecastResult.summary}</span>
        </div>
      </div>
    </div>
  );
};
