import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceDot,
} from 'recharts';
import type { Dataset } from '../../types/bi';
import { getNumericColumns, getLabelColumn, rankedPairs } from '../../utils/analyticsEngine';
import { calculateForecast } from '../../utils/statEngine';

interface DataStoryViewProps {
  dataset: Dataset;
}

type Chart =
  | { kind: 'area'; data: { label: string; value: number; forecast?: number }[]; highlight?: string[] }
  | { kind: 'bar'; data: { label: string; value: number }[]; highlight?: string[] }
  | { kind: 'none' };

interface Slide {
  id: string;
  kicker: string;
  value: number;
  format: (v: number) => string;
  headline: string;
  detail: string;
  accent: string; // tailwind gradient classes
  chart: Chart;
}

const SLIDE_MS = 7000;
const PREFERRED = ['revenue', 'mrr', 'profit', 'sales'];

const compact = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(a >= 1e5 ? 0 : 1)}k`;
  return `${+v.toFixed(2)}`;
};
const pct = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length || 1));
};

/* -------------------------------------------------------------- */
/* Build the narrative from the data                               */
/* -------------------------------------------------------------- */
function buildStory(dataset: Dataset): Slide[] {
  const numeric = getNumericColumns(dataset);
  const labelCol = getLabelColumn(dataset);
  if (!numeric.length) return [];
  const target = numeric.find((c) => PREFERRED.includes(c.toLowerCase())) ?? numeric[0];

  const rows = dataset.rows.filter((r) => Number.isFinite(r[target]));
  const series = rows.map((r, i) => ({
    label: String(labelCol ? r[labelCol] : i + 1),
    value: r[target] as number,
  }));
  const vals = series.map((s) => s.value);
  const first = series[0];
  const last = series[series.length - 1];
  const slides: Slide[] = [];

  // 1. Intro
  slides.push({
    id: 'intro',
    kicker: 'The dataset',
    value: rows.length,
    format: (v) => Math.round(v).toLocaleString(),
    headline: `${rows.length} records, ${numeric.length} metrics`,
    detail: `“${dataset.name}” runs from ${first.label} to ${last.label}. This story follows ${target} — press play or use ← → to step through.`,
    accent: 'from-blue-400 to-cyan-300',
    chart: { kind: 'area', data: series },
  });

  // 2. Growth
  const growth = first.value ? ((last.value - first.value) / first.value) * 100 : 0;
  slides.push({
    id: 'growth',
    kicker: `${target} growth`,
    value: growth,
    format: pct,
    headline: growth >= 0 ? `${target} grew ${growth.toFixed(0)}% end to end` : `${target} fell ${Math.abs(growth).toFixed(0)}% end to end`,
    detail: `From ${compact(first.value)} in ${first.label} to ${compact(last.value)} in ${last.label}.`,
    accent: growth >= 0 ? 'from-emerald-400 to-teal-300' : 'from-rose-400 to-orange-300',
    chart: { kind: 'area', data: series, highlight: [first.label, last.label] },
  });

  // 3. Peak
  const peak = series.reduce((a, b) => (b.value > a.value ? b : a));
  const trough = series.reduce((a, b) => (b.value < a.value ? b : a));
  slides.push({
    id: 'peak',
    kicker: 'Best period',
    value: peak.value,
    format: compact,
    headline: `${peak.label} was the high-water mark`,
    detail: `${target} peaked at ${compact(peak.value)} — ${((peak.value / trough.value - 1) * 100).toFixed(0)}% above the low of ${compact(trough.value)} in ${trough.label}.`,
    accent: 'from-amber-300 to-yellow-200',
    chart: { kind: 'area', data: series, highlight: [peak.label, trough.label] },
  });

  // 4. Momentum (last 3 vs previous 3)
  if (vals.length >= 6) {
    const recent = mean(vals.slice(-3));
    const prior = mean(vals.slice(-6, -3));
    const mom = prior ? ((recent - prior) / prior) * 100 : 0;
    slides.push({
      id: 'momentum',
      kicker: 'Recent momentum',
      value: mom,
      format: pct,
      headline: mom >= 0 ? 'Momentum is building' : 'Momentum is cooling',
      detail: `The last 3 periods averaged ${compact(recent)}, versus ${compact(prior)} in the 3 before that.`,
      accent: mom >= 0 ? 'from-violet-400 to-fuchsia-300' : 'from-rose-400 to-pink-300',
      chart: {
        kind: 'bar',
        data: series.slice(-6),
        highlight: series.slice(-3).map((s) => s.label),
      },
    });
  }

  // 5. Outlier
  const m = mean(vals);
  const s = sd(vals) || 1;
  const outlier = series.reduce((a, b) => (Math.abs(b.value - m) > Math.abs(a.value - m) ? b : a));
  const z = (outlier.value - m) / s;
  if (Math.abs(z) >= 1.5) {
    slides.push({
      id: 'outlier',
      kicker: 'Biggest surprise',
      value: Math.abs(z),
      format: (v) => `${v.toFixed(1)}σ`,
      headline: `${outlier.label} broke the pattern`,
      detail: `${target} hit ${compact(outlier.value)}, ${Math.abs(z).toFixed(1)} standard deviations ${z > 0 ? 'above' : 'below'} the average of ${compact(m)}.`,
      accent: 'from-rose-400 to-red-300',
      chart: { kind: 'area', data: series, highlight: [outlier.label] },
    });
  }

  // 6. Segment leader
  const segCol = dataset.columns.find(
    (c) => c.type === 'string' && c.name !== labelCol && c.uniqueCount > 1 && c.uniqueCount <= 12
  )?.name;
  if (segCol) {
    const totals: Record<string, number> = {};
    rows.forEach((r) => (totals[String(r[segCol])] = (totals[String(r[segCol])] || 0) + (r[target] as number)));
    const segs = Object.entries(totals)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
    const sum = segs.reduce((a, b) => a + b.value, 0) || 1;
    const share = (segs[0].value / sum) * 100;
    slides.push({
      id: 'segment',
      kicker: `Top ${segCol}`,
      value: share,
      format: (v) => `${v.toFixed(0)}%`,
      headline: `${segs[0].label} leads the pack`,
      detail: `${segs[0].label} contributed ${share.toFixed(0)}% of total ${target} across ${segs.length} ${segCol} groups.`,
      accent: 'from-sky-400 to-indigo-300',
      chart: { kind: 'bar', data: segs, highlight: [segs[0].label] },
    });
  }

  // 7. Relationship
  const pairs = rankedPairs(dataset, numeric);
  const interesting = pairs.find((p) => Math.abs(p.r) < 0.98 && Math.abs(p.r) >= 0.4) ?? pairs[0];
  if (interesting) {
    slides.push({
      id: 'relation',
      kicker: 'Hidden connection',
      value: interesting.r,
      format: (v) => `r = ${v.toFixed(2)}`,
      headline: `${interesting.a} and ${interesting.b} ${interesting.r >= 0 ? 'move together' : 'pull in opposite directions'}`,
      detail: `A ${interesting.strength} ${interesting.r >= 0 ? 'positive' : 'negative'} correlation across ${interesting.n} rows. Explore it further in the Correlation Explorer.`,
      accent: 'from-cyan-300 to-blue-400',
      chart: {
        kind: 'bar',
        data: pairs.slice(0, 5).map((p) => ({ label: `${p.a}·${p.b}`, value: +p.r.toFixed(2) })),
        highlight: [`${interesting.a}·${interesting.b}`],
      },
    });
  }

  // 8. Outlook
  const fc = calculateForecast(
    series.map((x) => ({ date: x.label, value: x.value })),
    3
  );
  const future = fc.points.slice(-3);
  const endVal = future[future.length - 1]?.forecast ?? last.value;
  const outlook = last.value ? ((endVal - last.value) / last.value) * 100 : 0;
  slides.push({
    id: 'outlook',
    kicker: 'What comes next',
    value: outlook,
    format: pct,
    headline: `Trend points to ${compact(endVal)} in 3 periods`,
    detail: `If the current linear trend holds, ${target} moves ${pct(outlook)} from today. Stress-test it in the What-If Simulator.`,
    accent: 'from-blue-400 to-violet-400',
    chart: {
      kind: 'area',
      data: [
        ...series.map((x, i) => ({ ...x, forecast: i === series.length - 1 ? x.value : undefined })),
        ...future.map((p) => ({ label: p.date, value: NaN, forecast: p.forecast })),
      ],
    },
  });

  return slides;
}

/* -------------------------------------------------------------- */
/* Animated number                                                  */
/* -------------------------------------------------------------- */
const CountUp: React.FC<{ value: number; format: (v: number) => string; runKey: string }> = ({ value, format, runKey }) => {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const dur = 1100;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, runKey]);
  return <>{format(v)}</>;
};

/* -------------------------------------------------------------- */
/* View                                                             */
/* -------------------------------------------------------------- */
export const DataStoryView: React.FC<DataStoryViewProps> = ({ dataset }) => {
  const slides = useMemo(() => buildStory(dataset), [dataset]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setIdx(0);
    setPlaying(true);
  }, [dataset.id]);

  const go = useCallback(
    (d: number) => setIdx((i) => Math.max(0, Math.min(slides.length - 1, i + d))),
    [slides.length]
  );

  // Auto-advance
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!playing) return;
    if (idx >= slides.length - 1) {
      timer.current = window.setTimeout(() => setPlaying(false), SLIDE_MS);
      return;
    }
    timer.current = window.setTimeout(() => setIdx((i) => i + 1), SLIDE_MS);
    return () => window.clearTimeout(timer.current);
  }, [idx, playing, slides.length]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (!slides.length) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-800 text-center text-slate-400 text-sm">
        <BookOpen className="w-8 h-8 mx-auto mb-3 text-slate-500" />
        This dataset has no numeric columns to tell a story with.
      </div>
    );
  }

  const slide = slides[Math.min(idx, slides.length - 1)];
  const hl = new Set(slide.chart.kind !== 'none' ? slide.chart.highlight ?? [] : []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-300 mb-1">Auto-generated narrative</div>
          <h1 className="text-2xl font-extrabold tracking-tight shine-text">Data Story</h1>
          <p className="text-xs text-slate-400">The {slides.length} most important things in “{dataset.name}”, written from the numbers.</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="kbd">←</span><span className="kbd">→</span><span>step</span>
          <span className="kbd ml-2">Space</span><span>play / pause</span>
        </div>
      </div>

      <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden">
        {/* Progress segments */}
        <div className="flex gap-1.5 px-6 pt-5">
          {slides.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setIdx(i)}
              className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden"
              aria-label={`Go to slide ${i + 1}: ${s.kicker}`}
            >
              {i < idx && <div className="h-full w-full bg-slate-300" />}
              {i === idx && (
                <div
                  key={`${s.id}-${playing}`}
                  className={`h-full bg-gradient-to-r ${s.accent} ${playing ? 'story-progress' : ''}`}
                  style={{ animationDuration: `${SLIDE_MS}ms`, width: playing ? undefined : '100%' }}
                />
              )}
            </button>
          ))}
        </div>

        <div key={slide.id} className="view-enter grid grid-cols-1 lg:grid-cols-5 gap-6 p-6 lg:p-8 min-h-[380px]">
          <div className="lg:col-span-2 flex flex-col justify-center space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              {idx + 1} / {slides.length} · {slide.kicker}
            </div>
            <div className={`text-6xl font-black tracking-tight bg-gradient-to-r ${slide.accent} bg-clip-text text-transparent tabular-nums`}>
              <CountUp value={slide.value} format={slide.format} runKey={`${dataset.id}-${slide.id}`} />
            </div>
            <h2 className="text-xl font-bold text-white leading-snug">{slide.headline}</h2>
            <p className="text-sm text-slate-400 leading-relaxed">{slide.detail}</p>
          </div>

          <div className="lg:col-span-3 h-72 lg:h-auto min-h-[260px]">
            {slide.chart.kind === 'area' && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={slide.chart.data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="storyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} tickFormatter={compact} width={44} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                    formatter={(v: any, n: any) => [Number.isFinite(Number(v)) ? compact(Number(v)) : '—', n === 'forecast' ? 'Forecast' : 'Actual']}
                  />
                  <Area type="monotone" dataKey="value" stroke="#60a5fa" strokeWidth={2.5} fill="url(#storyFill)" animationDuration={900} connectNulls={false} />
                  <Area type="monotone" dataKey="forecast" stroke="#a78bfa" strokeWidth={2.5} strokeDasharray="6 4" fill="transparent" animationDuration={900} />
                  {slide.chart.data
                    .filter((d) => hl.has(d.label) && Number.isFinite(d.value))
                    .map((d) => (
                      <ReferenceDot key={d.label} x={d.label} y={d.value} r={6} fill="#fff" stroke="#60a5fa" strokeWidth={3} />
                    ))}
                </AreaChart>
              </ResponsiveContainer>
            )}
            {slide.chart.kind === 'bar' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={slide.chart.data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <XAxis dataKey="label" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} interval={0} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} tickFormatter={compact} width={44} />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                    formatter={(v: any) => [compact(Number(v)), 'Value']}
                  />
                  <Bar dataKey="value" radius={[8, 8, 2, 2]} animationDuration={900}>
                    {slide.chart.data.map((d) => (
                      <Cell key={d.label} fill={hl.has(d.label) ? '#818cf8' : '#334155'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between px-6 pb-5">
          <button
            onClick={() => {
              setIdx(0);
              setPlaying(true);
            }}
            className="flex items-center space-x-1.5 text-xs text-slate-500 hover:text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => go(-1)}
              disabled={idx === 0}
              className="w-9 h-9 rounded-full border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-800 disabled:opacity-30"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPlaying((p) => !p)}
              className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/30 hover:scale-105 transition-transform"
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              onClick={() => go(1)}
              disabled={idx === slides.length - 1}
              className="w-9 h-9 rounded-full border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-800 disabled:opacity-30"
              aria-label="Next slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <span className="text-xs text-slate-500 w-16 text-right">{playing ? 'Playing' : 'Paused'}</span>
        </div>
      </div>
    </div>
  );
};
