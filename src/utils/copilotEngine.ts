import type { Dataset } from '../types/bi';
import { getCustomApiKey } from './aiEngine';
import { getNumericColumns, getLabelColumn, pairStats, rankedPairs } from './analyticsEngine';
import { calculateForecast, detectAnomalies } from './statEngine';

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */

export interface CopilotChart {
  kind: 'bar' | 'area';
  data: { label: string; value: number; forecast?: number }[];
  valueLabel: string;
}

export interface CopilotReply {
  text: string; // light markdown: **bold**, lines starting with "• "
  chart?: CopilotChart;
  suggestions?: string[];
  source: 'local' | 'openai' | 'gemini';
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

/** Small memory so follow-ups like "and the trend?" reuse the last metric. */
export interface CopilotMemory {
  lastMetric?: string;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

const PREFERRED = ['revenue', 'mrr', 'profit', 'sales'];
const MONEY_HINT = /(revenue|mrr|profit|sales|cac|price|cost|amount|income|arr)/i;

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const avg = (xs: number[]) => sum(xs) / (xs.length || 1);

function fmt(col: string, v: number): string {
  if (!Number.isFinite(v)) return '—';
  const isMoney = MONEY_HINT.test(col) && !/rate/i.test(col);
  const abs = Math.abs(v);
  let s: string;
  if (abs >= 1e6) s = `${(v / 1e6).toFixed(2)}M`;
  else if (abs >= 1e4) s = `${(v / 1e3).toFixed(1)}k`;
  else if (abs >= 100) s = Math.round(v).toLocaleString();
  else s = (+v.toFixed(2)).toLocaleString();
  return isMoney ? `$${s}` : s;
}

const pct = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;

/** Split "churnRate" / "active_customers" into words for matching. */
function words(col: string): string {
  return col.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').toLowerCase();
}

function findMetrics(q: string, numeric: string[]): string[] {
  const hits: { col: string; pos: number }[] = [];
  numeric.forEach((col) => {
    const variants = [col.toLowerCase(), words(col)];
    for (const v of variants) {
      const pos = q.indexOf(v);
      if (pos >= 0) {
        hits.push({ col, pos });
        return;
      }
    }
  });
  // Common synonyms
  const syn: Record<string, string[]> = {
    revenue: ['sales', 'income', 'turnover'],
    orders: ['order', 'transactions', 'volume'],
    profit: ['margin', 'earnings'],
    churnRate: ['churn', 'attrition', 'retention'],
    activeCustomers: ['customers', 'subscribers', 'users'],
    discountRate: ['discount'],
  };
  Object.entries(syn).forEach(([col, list]) => {
    if (!numeric.includes(col) || hits.some((h) => h.col === col)) return;
    for (const w of list) {
      const pos = q.search(new RegExp(`\\b${w}\\b`));
      if (pos >= 0) {
        hits.push({ col, pos });
        return;
      }
    }
  });
  return hits.sort((a, b) => a.pos - b.pos).map((h) => h.col);
}

function segmentColumns(dataset: Dataset, labelCol?: string): string[] {
  return dataset.columns
    .filter((c) => c.type === 'string' && c.name !== labelCol)
    .map((c) => c.name);
}

function seriesOf(dataset: Dataset, metric: string, labelCol?: string) {
  return dataset.rows
    .filter((r) => Number.isFinite(r[metric]))
    .map((r, i) => ({ label: String(labelCol ? r[labelCol] : i + 1), value: r[metric] as number }));
}

/* ------------------------------------------------------------------ */
/* Local engine                                                         */
/* ------------------------------------------------------------------ */

export function localReply(query: string, dataset: Dataset, memory: CopilotMemory): CopilotReply {
  const q = query.toLowerCase().trim().replace(/\s+/g, ' ');
  const rows = dataset.rows || [];
  const numeric = getNumericColumns(dataset);
  const labelCol = getLabelColumn(dataset);
  const segCols = segmentColumns(dataset, labelCol);
  const defaultMetric = numeric.find((c) => PREFERRED.includes(c.toLowerCase())) ?? numeric[0];

  const mentioned = findMetrics(q, numeric);
  const metric = mentioned[0] ?? memory.lastMetric ?? defaultMetric;
  if (mentioned[0]) memory.lastMetric = mentioned[0];

  const starter = [
    `Summarise this dataset`,
    `How is ${defaultMetric} trending?`,
    segCols[0] ? `Break down ${defaultMetric} by ${segCols[0]}` : `Forecast ${defaultMetric}`,
    `Any anomalies?`,
  ];

  const reply = (text: string, extra: Partial<CopilotReply> = {}): CopilotReply => ({
    text,
    source: 'local',
    suggestions: starter,
    ...extra,
  });

  if (!rows.length || !numeric.length) {
    return reply(`“${dataset.name}” has no numeric data yet. Upload or connect a source in **Data Sources** and I can analyse it.`, {
      suggestions: [],
    });
  }

  /* ---- Small talk ------------------------------------------------- */
  if (/^(hi+|hey+|hy+|hello+|hii+|yo|hola|namaste|good (morning|afternoon|evening))\b[!. ]*$/.test(q)) {
    return reply(
      `Hey! 👋 I'm looking at **${dataset.name}** — ${rows.length} rows and ${numeric.length} metrics (${numeric.join(', ')}).\n\nAsk me about totals, trends, the best or worst period, breakdowns, forecasts or anomalies. Here are a few ideas:`
    );
  }
  if (/^(ok(ay)?|k|cool|nice|great|got it|alright|fine|sure|hmm+|good)[!. ]*$/.test(q)) {
    return reply(`👍 Anything else you'd like to dig into?`, {
      suggestions: [`What was the best period for ${metric}?`, `Forecast ${metric}`, `Which metrics are related?`],
    });
  }
  if (/^(how are you|how r u|how's it going|wassup|what'?s up|sup)/.test(q)) {
    return reply(`Doing great, thanks for asking! Ready to crunch numbers on **${dataset.name}** — what would you like to know?`);
  }
  if (/^(thanks|thank you|thx|ty|tysm)/.test(q)) {
    return reply(`You're welcome! Happy to help with anything else in **${dataset.name}**.`);
  }
  if (/^(bye|goodbye|see you|cya)/.test(q)) {
    return reply(`Bye! Your chat stays here if you come back. 👋`, { suggestions: [] });
  }
  if (/(who are you|what are you|what can you do|^help$|how do (i|you) use|capabilit)/.test(q)) {
    return reply(
      `I'm the InsightSphere co-pilot. I read the selected dataset and answer with real numbers:\n• **Totals & averages** — “total ${defaultMetric}”, “average ${numeric[1] ?? defaultMetric}”\n• **Trends** — “how is ${defaultMetric} trending?”\n• **Best / worst** — “highest ${defaultMetric}”, “lowest month”\n${segCols[0] ? `• **Breakdowns** — “${defaultMetric} by ${segCols[0]}”\n` : ''}• **Forecasts** — “forecast ${defaultMetric}”\n• **Anomalies** — “any outliers?”\n• **Relationships** — “how are ${numeric[0]} and ${numeric[1] ?? numeric[0]} related?”\n\nAdd an OpenAI or Gemini key under **AI Keys** for free-form answers.`
    );
  }

  /* ---- Summary --------------------------------------------------- */
  if (/(summar|overview|describe|tell me about|what('| i)s (in )?(this|the) data|insight|highlights?|report)/.test(q)) {
    const lines = numeric.slice(0, 6).map((c) => {
      const s = seriesOf(dataset, c, labelCol);
      const first = s[0]?.value ?? 0;
      const last = s[s.length - 1]?.value ?? 0;
      const g = first ? ((last - first) / first) * 100 : 0;
      return `• **${c}**: latest ${fmt(c, last)} (${pct(g)} since ${s[0]?.label}), avg ${fmt(c, avg(s.map((x) => x.value)))}`;
    });
    const top = rankedPairs(dataset, numeric).find((p) => Math.abs(p.r) < 0.98);
    return reply(
      `**${dataset.name}** — ${rows.length} rows${labelCol ? ` from ${rows[0][labelCol]} to ${rows[rows.length - 1][labelCol]}` : ''}.\n${lines.join('\n')}${
        top ? `\n\nNotable: **${top.a}** and **${top.b}** have a ${top.strength} ${top.r >= 0 ? 'positive' : 'negative'} link (r = ${top.r.toFixed(2)}).` : ''
      }`,
      { chart: { kind: 'area', data: seriesOf(dataset, defaultMetric, labelCol), valueLabel: defaultMetric } }
    );
  }

  /* ---- Correlation ----------------------------------------------- */
  if (/(correlat|relat|connect|link|affect|impact|depend)/.test(q)) {
    if (mentioned.length >= 2) {
      const p = pairStats(dataset, mentioned[0], mentioned[1]);
      return reply(
        `**${p.a}** and **${p.b}** have a **${p.strength}** ${p.r >= 0 ? 'positive' : 'negative'} correlation (r = ${p.r.toFixed(2)}, R² = ${p.rSquared.toFixed(2)}, ${p.n} rows). ${
          p.strength === 'negligible' ? 'They move mostly independently.' : p.r >= 0 ? 'When one rises, the other tends to rise too.' : 'When one rises, the other tends to fall.'
        } Remember: correlation isn't causation.`,
        { suggestions: ['Which metrics are related?', `Forecast ${p.b}`, `Summarise this dataset`] }
      );
    }
    const pairs = rankedPairs(dataset, numeric).slice(0, 5);
    return reply(
      `Strongest relationships in **${dataset.name}**:\n${pairs
        .map((p) => `• **${p.a} ↔ ${p.b}**: r = ${p.r.toFixed(2)} (${p.strength})`)
        .join('\n')}\n\nOpen **Correlation Explorer** for the full heatmap.`,
      {
        chart: { kind: 'bar', data: pairs.map((p) => ({ label: `${p.a}·${p.b}`, value: +p.r.toFixed(2) })), valueLabel: 'r' },
      }
    );
  }

  /* ---- Forecast -------------------------------------------------- */
  if (/(forecast|predict|projection|project|future|next (month|quarter|period|year)|will .* be)/.test(q)) {
    const s = seriesOf(dataset, metric, labelCol);
    const horizon = /year|12/.test(q) ? 12 : /quarter|3/.test(q) ? 3 : 6;
    const fc = calculateForecast(s.map((x) => ({ date: x.label, value: x.value })), horizon);
    const future = fc.points.slice(-horizon);
    const end = future[future.length - 1];
    const last = s[s.length - 1].value;
    return reply(
      `Linear-trend forecast for **${metric}** over the next ${horizon} periods: **${fmt(metric, end.forecast)}** by ${end.date} (${pct(
        ((end.forecast - last) / last) * 100
      )} vs today's ${fmt(metric, last)}). 95% range: ${fmt(metric, end.lowerBound)} – ${fmt(metric, end.upperBound)}.`,
      {
        chart: {
          kind: 'area',
          valueLabel: metric,
          data: [
            ...s.map((x, i) => ({ ...x, forecast: i === s.length - 1 ? x.value : undefined })),
            ...future.map((p) => ({ label: p.date, value: NaN, forecast: p.forecast })),
          ],
        },
        suggestions: [`Highest ${metric}`, `How is ${metric} trending?`, 'Any anomalies?'],
      }
    );
  }

  /* ---- Anomalies ------------------------------------------------- */
  if (/(anomal|outlier|spike|unusual|weird|strange|drop|dip)/.test(q)) {
    const s = seriesOf(dataset, metric, labelCol);
    const found = detectAnomalies(s.map((x) => ({ date: x.label, value: x.value, metricName: metric })), 1.8);
    if (!found.length) {
      return reply(`No strong anomalies in **${metric}** — every value is within 1.8 standard deviations of the average.`, {
        suggestions: numeric.filter((c) => c !== metric).slice(0, 3).map((c) => `Any anomalies in ${c}?`),
      });
    }
    return reply(
      `Found ${found.length} unusual value${found.length > 1 ? 's' : ''} in **${metric}**:\n${found
        .map((a) => `• **${a.date}**: ${fmt(metric, a.actualValue)} vs typical ${fmt(metric, a.expectedValue)} (${a.deviationPercentage > 0 ? '+' : ''}${a.deviationPercentage}%)`)
        .join('\n')}`,
      { chart: { kind: 'bar', data: s, valueLabel: metric } }
    );
  }

  /* ---- Breakdown by segment ------------------------------------- */
  const segMatch = segCols.find((c) => q.includes(words(c)) || q.includes(c.toLowerCase()));
  if (segMatch && /(by|per|each|breakdown|split|across|which|top|best|compare)/.test(q)) {
    const totals: Record<string, number> = {};
    rows.forEach((r) => {
      if (Number.isFinite(r[metric])) totals[String(r[segMatch])] = (totals[String(r[segMatch])] || 0) + r[metric];
    });
    const data = Object.entries(totals)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
    const all = sum(data.map((d) => d.value)) || 1;
    return reply(
      `**${metric} by ${segMatch}**:\n${data.map((d) => `• ${d.label}: ${fmt(metric, d.value)} (${((d.value / all) * 100).toFixed(1)}%)`).join('\n')}\n\n**${data[0].label}** leads with ${((data[0].value / all) * 100).toFixed(0)}% of the total.`,
      { chart: { kind: 'bar', data, valueLabel: metric } }
    );
  }

  /* ---- Search a segment value (e.g. "Europe") --------------------- */
  for (const c of segCols) {
    const values = Array.from(new Set(rows.map((r) => String(r[c]))));
    const hit = values.find((v) => q.includes(v.toLowerCase()));
    if (hit) {
      const subset = rows.filter((r) => String(r[c]) === hit);
      const lines = numeric.slice(0, 4).map((m) => {
        if (/rate|ratio|pct|percent/i.test(m)) {
          const a = avg(subset.map((r) => Number(r[m]) || 0));
          const all = avg(rows.map((r) => Number(r[m]) || 0));
          return `• **${m}**: avg ${fmt(m, a)} (overall avg ${fmt(m, all)})`;
        }
        const tot = sum(subset.map((r) => Number(r[m]) || 0));
        const share = sum(rows.map((r) => Number(r[m]) || 0));
        return `• **${m}**: ${fmt(m, tot)}${share ? ` (${((tot / share) * 100).toFixed(1)}% of all)` : ''}`;
      });
      return reply(`**${hit}** (${c}) appears in ${subset.length} of ${rows.length} rows:\n${lines.join('\n')}`, {
        chart: { kind: 'bar', data: seriesOf({ ...dataset, rows: subset }, metric, labelCol), valueLabel: metric },
        suggestions: [`Break down ${metric} by ${c}`, `How is ${metric} trending?`],
      });
    }
  }

  /* ---- Best / worst period -------------------------------------- */
  const wantsMax = /(highest|max|maximum|best|peak|top|most|biggest|largest)/.test(q);
  const wantsMin = /(lowest|min|minimum|worst|least|smallest|bottom)/.test(q);
  if (wantsMax || wantsMin) {
    const s = seriesOf(dataset, metric, labelCol);
    const sorted = [...s].sort((a, b) => b.value - a.value);
    const pick = wantsMax ? sorted.slice(0, 3) : sorted.slice(-3).reverse();
    return reply(
      `${wantsMax ? 'Highest' : 'Lowest'} **${metric}**:\n${pick.map((p, i) => `${i + 1}. **${p.label}** — ${fmt(metric, p.value)}`).join('\n')}`,
      { chart: { kind: 'bar', data: s, valueLabel: metric } }
    );
  }

  /* ---- Trend / growth ------------------------------------------- */
  if (/(trend|grow|growth|increase|decrease|chang|over time|doing|perform|going)/.test(q)) {
    const s = seriesOf(dataset, metric, labelCol);
    const first = s[0];
    const last = s[s.length - 1];
    const g = first.value ? ((last.value - first.value) / first.value) * 100 : 0;
    const recent = s.length >= 6 ? avg(s.slice(-3).map((x) => x.value)) : last.value;
    const prior = s.length >= 6 ? avg(s.slice(-6, -3).map((x) => x.value)) : first.value;
    const mom = prior ? ((recent - prior) / prior) * 100 : 0;
    return reply(
      `**${metric}** went from ${fmt(metric, first.value)} (${first.label}) to ${fmt(metric, last.value)} (${last.label}) — **${pct(g)}** overall. Recent momentum: the last 3 periods average ${pct(mom)} vs the 3 before, so it's ${
        mom > 2 ? 'accelerating 📈' : mom < -2 ? 'slowing 📉' : 'fairly flat'
      }.`,
      {
        chart: { kind: 'area', data: s, valueLabel: metric },
        suggestions: [`Forecast ${metric}`, `What was the best period for ${metric}?`, 'Any anomalies?'],
      }
    );
  }

  /* ---- Aggregates ----------------------------------------------- */
  if (/(average|avg|mean)/.test(q)) {
    const s = seriesOf(dataset, metric, labelCol).map((x) => x.value);
    return reply(`Average **${metric}** is **${fmt(metric, avg(s))}** across ${s.length} rows.`);
  }
  if (/(total|sum|overall|altogether|how much|how many)/.test(q)) {
    const s = seriesOf(dataset, metric, labelCol).map((x) => x.value);
    const isRate = /rate|ratio|pct|percent/i.test(metric);
    return reply(
      isRate
        ? `**${metric}** is a rate, so a total isn't meaningful — the average is **${fmt(metric, avg(s))}**.`
        : `Total **${metric}** is **${fmt(metric, sum(s))}** across ${s.length} rows (average ${fmt(metric, avg(s))} per row).`
    );
  }
  if (/(latest|current|now|today|last|recent)/.test(q)) {
    const s = seriesOf(dataset, metric, labelCol);
    const last = s[s.length - 1];
    const prev = s[s.length - 2];
    return reply(
      `Latest **${metric}** (${last.label}) is **${fmt(metric, last.value)}**${prev ? `, ${pct(((last.value - prev.value) / prev.value) * 100)} vs ${prev.label}` : ''}.`
    );
  }

  /* ---- Bare metric name ----------------------------------------- */
  if (mentioned.length) {
    const s = seriesOf(dataset, metric, labelCol);
    const vals = s.map((x) => x.value);
    return reply(
      `**${metric}** at a glance: latest ${fmt(metric, vals[vals.length - 1])}, average ${fmt(metric, avg(vals))}, range ${fmt(metric, Math.min(...vals))} – ${fmt(metric, Math.max(...vals))}.`,
      {
        chart: { kind: 'area', data: s, valueLabel: metric },
        suggestions: [`How is ${metric} trending?`, `Forecast ${metric}`, `Highest ${metric}`],
      }
    );
  }

  /* ---- Didn't understand ---------------------------------------- */
  return reply(
    `I'm not sure what you mean by “${query.trim()}”. I work best with questions about the data in **${dataset.name}** — try one of these:`
  );
}

/* ------------------------------------------------------------------ */
/* Entry point: external LLM if configured, else local engine            */
/* ------------------------------------------------------------------ */

export async function askCopilot(
  query: string,
  dataset: Dataset,
  history: ChatTurn[],
  memory: CopilotMemory
): Promise<CopilotReply> {
  const local = localReply(query, dataset, memory);
  const { provider, key } = getCustomApiKey();
  if (provider === 'none' || !key) {
    // Small delay so the typing indicator is visible
    await new Promise((r) => setTimeout(r, 350));
    return local;
  }

  const numeric = getNumericColumns(dataset);
  const system = `You are InsightSphere AI, a friendly BI co-pilot. Dataset "${dataset.name}" has ${dataset.rows.length} rows; columns: ${dataset.columns
    .map((c) => `${c.name} (${c.type})`)
    .join(', ')}. Full data (JSON): ${JSON.stringify(dataset.rows.slice(0, 120))}. Numeric metrics: ${numeric.join(', ')}. Answer conversationally and concisely; use real numbers from the data; use **bold** for key figures and "• " bullets for lists. For greetings or small talk, reply briefly and naturally.`;
  const recent = history.slice(-10);

  try {
    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.4,
          messages: [
            { role: 'system', content: system },
            ...recent.map((t) => ({ role: t.role, content: t.text })),
            { role: 'user', content: query },
          ],
        }),
      });
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content;
      if (text) return { ...local, text, source: 'openai' };
    } else if (provider === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [
              ...recent.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text }] })),
              { role: 'user', parts: [{ text: query }] },
            ],
          }),
        }
      );
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return { ...local, text, source: 'gemini' };
    }
  } catch (e) {
    console.warn('External AI call failed, using local engine instead:', e);
  }
  return local;
}
