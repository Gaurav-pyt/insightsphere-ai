import React, { useMemo, useState, useEffect } from 'react';
import { SlidersHorizontal, Sparkles, RotateCcw, Save, Trash2, ArrowUpRight, ArrowDownRight, Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import type { Dataset } from '../../types/bi';
import { getNumericColumns, getLabelColumn, fitDriverModel, runScenario } from '../../utils/analyticsEngine';
import { exportToCsv } from '../../utils/exportUtils';

interface WhatIfViewProps {
  dataset: Dataset;
}

interface SavedScenario {
  id: string;
  name: string;
  target: string;
  changes: Record<string, number>;
  predicted: number;
  deltaPct: number;
}

const PREFERRED_TARGETS = ['revenue', 'mrr', 'profit', 'sales'];
const MAX_DRIVERS = 5;

const fmtNum = (v: number) =>
  Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : (+v.toFixed(2)).toLocaleString();

export const WhatIfView: React.FC<WhatIfViewProps> = ({ dataset }) => {
  const numeric = useMemo(() => getNumericColumns(dataset), [dataset]);
  const labelCol = getLabelColumn(dataset);

  const defaultTarget =
    numeric.find((c) => PREFERRED_TARGETS.includes(c.toLowerCase())) ?? numeric[0] ?? '';

  const [target, setTarget] = useState(defaultTarget);
  const [drivers, setDrivers] = useState<string[]>([]);
  const [changes, setChanges] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<SavedScenario[]>([]);

  // Reset when the dataset changes
  useEffect(() => {
    setTarget(defaultTarget);
    setSaved([]);
  }, [dataset.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Default drivers: every other numeric column (capped)
  useEffect(() => {
    setDrivers(numeric.filter((c) => c !== target).slice(0, MAX_DRIVERS - 1));
    setChanges({});
  }, [target, numeric]);

  const model = useMemo(() => fitDriverModel(dataset, target, drivers), [dataset, target, drivers]);
  const result = model ? runScenario(model, changes) : null;

  const lastLabel = labelCol ? dataset.rows[dataset.rows.length - 1]?.[labelCol] : undefined;

  const toggleDriver = (d: string) => {
    setDrivers((prev) => {
      if (prev.includes(d)) return prev.filter((x) => x !== d);
      if (prev.length >= MAX_DRIVERS) return prev;
      return [...prev, d];
    });
    setChanges((prev) => {
      const next = { ...prev };
      delete next[d];
      return next;
    });
  };

  const handleSave = () => {
    if (!result) return;
    setSaved((prev) => [
      ...prev,
      {
        id: `sc-${Date.now()}`,
        name: `Scenario ${prev.length + 1}`,
        target,
        changes: { ...changes },
        predicted: result.predictedTarget,
        deltaPct: result.deltaPct,
      },
    ]);
  };

  const handleExport = () => {
    exportToCsv(
      `${dataset.name}_WhatIf_Scenarios`,
      saved.map((s) => ({
        Scenario: s.name,
        Target: s.target,
        ...Object.fromEntries(Object.entries(s.changes).map(([k, v]) => [`${k}_change_pct`, v])),
        Projected: Math.round(s.predicted),
        Change_pct: s.deltaPct.toFixed(2),
      }))
    );
  };

  if (numeric.length < 2) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-800 text-center text-slate-400 text-sm">
        <SlidersHorizontal className="w-8 h-8 mx-auto mb-3 text-slate-500" />
        This dataset needs at least two numeric columns to run what-if scenarios.
      </div>
    );
  }

  const contribData = result
    ? result.contributions.map((c) => ({ driver: c.driver, change: Math.round(c.change) }))
    : [];

  const up = (result?.delta ?? 0) >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">What-If Scenario Simulator</h1>
          <p className="text-xs text-slate-400">
            Adjust business drivers and see the projected impact on your target metric, using a regression model fitted to “{dataset.name}”.
          </p>
        </div>
        {model && (
          <span className="text-xs bg-blue-500/10 border border-blue-500/30 text-blue-300 font-bold px-3 py-1.5 rounded-xl">
            Model fit R² = {model.rSquared.toFixed(2)} · {model.n} rows
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Target metric</label>
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-medium"
            >
              {numeric.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300">Drivers (max {MAX_DRIVERS})</label>
            </div>
            <div className="flex flex-wrap gap-2">
              {numeric
                .filter((c) => c !== target)
                .map((c) => {
                  const on = drivers.includes(c);
                  return (
                    <button
                      key={c}
                      onClick={() => toggleDriver(c)}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-all ${
                        on
                          ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                          : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-800">
            {drivers.length === 0 && <p className="text-xs text-slate-500">Select at least one driver.</p>}
            {drivers.length > 0 && !model && (
              <p className="text-xs text-amber-400">Not enough complete rows to fit this many drivers. Remove one.</p>
            )}
            {model &&
              drivers.map((d) => {
                const pct = changes[d] ?? 0;
                return (
                  <div key={d}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-200">{d}</span>
                      <span className={`font-mono font-bold ${pct > 0 ? 'text-emerald-400' : pct < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                        {pct > 0 ? '+' : ''}{pct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={pct}
                      onChange={(e) => setChanges((prev) => ({ ...prev, [d]: Number(e.target.value) }))}
                      className="w-full accent-blue-500"
                      aria-label={`${d} percent change`}
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
                      <span>Base {fmtNum(model.baseline[d])}</span>
                      <span>→ {fmtNum(model.baseline[d] * (1 + pct / 100))}</span>
                    </div>
                  </div>
                );
              })}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setChanges({})}
              className="flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              onClick={handleSave}
              disabled={!result}
              className="flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-bold"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save scenario</span>
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="xl:col-span-2 space-y-6">
          {model && result && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="glass-panel rounded-2xl p-4 border border-slate-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Baseline {target}{lastLabel ? ` (${lastLabel})` : ''}
                  </div>
                  <div className="text-2xl font-extrabold text-white mt-1">{fmtNum(model.baselineTarget)}</div>
                </div>
                <div className="glass-panel rounded-2xl p-4 border border-slate-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Projected {target}</div>
                  <div className="text-2xl font-extrabold text-white mt-1">{fmtNum(result.predictedTarget)}</div>
                </div>
                <div className={`glass-panel rounded-2xl p-4 border ${up ? 'border-emerald-500/30' : 'border-rose-500/30'}`}>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Impact</div>
                  <div className={`text-2xl font-extrabold mt-1 flex items-center ${up ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {up ? <ArrowUpRight className="w-5 h-5 mr-1" /> : <ArrowDownRight className="w-5 h-5 mr-1" />}
                    {up ? '+' : ''}{result.deltaPct.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-400">{up ? '+' : ''}{fmtNum(result.delta)}</div>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-3">
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <SlidersHorizontal className="w-5 h-5 text-blue-400" />
                  <span>Driver Contribution to Change in {target}</span>
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={contribData} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                      <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={(v) => fmtNum(v)} />
                      <YAxis type="category" dataKey="driver" stroke="#94a3b8" fontSize={11} width={100} />
                      <ReferenceLine x={0} stroke="#64748b" />
                      <Tooltip
                        cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                        formatter={(val: any) => [fmtNum(Number(val)), `Δ ${target}`]}
                      />
                      <Bar dataKey="change" radius={[4, 4, 4, 4]}>
                        {contribData.map((d) => (
                          <Cell key={d.driver} fill={d.change >= 0 ? '#10b981' : '#f43f5e'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 flex items-start space-x-2">
                  <Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>
                    {result.delta === 0
                      ? `Move a slider to simulate a change. Sensitivities: ${drivers
                          .map((d) => `+1 ${d} ≈ ${model.coefficients[d] >= 0 ? '+' : ''}${fmtNum(model.coefficients[d])} ${target}`)
                          .join('; ')}.`
                      : (() => {
                          const top = [...result.contributions].sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];
                          return `This scenario moves ${target} by ${up ? '+' : ''}${result.deltaPct.toFixed(1)}%. The biggest lever is ${top.driver} (${top.change >= 0 ? '+' : ''}${fmtNum(top.change)}).${
                            model.rSquared < 0.5 ? ' Model fit is weak, so treat this as directional only.' : ''
                          }`;
                        })()}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Saved scenarios */}
          <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Saved Scenarios</h3>
              {saved.length > 0 && (
                <button
                  onClick={handleExport}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
            {saved.length === 0 ? (
              <p className="text-xs text-slate-500">Save a scenario to compare it side by side with others.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-slate-500 text-left border-b border-slate-800">
                      <th className="py-2 pr-3 font-semibold">Scenario</th>
                      <th className="py-2 pr-3 font-semibold">Driver changes</th>
                      <th className="py-2 pr-3 font-semibold text-right">Projected</th>
                      <th className="py-2 pr-3 font-semibold text-right">Impact</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {saved.map((s) => (
                      <tr key={s.id} className="border-b border-slate-800/60 text-slate-300">
                        <td className="py-2 pr-3 font-semibold text-slate-100">{s.name}<div className="text-[10px] text-slate-500 font-normal">{s.target}</div></td>
                        <td className="py-2 pr-3">
                          {Object.entries(s.changes).filter(([, v]) => v !== 0).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}%`).join(', ') || 'No change'}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono">{fmtNum(s.predicted)}</td>
                        <td className={`py-2 pr-3 text-right font-mono font-bold ${s.deltaPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {s.deltaPct >= 0 ? '+' : ''}{s.deltaPct.toFixed(1)}%
                        </td>
                        <td className="py-2 text-right">
                          <button
                            onClick={() => setSaved((prev) => prev.filter((x) => x.id !== s.id))}
                            className="text-slate-500 hover:text-rose-400"
                            aria-label={`Delete ${s.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
