import type { Dataset } from '../types/bi';

/* ------------------------------------------------------------------ */
/* Column helpers                                                      */
/* ------------------------------------------------------------------ */

/** Numeric columns that actually hold numbers in at least 3 rows. */
export function getNumericColumns(dataset: Dataset): string[] {
  const declared = dataset.columns.filter((c) => c.type === 'number').map((c) => c.name);
  const candidates = declared.length
    ? declared
    : Object.keys(dataset.rows[0] || {});
  return candidates.filter(
    (name) => dataset.rows.filter((r) => isFiniteNumber(r[name])).length >= 3
  );
}

/** Best guess at the time / label column for charts. */
export function getLabelColumn(dataset: Dataset): string | undefined {
  return (
    dataset.columns.find((c) => c.type === 'date')?.name ??
    dataset.columns.find((c) => c.type === 'string')?.name ??
    dataset.columns[0]?.name
  );
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Rows where every listed column is a finite number. */
function completeRows(dataset: Dataset, cols: string[]): Record<string, any>[] {
  return dataset.rows.filter((r) => cols.every((c) => isFiniteNumber(r[c])));
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const std = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1));
};

/* ------------------------------------------------------------------ */
/* Correlation                                                         */
/* ------------------------------------------------------------------ */

export interface PairStats {
  a: string;
  b: string;
  r: number;
  rSquared: number;
  n: number;
  slope: number;
  intercept: number;
  strength: 'very strong' | 'strong' | 'moderate' | 'weak' | 'negligible';
}

export function pearson(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return 0;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  const den = Math.sqrt(dx * dy);
  return den === 0 ? 0 : num / den;
}

export function strengthLabel(r: number): PairStats['strength'] {
  const a = Math.abs(r);
  if (a >= 0.9) return 'very strong';
  if (a >= 0.7) return 'strong';
  if (a >= 0.4) return 'moderate';
  if (a >= 0.2) return 'weak';
  return 'negligible';
}

export function pairStats(dataset: Dataset, a: string, b: string): PairStats {
  const rows = completeRows(dataset, [a, b]);
  const xs = rows.map((r) => r[a] as number);
  const ys = rows.map((r) => r[b] as number);
  const r = pearson(xs, ys);
  const sx = std(xs);
  const sy = std(ys);
  const slope = sx === 0 ? 0 : r * (sy / sx);
  const intercept = mean(ys) - slope * mean(xs);
  return { a, b, r, rSquared: r * r, n: rows.length, slope, intercept, strength: strengthLabel(r) };
}

export function correlationMatrix(dataset: Dataset, cols: string[]): number[][] {
  return cols.map((a, i) =>
    cols.map((b, j) => (i === j ? 1 : pairStats(dataset, a, b).r))
  );
}

/** All unique pairs, strongest |r| first. */
export function rankedPairs(dataset: Dataset, cols: string[]): PairStats[] {
  const out: PairStats[] = [];
  for (let i = 0; i < cols.length; i++) {
    for (let j = i + 1; j < cols.length; j++) {
      out.push(pairStats(dataset, cols[i], cols[j]));
    }
  }
  return out.sort((x, y) => Math.abs(y.r) - Math.abs(x.r));
}

export function describePair(p: PairStats): string {
  if (p.strength === 'negligible') {
    return `${p.a} and ${p.b} move almost independently (r = ${p.r.toFixed(2)}).`;
  }
  const dir = p.r > 0 ? 'rise together' : 'move in opposite directions';
  return `${p.a} and ${p.b} ${dir} — a ${p.strength} ${p.r > 0 ? 'positive' : 'negative'} relationship (r = ${p.r.toFixed(
    2
  )}). ${Math.round(p.rSquared * 100)}% of the variation in ${p.b} lines up with ${p.a}.`;
}

/* ------------------------------------------------------------------ */
/* Driver model (standardised ridge regression)                         */
/* ------------------------------------------------------------------ */

export interface DriverModel {
  target: string;
  drivers: string[];
  /** Change in target per +1 unit of each driver (original units). */
  coefficients: Record<string, number>;
  intercept: number;
  rSquared: number;
  n: number;
  /** Most recent complete row's driver values, used as the scenario baseline. */
  baseline: Record<string, number>;
  baselineTarget: number;
}

/** Solve A x = b with Gaussian elimination + partial pivoting. */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c] || 1e-12;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / piv;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-12));
}

/**
 * Fit target ~ drivers. Features are z-scored and a small ridge penalty keeps
 * the fit stable when drivers are collinear (common with small BI datasets).
 */
export function fitDriverModel(
  dataset: Dataset,
  target: string,
  drivers: string[],
  lambda = 1.0
): DriverModel | null {
  if (!drivers.length) return null;
  const cols = [target, ...drivers];
  const rows = completeRows(dataset, cols);
  if (rows.length < drivers.length + 2) return null;

  const ys = rows.map((r) => r[target] as number);
  const my = mean(ys);
  const stats = drivers.map((d) => {
    const xs = rows.map((r) => r[d] as number);
    return { m: mean(xs), s: std(xs) || 1 };
  });
  const Z = rows.map((r) => drivers.map((d, j) => ((r[d] as number) - stats[j].m) / stats[j].s));

  const k = drivers.length;
  const XtX = Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) =>
      Z.reduce((acc, z) => acc + z[i] * z[j], 0) + (i === j ? lambda : 0)
    )
  );
  const Xty = Array.from({ length: k }, (_, i) =>
    Z.reduce((acc, z, n) => acc + z[i] * (ys[n] - my), 0)
  );
  const beta = solve(XtX, Xty);

  const coefficients: Record<string, number> = {};
  let intercept = my;
  drivers.forEach((d, j) => {
    coefficients[d] = beta[j] / stats[j].s;
    intercept -= coefficients[d] * stats[j].m;
  });

  const predict = (r: Record<string, any>) =>
    drivers.reduce((acc, d) => acc + coefficients[d] * (r[d] as number), intercept);
  const ssTot = ys.reduce((a, y) => a + (y - my) ** 2, 0);
  const ssRes = rows.reduce((a, r, i) => a + (ys[i] - predict(r)) ** 2, 0);

  const last = rows[rows.length - 1];
  const baseline: Record<string, number> = {};
  drivers.forEach((d) => (baseline[d] = last[d] as number));

  return {
    target,
    drivers,
    coefficients,
    intercept,
    rSquared: ssTot === 0 ? 0 : Math.max(0, 1 - ssRes / ssTot),
    n: rows.length,
    baseline,
    baselineTarget: last[target] as number,
  };
}

export interface ScenarioResult {
  predictedTarget: number;
  delta: number;
  deltaPct: number;
  contributions: { driver: string; change: number }[];
}

/** Apply % changes to each driver and project the target. */
export function runScenario(
  model: DriverModel,
  pctChanges: Record<string, number>
): ScenarioResult {
  const contributions = model.drivers.map((d) => {
    const base = model.baseline[d];
    const newVal = base * (1 + (pctChanges[d] || 0) / 100);
    return { driver: d, change: model.coefficients[d] * (newVal - base) };
  });
  const delta = contributions.reduce((a, c) => a + c.change, 0);
  const predictedTarget = model.baselineTarget + delta;
  return {
    predictedTarget,
    delta,
    deltaPct: model.baselineTarget === 0 ? 0 : (delta / model.baselineTarget) * 100,
    contributions,
  };
}
