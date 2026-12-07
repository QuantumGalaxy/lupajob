// Cloudflare Pages Function: anonymous salary sharing.  POST /api/salary  ·  GET /api/salary?country=IN&role=data+analyst
// Free tier: Pages Functions (100k requests/day) + D1 (5 GB). Bind the D1 database as "DB" and set the secret "SALT".
import { roleKey } from '../../site/assets/js/roles.js';

const MIN_GROUP = 5; // never show a group smaller than this (k-anonymity)
const BOUNDS = { US: [15000, 1500000, 'USD'], CA: [15000, 1500000, 'CAD'], IN: [100000, 50000000, 'INR'], MX: [50000, 15000000, 'MXN'] };
const PER = { year: 1, month: 12, hour: 2080 };
const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...extra } });
const clean = (s, n = 60) => String(s || '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

async function hash(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}
function q(sorted, p) { const i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo)); }
function stats(values) { const v = values.slice().sort((a, b) => a - b); return { p25: q(v, .25), p50: q(v, .5), p75: q(v, .75), n: v.length }; }

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'Salary sharing is not switched on yet.' }, 503);
  let b; try { b = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const country = String(b.country || '').toUpperCase();
  if (!BOUNDS[country]) return json({ error: 'Country must be US, CA, IN or MX' }, 400);
  if (b.website) return json({ ok: true }); // honeypot field: bots fill it, people don't see it
  const title = clean(b.title, 80); if (title.length < 2) return json({ error: 'Add your job title' }, 400);
  const { key, level } = roleKey(title); if (!key) return json({ error: 'Add your job title' }, 400);
  const annual = Math.round((+b.amount || 0) * (PER[b.period] || 1));
  const [lo, hi] = BOUNDS[country];
  if (!(annual >= lo && annual <= hi)) return json({ error: 'That amount looks out of range — check the number and the period.' }, 400);
  const ip = request.headers.get('cf-connecting-ip') || '0';
  const today = new Date().toISOString().slice(0, 10);
  const ipHash = await hash((env.SALT || 'change-me') + ip + today.slice(0, 7));
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM shares WHERE ip_hash = ? AND created >= ?').bind(ipHash, today.slice(0, 7) + '-01').first();
  if (n >= 3) return json({ error: 'Thanks — you have already shared 3 salaries this month.' }, 429);
  await env.DB.prepare('INSERT INTO shares (created, country, role_key, level, city, company, years, annual, kind, work, ip_hash) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .bind(today, country, key, ['intern', 'entry', 'mid', 'senior', 'lead'].includes(b.level) ? b.level : level, clean(b.city, 40) || null, clean(b.company, 60) || null,
      Math.max(0, Math.min(50, parseInt(b.years) || 0)) || null, annual, ['base', 'ctc', 'total'].includes(b.kind) ? b.kind : 'base', ['onsite', 'hybrid', 'remote'].includes(b.work) ? b.work : null, ipHash).run();
  return json({ ok: true, role: key, level });
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'Salary sharing is not switched on yet.' }, 503);
  const u = new URL(request.url);
  const country = String(u.searchParams.get('country') || '').toUpperCase();
  if (!BOUNDS[country]) return json({ error: 'country required' }, 400);
  const role = u.searchParams.get('role');
  if (!role) { // list roles with enough shares
    const { results } = await env.DB.prepare('SELECT role_key AS role, COUNT(*) AS n FROM shares WHERE country = ? GROUP BY role_key HAVING n >= ? ORDER BY n DESC LIMIT 300').bind(country, MIN_GROUP).all();
    return json({ country, roles: results }, 200, { 'cache-control': 'public, max-age=3600' });
  }
  const { key } = roleKey(role);
  const { results } = await env.DB.prepare('SELECT level, city, company, annual, kind FROM shares WHERE country = ? AND role_key = ? LIMIT 5000').bind(country, key).all();
  const group = (f) => { const m = {}; for (const r of results) { const k = f(r); if (k) (m[k] ||= []).push(r.annual); } return Object.fromEntries(Object.entries(m).filter(([, v]) => v.length >= MIN_GROUP).map(([k, v]) => [k, stats(v)])); };
  return json({
    country, role: key, n: results.length >= MIN_GROUP ? results.length : 0,
    all: results.length >= MIN_GROUP ? stats(results.map(r => r.annual)) : null,
    byLevel: group(r => r.level), byCity: group(r => r.city), byCompany: group(r => r.company),
  }, 200, { 'cache-control': 'public, max-age=900' });
}
