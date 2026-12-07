#!/usr/bin/env node
// LupaJob job collector. Run daily by GitHub Actions (free for public repos):  node collector/run.mjs
// Reads collector/companies.json, pulls public employer feeds + optional free aggregator APIs,
// and writes static JSON into site/data/ for the website to read. No database, no server.
//
// Options:  --only=greenhouse,lever   --country=IN   --fixtures (offline test using collector/fixtures)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCES } from './sources/ats.mjs';
import { AGGREGATORS } from './sources/aggregators.mjs';
import { normalise, dedupe, sleep } from './lib.mjs';
import { buildEstimates } from '../site/assets/js/estimates.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(ROOT, '..', 'site', 'data');
const COUNTRIES = ['US', 'CA', 'IN', 'MX'];
const MAX_AGE_DAYS = 60;
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(',') : null;
const onlyCountry = args.country ? String(args.country).toUpperCase() : null;

async function readJSON(p, fallback) { try { return JSON.parse(await fs.readFile(p, 'utf8')); } catch { return fallback; } }
async function writeJSON(p, obj) { await fs.mkdir(path.dirname(p), { recursive: true }); await fs.writeFile(p, JSON.stringify(obj)); }

async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}

async function fromFixtures() {
  const dir = path.join(ROOT, 'fixtures'); const raws = []; const health = [];
  for (const f of await fs.readdir(dir)) {
    if (!f.endsWith('.json')) continue;
    const [src] = f.split('.'); let json = await readJSON(path.join(dir, f));
    let co = json._co || { token: 'fixture', name: 'Fixture Co' };
    if (Array.isArray(json)) { co = json.find(x => x._co)?._co || co; json = json.filter(x => !x._co); }
    const S = SOURCES[src] || AGGREGATORS[src];
    const got = src in AGGREGATORS ? S.map(json, co.country || 'US') : S.map(json, co, Date.parse('2026-12-07'));
    raws.push(...got.map(r => ({ r, hint: co.country }))); health.push({ ats: src, token: co.token, ok: true, count: got.length });
  }
  return { raws, health };
}

async function live(cfg) {
  const raws = []; const health = [];
  const cos = cfg.companies.filter(c => !only || only.includes(c.ats));
  const fast = cos.filter(c => c.ats !== 'workday');
  // Workday rate-limits cloud servers hard, so refresh one Workday employer per day (the rest keep their last good jobs)
  const wd = cos.filter(c => c.ats === 'workday');
  const day = Math.floor(Date.now() / 864e5);
  const slow = args.allworkday ? wd : wd.filter((c, i) => i % wd.length === day % wd.length);
  for (const c of wd) if (!slow.includes(c)) health.push({ ats: c.ats, token: c.token, name: c.name, ok: true, skipped: true, error: 'refreshed on another day' });
  const one = async co => {
    const t0 = Date.now();
    try {
      const got = await SOURCES[co.ats].fetch(co);
      raws.push(...got.map(r => ({ r, hint: co.country })));
      health.push({ ats: co.ats, token: co.token, name: co.name, ok: true, count: got.length, ms: Date.now() - t0 });
      console.log(`✓ ${co.ats}/${co.token}: ${got.length}`);
    } catch (e) {
      health.push({ ats: co.ats, token: co.token, name: co.name, ok: false, error: String(e.message).slice(0, 160) });
      console.log(`✗ ${co.ats}/${co.token}: ${e.message}`);
    }
    await sleep(co.ats === 'workday' ? 30000 : 300); // Workday shares one rate limit across all its customers
  };
  await pool(fast, 4, one);
  await pool(slow, 1, one); // Workday rate-limits parallel requests, so go one company at a time
  for (const [name, A] of Object.entries(AGGREGATORS)) {
    if (only && !only.includes(name)) continue;
    if (!A.enabled()) { health.push({ ats: name, ok: false, skipped: true, error: 'no API key set' }); continue; }
    for (const cc of COUNTRIES) {
      if (onlyCountry && cc !== onlyCountry) continue;
      try {
        const got = await A.fetch({ country: cc, ...(cfg.aggregators?.[cc] || {}) });
        raws.push(...got.map(r => ({ r, hint: cc }))); health.push({ ats: name, token: cc, ok: true, count: got.length });
        console.log(`✓ ${name}/${cc}: ${got.length}`);
      } catch (e) { health.push({ ats: name, token: cc, ok: false, error: String(e.message).slice(0, 160) }); console.log(`✗ ${name}/${cc}: ${e.message}`); }
    }
  }
  return { raws, health };
}

// compact row the browser loads for the list (descriptions live in separate files)
const row = (j, seenDays) => ({
  id: j.id, t: j.title, c: j.company, u: j.url, s: j.source, ci: j.city, r: j.region, la: j.lat, lo: j.lng,
  ec: j.extraCities?.length ? j.extraCities : undefined, lt: j.locationText, rm: j.remote ? 1 : undefined,
  p: j.postedAt, sd: seenDays || undefined, sal: j.salary || undefined, sk: j.skills, y: j.years ?? undefined,
  f: Object.entries(j.flags).filter(([, v]) => v).map(([k]) => k), ao: j.alsoOn?.length ? j.alsoOn : undefined,
  d: j.dept || undefined, ty: j.type || undefined,
});

