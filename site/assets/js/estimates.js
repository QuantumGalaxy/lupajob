// Salary estimates pooled from jobs that DO post pay. Built by the collector, read by the browser.
import { roleKey } from './roles.js';

export const MIN_SAMPLE = 5;
const LOCAL = { US: 'USD', CA: 'CAD', IN: 'INR', MX: 'MXN' };

function q(sorted, p) { const i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo)); }

/** jobs (normalised, one country) → { 'key|level|city': {p25,p50,p75,n}, 'key|level': …, 'key|*': … } */
export function buildEstimates(jobs, country) {
  const buckets = new Map();
  const add = (k, v) => (buckets.get(k) || buckets.set(k, []).get(k)).push(v);
  for (const j of jobs) {
    if (!j.salary?.annualMid || j.salary.currency !== LOCAL[country]) continue;
    const { key, level } = roleKey(j.title); if (!key) continue;
    const v = j.salary.annualMid;
    add(`${key}|${level}`, v); add(`${key}|*`, v);
    if (j.city) add(`${key}|${level}|${j.city}`, v);
  }
  const out = {};
  for (const [k, arr] of buckets) {
    if (arr.length < MIN_SAMPLE) continue;
    arr.sort((a, b) => a - b);
    // trim obvious outliers (bad parses) beyond 4× the median either way
    const med = q(arr, .5), xs = arr.filter(v => v > med / 4 && v < med * 4);
    if (xs.length < MIN_SAMPLE) continue;
    out[k] = { p25: q(xs, .25), p50: q(xs, .5), p75: q(xs, .75), n: xs.length };
  }
  return out;
}

/** Best available estimate for one job, most specific first. */
export function estimateFor(title, city, table) {
  if (!table) return null;
  const { key, level } = roleKey(title);
  for (const [k, scope] of [[`${key}|${level}|${city}`, city], [`${key}|${level}`, 'country'], [`${key}|*`, 'all levels']]) {
    const e = table[k]; if (e) return { ...e, scope, key, level, confidence: e.n >= 30 ? 'high' : e.n >= 12 ? 'medium' : 'low' };
  }
  return null;
}
