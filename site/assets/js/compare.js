// Job Compare logic: normalise pay, score jobs on the user's priorities, find the same job posted on several sites. Pure.
import { parseSalary } from './salary.js';

const STOP = new Set(['the', 'a', 'an', 'and', 'of', 'for', 'to', 'in', 'at', 'with', '-', '–', 'inc', 'inc.', 'llc', 'ltd', 'ltd.', 'pvt', 'private', 'limited', 'corp', 'corporation', 'co', 'sa', 'de', 'cv', 's.a.', 'remote', 'hybrid']);
const SYN = { sr: 'senior', 'sr.': 'senior', jr: 'junior', 'jr.': 'junior', mgr: 'manager', eng: 'engineer', engr: 'engineer', dev: 'developer', swe: 'software engineer', ii: '2', iii: '3', i: '1' };
export function tokens(s) {
  return String(s || '').toLowerCase().replace(/[(),/|·•:]/g, ' ').split(/\s+/).map(w => SYN[w] || w).join(' ').split(/\s+/).filter(w => w && !STOP.has(w));
}
export function similarity(a, b) {
  const A = new Set(tokens(a)), B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let n = 0; for (const x of A) if (B.has(x)) n++;
  return n / (A.size + B.size - n);
}
export function sameCompany(a, b) {
  const x = tokens(a).join(' '), y = tokens(b).join(' ');
  return !!x && !!y && (x === y || x.startsWith(y) || y.startsWith(x));
}

/** Groups tracker jobs that look like the same opening posted on different sites. */
export function findDuplicates(list) {
  const groups = [], used = new Set();
  for (let i = 0; i < list.length; i++) {
    if (used.has(i)) continue;
    const g = [list[i]];
    for (let k = i + 1; k < list.length; k++) {
      if (used.has(k)) continue;
      if (sameCompany(list[i].company, list[k].company) && similarity(list[i].title, list[k].title) >= 0.6) { g.push(list[k]); used.add(k); }
    }
    if (g.length > 1) { used.add(i); groups.push(summarise(g)); }
  }
  return groups;
}
function summarise(g) {
  const dated = g.map(j => ({ j, d: j.postedAt || j.createdAt })).filter(x => x.d).sort((a, b) => new Date(a.d) - new Date(b.d));
  const pays = g.map(j => ({ j, s: parseSalary(j.salaryText || '', j.country) })).filter(x => x.s);
  const mids = pays.map(p => p.s.annualMid);
  return {
    jobs: g,
    sources: [...new Set(g.map(j => j.source || 'Unknown'))],
    earliest: dated[0]?.j || null,
    payDiffers: mids.length > 1 && Math.max(...mids) > Math.min(...mids) * 1.05,
    best: pays.sort((a, b) => b.s.annualMid - a.s.annualMid)[0]?.j || null,
    direct: g.find(j => /careers|company|direct|greenhouse|lever|ashby|workday/i.test((j.source || '') + ' ' + (j.url || ''))) || null,
  };
}

export const DIMENSIONS = {
  pay: { name: 'Pay', desc: 'Middle of the pay range' },
  fit: { name: 'Fit', desc: 'Your resume match %' },
  commute: { name: 'Commute', desc: 'Shorter is better; remote counts as none' },
  remote: { name: 'Flexibility', desc: 'Remote > hybrid > on-site' },
  safety: { name: 'Safety', desc: 'Low ghost/scam risk' },
};

/** jobs: [{..., salary (parsed), matchScore, commuteMin, workType, ghostScore, scamScore}], weights: {pay..safety: 0-5} */
export function scoreJobs(list, weights) {
  const mids = list.map(j => j.salary?.annualMid || 0);
  const top = Math.max(...mids, 0);
  const rows = list.map(j => {
    const work = (j.workType || '').toLowerCase();
    const s = {
      pay: j.salary && top ? Math.round(j.salary.annualMid / top * 100) : null,
      fit: j.matchScore ?? null,
      commute: work === 'remote' ? 100 : j.commuteMin != null && j.commuteMin !== '' ? Math.max(0, Math.round(100 - (+j.commuteMin / 90) * 100)) : null,
      remote: work === 'remote' ? 100 : work === 'hybrid' ? 60 : work === 'on-site' ? 20 : null,
      safety: j.ghostScore != null ? 100 - Math.max(j.ghostScore, j.scamScore || 0) : null,
    };
    let num = 0, den = 0;
    for (const [k, w] of Object.entries(weights)) if (w > 0 && s[k] != null) { num += s[k] * w; den += w; }
    return { id: j.id, parts: s, total: den ? Math.round(num / den) : null, known: Object.values(s).filter(v => v != null).length };
  });
  const ranked = rows.filter(r => r.total != null).sort((a, b) => b.total - a.total);
  return { rows, bestId: ranked[0]?.id || null, close: ranked.length > 1 && ranked[0].total - ranked[1].total < 5 };
}

/** hourly ↔ yearly ↔ monthly with a chosen week. */
export function convertPay(amount, from, hoursPerWeek = 40, weeks = 52) {
  const a = +amount || 0;
  const yearly = from === 'hour' ? a * hoursPerWeek * weeks : from === 'month' ? a * 12 : from === 'week' ? a * weeks : a;
  return { yearly, monthly: yearly / 12, weekly: yearly / weeks, hourly: yearly / (hoursPerWeek * weeks) };
}
