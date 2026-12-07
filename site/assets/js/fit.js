// Fit score (no AI): how well a resume fits a job, with each part shown. Plus the user's dealbreakers.
// Weights follow the approach popularised by open-source job agents: skills matter most, then experience and role.
import { extractKeywords, norm } from './keywords.js';
import { roleKey } from './roles.js';
import { km } from './geo.js';

export const WEIGHTS = { skills: 0.5, experience: 0.25, role: 0.25 };

export function band(score) {
  if (score == null) return { id: 'unknown', label: 'Add your resume to see fit', color: 'gray' };
  if (score >= 75) return { id: 'strong', label: 'Strong fit — apply', color: 'green' };
  if (score >= 55) return { id: 'good', label: 'Good fit', color: 'green' };
  if (score >= 35) return { id: 'stretch', label: 'Stretch', color: 'amber' };
  return { id: 'weak', label: 'Weak fit', color: 'red' };
}

/** Read a resume once: its skills, years of experience and the roles it has held. */
export function resumeProfile(text, targetTitles = []) {
  const t = String(text || '');
  const skills = new Set(extractKeywords(t).skills.map(s => s.term));
  let years = +((norm(t).match(/(\d{1,2})\s*\+?\s*(?:years|yrs|años)/) || [])[1] || 0) || null;
  if (!years) {
    const ys = (t.match(/\b(19[89]\d|20[0-3]\d)\b/g) || []).map(Number);
    const now = new Date().getFullYear();
    if (ys.length >= 2) years = Math.max(0, Math.min(40, (/present|current|actual/i.test(t) ? now : Math.max(...ys)) - Math.min(...ys)));
  }
  const roles = new Set([...targetTitles].filter(Boolean).map(x => roleKey(x).key));
  return { skills, years, roles, hasText: t.trim().length > 100, text: norm(t) };
}

/** job: { skills: [term], years, title } */
export function fitScore(profile, job) {
  if (!profile?.hasText) return { score: null, parts: {}, band: band(null), matched: [], missing: [] };
  const js = (job.skills || job.sk || []).map(s => s.term || s);
  const matched = js.filter(s => profile.skills.has(s)), missing = js.filter(s => !profile.skills.has(s));
  const parts = {};
  if (js.length >= 2) parts.skills = Math.round(matched.length / js.length * 100);
  const req = job.years ?? job.y;
  if (req && profile.years != null) parts.experience = profile.years >= req ? 100 : Math.max(0, Math.round(100 - (req - profile.years) * 25));
  if (profile.roles.size) {
    const { key } = roleKey(job.title || job.t);
    const words = new Set(key.split(' '));
    let best = 20;
    for (const r of profile.roles) {
      if (r === key) { best = 100; break; }
      const rw = r.split(' '); const ov = rw.filter(w => words.has(w)).length / Math.max(rw.length, words.size);
      best = Math.max(best, Math.round(20 + ov * 70));
    }
    parts.role = best;
  } else if (profile.text) {
    // no target roles given: does the resume itself mention this kind of role?
    const { key } = roleKey(job.title || job.t);
    if (key) {
      const GENERIC = new Set(['engineer', 'manager', 'specialist', 'associate', 'analyst', 'representative', 'officer', 'executive', 'and', 'of']);
      const ws = key.split(' '), core = ws.filter(w => !GENERIC.has(w));
      parts.role = profile.text.includes(' ' + key + ' ') ? 100
        : Math.round(20 + 60 * (core.length ? core.filter(w => profile.text.includes(' ' + w)).length / core.length : 0));
    }
  }
  let num = 0, den = 0;
  for (const [k, w] of Object.entries(WEIGHTS)) if (parts[k] != null) { num += parts[k] * w; den += w; }
  const score = den ? Math.round(num / den) : null;
  return { score, parts, band: band(score), matched, missing };
}

/** prefs: { minPay, currency, workTypes:['remote','onsite'], needSponsorship, notCitizen, noAgencies, maxKm, home:{lat,lng}, excludeCompanies:'', excludeWords:'' } */
export function dealbreakers(job, prefs = {}) {
  const out = [];
  const title = String(job.title || job.t || ''), company = String(job.company || job.c || '');
  const flags = new Set(job.f || Object.entries(job.flags || {}).filter(([, v]) => v).map(([k]) => k));
  const sal = job.sal || job.salary;
  if (prefs.minPay && sal?.annualMid && sal.currency === prefs.currency) {
    const f = sal.min || sal.max ? sal.annualMid / (((sal.min || sal.max) + (sal.max || sal.min)) / 2) : 1;
    if ((sal.max || sal.min || 0) * f < prefs.minPay) out.push('Pay below your minimum');
  }
  if (prefs.needSponsorship && flags.has('sponsorshipNo')) out.push('No visa sponsorship');
  if (prefs.notCitizen && flags.has('citizenship')) out.push('Citizenship or clearance required');
  if (prefs.noAgencies && flags.has('agency')) out.push('Recruitment agency');
  const remote = !!(job.rm || job.remote);
  if (prefs.workTypes?.length && !prefs.workTypes.includes(remote ? 'remote' : 'onsite')) out.push(remote ? 'Remote (you want on-site)' : 'Not remote');
  if (prefs.maxKm && !remote && prefs.home?.lat != null) {
    const d = km(prefs.home, { lat: job.la ?? job.lat, lng: job.lo ?? job.lng });
    if (d != null && d > prefs.maxKm) out.push(`More than ${prefs.maxKm} km away`);
  }
  const list = s => String(s || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  if (list(prefs.excludeCompanies).some(c => company.toLowerCase().includes(c))) out.push('Company you excluded');
  const ew = list(prefs.excludeWords).find(w => title.toLowerCase().includes(w)); if (ew) out.push(`Title has "${ew}"`);
  return out;
}
