import React, { useMemo, useState, useEffect } from 'react';
import { GitCompareArrows, Sparkles, Download, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Scatter,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { Dataset } from '../../types/bi';
import {
  getNumericColumns,
  correlationMatrix,
  rankedPairs,
  pairStats,
  describePair,
} from '../../utils/analyticsEngine';
import { exportToCsv } from '../../utils/exportUtils';

interface CorrelationViewProps {
  dataset: Dataset;
}

/** Blue for positive, rose for negative; opacity scales with |r|. */
function cellColor(r: number): string {
  const a = Math.min(1, Math.abs(r));
  return r >= 0 ? `rgba(59,130,246,${0.08 + a * 0.75})` : `rgba(244,63,94,${0.08 + a * 0.75})`;
}

const fmt = (v: number) =>
  Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(Math.abs(v) >= 10000 ? 0 : 1)}k` : `${+v.toFixed(2)}`;

export const CorrelationView: React.FC<CorrelationViewProps> = ({ dataset }) => {
  const cols = useMemo(() => getNumericColumns(dataset), [dataset]);
  const matrix = useMemo(() => correlationMatrix(dataset, cols), [dataset, cols]);
  const pairs = useMemo(() => rankedPairs(dataset, cols), [dataset, cols]);

  const [selected, setSelected] = useState<[string, string] | null>(null);

  // Reset selection to the strongest pair whenever the dataset changes
  useEffect(() => {
    setSelected(pairs[0] ? [pairs[0].a, pairs[0].b] : null);
  }, [pairs]);

  const sel = useMemo(
    () => (selected ? pairStats(dataset, selected[0], selected[1]) : null),
    [dataset, selected]
  );

  const scatterData = useMemo(() => {
    if (!sel) return [];
    return dataset.rows
      .filter((r) => Number.isFinite(r[sel.a]) && Number.isFinite(r[sel.b]))
      .map((r) => ({ x: r[sel.a] as number, y: r[sel.b] as number }))
      .sort((p, q) => p.x - q.x);
  }, [dataset, sel]);

  const trendData = useMemo(() => {
    if (!sel || scatterData.length < 2) return [];
    const x0 = scatterData[0].x;
    const x1 = scatterData[scatterData.length - 1].x;
    return [
      { x: x0, trend: sel.slope * x0 + sel.intercept },
      { x: x1, trend: sel.slope * x1 + sel.intercept },
    ];
  }, [sel, scatterData]);

  const handleExport = () => {
    exportToCsv(
      `${dataset.name}_Correlation_Matrix`,
      cols.map((a, i) => {
        const row: Record<string, any> = { metric: a };
        cols.forEach((b, j) => (row[b] = matrix[i][j].toFixed(3)));
        return row;
      })
    );
  };

  if (cols.length < 2) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-800 text-center text-slate-400 text-sm">
        <GitCompareArrows className="w-8 h-8 mx-auto mb-3 text-slate-500" />
        This dataset needs at least two numeric columns for correlation analysis.
      </div>
    );
  }

  const topPositive = pairs.filter((p) => p.r > 0).slice(0, 3);
  const topNegative = pairs.filter((p) => p.r < 0).slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Correlation Explorer</h1>
          <p className="text-xs text-slate-400">
            Pearson correlation across {cols.length} numeric metrics in “{dataset.name}”. Click any cell to inspect the pair.
          </p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-bold transition-all"
        >
          <Download className="w-4 h-4 text-blue-400" />
          <span>Export Matrix CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Heatmap */}
        <div className="xl:col-span-3 glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <GitCompareArrows className="w-5 h-5 text-blue-400" />
              <span>Correlation Heatmap</span>
            </h3>
            <div className="flex items-center space-x-2 text-[10px] text-slate-400">
              <span>−1</span>
              <div className="w-28 h-2.5 rounded-full" style={{ background: 'linear-gradient(90deg, rgba(244,63,94,.85), rgba(30,41,59,.6), rgba(59,130,246,.85))' }} />
              <span>+1</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="border-separate" style={{ borderSpacing: 4 }}>
              <thead>
                <tr>
                  <th />
                  {cols.map((c) => (
                    <th key={c} className="text-[10px] font-semibold text-slate-400 px-1 pb-1 align-bottom">
                      <div className="max-w-[72px] truncate" title={c}>{c}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cols.map((a, i) => (
                  <tr key={a}>
                    <th className="text-[10px] font-semibold text-slate-400 text-right pr-2 whitespace-nowrap">{a}</th>
                    {cols.map((b, j) => {
                      const r = matrix[i][j];
                      const isDiag = i === j;
                      const isSel =
                        !!selected &&
                        ((selected[0] === a && selected[1] === b) || (selected[0] === b && selected[1] === a));
                      return (
                        <td key={b} className="p-0">
                          <button
                            disabled={isDiag}
                            onClick={() => setSelected([a, b])}
                            title={`${a} × ${b}: r = ${r.toFixed(3)}`}
                            className={`w-[68px] h-11 rounded-lg text-[11px] font-mono font-bold transition-all ${
                              isDiag ? 'cursor-default text-slate-500' : 'hover:ring-2 hover:ring-white/40 text-white'
                            } ${isSel ? 'ring-2 ring-white' : ''}`}
                            style={{ backgroundColor: isDiag ? 'rgba(30,41,59,.5)' : cellColor(r) }}
                          >
                            {isDiag ? '—' : r.toFixed(2)}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Auto insights */}
        <div className="xl:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            <span>Auto-Generated Insights</span>
          </h3>

          {[
            { title: 'Strongest positive', list: topPositive, tone: 'text-blue-300 border-blue-500/30 bg-blue-500/10' },
            { title: 'Strongest negative', list: topNegative, tone: 'text-rose-300 border-rose-500/30 bg-rose-500/10' },
          ].map((group) => (
            <div key={group.title} className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{group.title}</div>
              {group.list.length === 0 && <p className="text-xs text-slate-500">None found.</p>}
              {group.list.map((p) => (
                <button
                  key={`${p.a}-${p.b}`}
                  onClick={() => setSelected([p.a, p.b])}
                  className="w-full text-left bg-slate-900/80 border border-slate-800 hover:border-slate-600 rounded-xl p-3 transition-all"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-100">{p.a} ↔ {p.b}</span>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${group.tone}`}>
                      r = {p.r.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{p.strength} · n = {p.n}</p>
                </button>
              ))}
            </div>
          ))}

          <div className="flex items-start space-x-2 text-[11px] text-slate-500 bg-slate-900/60 border border-slate-800 rounded-xl p-3">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Correlation shows co-movement, not cause. Metrics derived from each other (e.g. revenue & profit) will naturally correlate.</span>
          </div>
        </div>
      </div>

      {/* Pair drill-down */}
      {sel && (
        <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">{sel.a} vs {sel.b}</h3>
              <p className="text-xs text-slate-400">Scatter of every row with an OLS trend line</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                ['Pearson r', sel.r.toFixed(3)],
                ['R²', sel.rSquared.toFixed(3)],
                ['Slope', fmt(sel.slope)],
                ['Rows', String(sel.n)],
              ].map(([k, v]) => (
                <span key={k} className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-slate-300">
                  {k}: <span className="font-mono font-bold text-white">{v}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis
                  type="number"
                  dataKey="x"
                  domain={['auto', 'auto']}
                  stroke="#94a3b8"
                  fontSize={11}
                  tickFormatter={fmt}
                  label={{ value: sel.a, position: 'insideBottom', offset: -10, fill: '#94a3b8', fontSize: 11 }}
                />
                <YAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={fmt} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                  formatter={(val: any, name: any) => [Number(val).toLocaleString(), name === 'trend' ? 'Trend' : sel.b]}
                  labelFormatter={(l: any) => `${sel.a}: ${Number(l).toLocaleString()}`}
                />
                <Scatter data={scatterData} dataKey="y" fill={sel.r >= 0 ? '#3b82f6' : '#f43f5e'} name={sel.b} />
                <Line data={trendData} dataKey="trend" stroke="#e2e8f0" strokeDasharray="6 4" strokeWidth={2} dot={false} name="trend" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
            <span>{describePair(sel)}</span>
          </div>
        </div>
      )}
    </div>
  );
};