async function main() {
  const cfg = await readJSON(path.join(ROOT, 'companies.json'), { companies: [] });
  const { raws, health } = args.fixtures ? await fromFixtures() : await live(cfg);
  const today = new Date().toISOString().slice(0, 10);
  const cutoff = Date.now() - MAX_AGE_DAYS * 864e5;
  let jobs = raws.map(({ r, hint }) => { try { return normalise(r, hint); } catch (e) { return null; } })
    .filter(j => j && j.title && j.url && (!j.postedAt || Date.parse(j.postedAt) >= cutoff));
  jobs = dedupe(jobs);

  // how long has each job been listed? (ghost-job signal) — remembered between runs in data/seen.json
  const seenPath = path.join(DATA, 'seen.json');
  const seen = args.fixtures ? {} : await readJSON(seenPath, {});
  for (const j of jobs) seen[j.id] = { f: seen[j.id]?.f || j.postedAt || today, l: today };
  for (const [id, v] of Object.entries(seen)) if (Date.parse(v.l) < Date.now() - 14 * 864e5) delete seen[id];
  const days = id => seen[id] ? Math.round((Date.now() - Date.parse(seen[id].f)) / 864e5) : undefined;

  // keep the last good jobs from any feed that failed or was skipped today (up to 10 days old)
  if (!args.fixtures) {
    const missing = health.filter(h => !h.ok || h.skipped).map(h => `${h.ats}:${h.ats === 'workday' ? h.token.split('/')[0] : h.token}`);
    const have = new Set(jobs.map(j => j.id));
    let kept = 0;
    for (const cc of COUNTRIES) {
      const prev = await readJSON(path.join(DATA, 'jobs', `${cc}.json`), null);
      const descs = {};
      for (const j of prev?.jobs || []) {
        if (have.has(j.id) || !missing.some(m => j.id.startsWith(m + '-') || j.id.startsWith(m + ':'))) continue;
        if (seen[j.id] && Date.parse(seen[j.id].l) < Date.now() - 10 * 864e5) continue;
        const reg = j.r || 'other';
        descs[reg] ||= await readJSON(path.join(DATA, 'jobs', cc, `desc-${reg}.json`), {});
        jobs.push({ id: j.id, title: j.t, company: j.c, url: j.u, source: j.s, country: cc, city: j.ci, region: j.r, lat: j.la, lng: j.lo,
          extraCities: j.ec || [], locationText: j.lt, remote: !!j.rm, postedAt: j.p, dept: j.d, type: j.ty, salary: j.sal || null,
          skills: j.sk || [], years: j.y ?? null, snippet: descs[reg][j.id] || '', flags: Object.fromEntries((j.f || []).map(k => [k, true])), alsoOn: j.ao || [] });
        have.add(j.id); kept++;
      }
    }
    if (kept) console.log(`Kept ${kept} jobs from feeds not refreshed today`);
  }

  const meta = { generatedAt: new Date().toISOString(), sample: !!args.fixtures, countries: {}, sources: health };
  for (const cc of COUNTRIES) {
    if (onlyCountry && cc !== onlyCountry) continue;
    const mine = jobs.filter(j => j.country === cc);
    const est = buildEstimates(mine, cc);
    await writeJSON(path.join(DATA, 'jobs', `${cc}.json`), { generatedAt: meta.generatedAt, country: cc, count: mine.length, jobs: mine.map(j => row(j, days(j.id))) });
    // descriptions split by region so the page fetches only what it opens
    await fs.rm(path.join(DATA, 'jobs', cc), { recursive: true, force: true }); // drop old region files
    const byRegion = {};
    for (const j of mine) (byRegion[j.region || 'other'] ||= {})[j.id] = j.snippet;
    for (const [reg, map] of Object.entries(byRegion)) await writeJSON(path.join(DATA, 'jobs', cc, `desc-${reg}.json`), map);
    await writeJSON(path.join(DATA, 'salary', `${cc}.json`), { generatedAt: meta.generatedAt, country: cc, roles: est });
    meta.countries[cc] = { jobs: mine.length, withSalary: mine.filter(j => j.salary).length, remote: mine.filter(j => j.remote).length, salaryRoles: Object.keys(est).length };
    console.log(`${cc}: ${mine.length} jobs, ${meta.countries[cc].withSalary} with pay, ${meta.countries[cc].salaryRoles} salary groups`);
  }
  const worldwide = jobs.filter(j => !j.country && j.remote);
  await writeJSON(path.join(DATA, 'jobs', 'REMOTE.json'), { generatedAt: meta.generatedAt, country: null, count: worldwide.length, jobs: worldwide.map(j => row(j, days(j.id))) });
  meta.countries.REMOTE = { jobs: worldwide.length };
  await writeJSON(path.join(DATA, 'meta.json'), meta);
  if (!args.fixtures) await writeJSON(seenPath, seen);
  const bad = health.filter(h => !h.ok && !h.skipped);
  console.log(`Done. ${jobs.length} jobs total. ${bad.length} feeds failed${bad.length ? ': ' + bad.map(b => b.ats + '/' + b.token).join(', ') : ''}`);
}

main().catch(e => { console.error(e); process.exit(1); });
