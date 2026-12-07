// Shared helpers for the job collector. Node 20+ (built-in fetch). No npm packages.
import { parseLocation } from '../site/assets/js/geo.js';
import { parseSalary } from '../site/assets/js/salary.js';
import { extractKeywords } from '../site/assets/js/keywords.js';

export const UA = 'LupaJobBot/1.0 (+https://lupajob.com/about; free job search for seekers)';
export const sleep = ms => new Promise(r => setTimeout(r, ms));

/** fetch JSON with timeout, one retry on network errors / 5xx / 429. */
export async function getJSON(url, { method = 'GET', body = null, headers = {}, timeout = 20000, text = false, retries = 1, backoff = 3000 } = {}) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
    try {
      const res = await fetch(url, { method, body: body ? JSON.stringify(body) : null, signal: ctl.signal,
        headers: { 'user-agent': UA, accept: text ? '*/*' : 'application/json', ...(body ? { 'content-type': 'application/json' } : {}), ...headers } });
      clearTimeout(t);
      if (res.status === 429 || res.status >= 500) { if (attempt < retries) { await sleep(backoff * (attempt + 1)); continue; } }
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} for ${url}`), { status: res.status });
      return text ? await res.text() : await res.json();
    } catch (e) {
      clearTimeout(t);
      if (attempt >= retries || e.status) throw e;
      await sleep(1500);
    }
  }
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
export function stripHtml(html) {
  let s = String(html || '');
  // Greenhouse escapes its HTML once
  if (/&lt;\w/.test(s)) s = s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ENT[k]);
  return s.replace(/<(br|\/p|\/li|\/h\d|\/div)[^>]*>/gi, '\n').replace(/<li[^>]*>/gi, '\n- ').replace(/<[^>]+>/g, ' ')
    .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (m, k) => k[0] === '#' ? String.fromCodePoint(k[1] === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1)) : (ENT[k] ?? m))
    .replace(/[ \t ]+/g, ' ').replace(/\n\s*\n\s*/g, '\n').trim();
}

const ANNUAL = { year: 1, yearly: 1, annual: 1, '1 year': 1, month: 12, monthly: 12, '1 month': 12, week: 52, weekly: 52, '1 week': 52, day: 260, daily: 260, hour: 2080, hourly: 2080, '1 hour': 2080 };
/** Structured salary from a feed → our salary object (same shape as parseSalary). */
export function structuredSalary(min, max, currency, interval, country) {
  min = +min || 0; max = +max || min; if (!min && !max) return null;
  const f = ANNUAL[String(interval || 'year').toLowerCase().replace(/^per[_ ]/, '')] || 1;
  const cur = (currency || { US: 'USD', CA: 'CAD', IN: 'INR', MX: 'MXN' }[country] || 'USD').toUpperCase();
  return { min, max, period: { 1: 'year', 12: 'month', 52: 'week', 260: 'day', 2080: 'hour' }[f], currency: cur,
    annualMin: min * f, annualMax: max * f, annualMid: (min + max) / 2 * f, monthlyMid: (min + max) / 2 * f / 12, text: null, posted: true };
}

const MAX_DESC = 1200;
/**
 * Build our normalised job record. `raw` fields:
 * { source, sourceId, company, title, url, location (text), locations? [text], remote?, country?, postedAt, description (text or html), salary?, department?, type? }
 */
export function normalise(raw, hintCountry) {
  const locTexts = (raw.locations && raw.locations.length ? raw.locations : [raw.location || '']).flatMap(l => String(l).split(/\s*(?:;|\||\/| or | and )\s*/i)).filter(Boolean);
  const locs = locTexts.map(l => parseLocation(l, raw.country || hintCountry)).filter(l => l.country || l.city || l.remote);
  // if the feed tells us the country, the city we show must be in that country
  const want = raw.country || hintCountry || null;
  const inWant = l => !want || l.country === want;
  const primary = locs.find(l => l.lat != null && inWant(l)) || locs.find(l => l.country && inWant(l)) || (want ? null : locs.find(l => l.lat != null) || locs[0])
    || { ...(locs.find(inWant) || parseLocation(raw.location || '', want)), city: null, region: null, lat: null, lng: null };
  const country = raw.country || primary.country || hintCountry || null;
  const desc = stripHtml(raw.description);
  const remote = !!(raw.remote || locs.some(l => l.remote) || /\b(fully remote|100% remote|remote-first)\b/i.test(desc.slice(0, 600)));
  let salary = raw.salary || null;
  if (!salary) { const p = parseSalary(raw.salaryText || desc, country || 'US'); if (p) salary = { ...p, posted: true }; }
  if (salary && (!salary.annualMid || salary.annualMid < 1000)) salary = null;
  const kw = extractKeywords(raw.title + '\n' + desc);
  const posted = raw.postedAt ? new Date(raw.postedAt) : null;
  return {
    id: `${raw.source}:${raw.sourceId}`,
    title: String(raw.title || '').trim(),
    company: String(raw.company || '').trim(),
    url: raw.url,
    source: raw.source,
    country,
    city: primary.city, region: primary.region, lat: primary.lat ?? (raw.lat != null ? +raw.lat : null), lng: primary.lng ?? (raw.lng != null ? +raw.lng : null),
    locationText: locTexts.join(' · ').slice(0, 160),
    extraCities: locs.filter(l => l.city && l.city !== primary.city && l.country === country).map(l => ({ city: l.city, lat: l.lat, lng: l.lng, country: l.country })).slice(0, 6),
    remote,
    postedAt: posted && !isNaN(posted) ? posted.toISOString().slice(0, 10) : null,
    dept: raw.department || null,
    type: raw.type || null,
    salary: salary ? { min: Math.round(salary.min), max: Math.round(salary.max), period: salary.period, currency: salary.currency, annualMid: Math.round(salary.annualMid), posted: true } : null,
    skills: kw.skills.slice(0, 25).map(s => s.term || s),
    years: kw.yearsRequired ?? null,
    snippet: desc.slice(0, MAX_DESC),
    flags: {
      sponsorshipNo: /\b(no|not|unable to|cannot|will not)\b[^.]{0,40}\b(visa )?sponsor/i.test(desc),
      citizenship: /\b(u\.?s\.? citizen(ship)?|must be a (us|u\.s\.) citizen|security clearance|canadian citizen|permanent resident)\b/i.test(desc),
      agency: /\b(our client|on behalf of (our|a) client|staffing agency|recruitment agency)\b/i.test(desc),
    },
  };
}

/** Same job listed twice (e.g. on the employer feed and an aggregator) → keep one. */
export function dedupe(jobs) {
  const key = j => [j.company, j.title, j.city || (j.remote ? 'remote' : '')].map(s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')).join('|');
  const seen = new Map();
  const rank = s => /adzuna|jooble|freehire/.test(s) ? 1 : 0; // prefer the employer's own feed
  for (const j of jobs) {
    const k = key(j), prev = seen.get(k);
    if (!prev) { seen.set(k, { ...j, alsoOn: [] }); continue; }
    const [keep, drop] = rank(prev.source) <= rank(j.source) ? [prev, j] : [{ ...j, alsoOn: prev.alsoOn }, prev];
    keep.alsoOn = [...new Set([...(keep.alsoOn || []), drop.source])];
    if (!keep.salary && drop.salary) keep.salary = drop.salary;
    if (drop.postedAt && (!keep.postedAt || drop.postedAt < keep.postedAt)) keep.firstSeen = drop.postedAt;
    seen.set(k, keep);
  }
  return [...seen.values()];
}
