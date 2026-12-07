import { esc } from './core.js';
import { sevColor, riskColor } from './ghost.js';
import { formatRange } from './salary.js';

export const SAMPLES = {
  ghost: `Senior Data Analyst – Remote
Fast-paced team, competitive pay. We are always looking for great people to join our talent community for future opportunities.
Posted 94 days ago · Reposted · 1,200 applicants`,
  scam: `Hi! Your resume was selected for a remote assistant role, $45/hr. Reply on Telegram to start. A $120 equipment fee is refunded after day 1. Questions: hr.jobs22@gmail.com`,
  real: `Data Analyst at Northwind Traders
Posted 5 days ago · Salary: $78,000 - $92,000 per year · Hybrid, Seattle
You will build dashboards in Power BI, write SQL against our Snowflake warehouse, partner with finance and operations, present insights to leadership weekly, own data quality checks and mentor two junior analysts. Requirements: 3+ years of SQL, Python or R, BI tools and strong communication. Benefits: health, dental, 401k match, 20 days PTO.`,
};

export function resultHTML(r) {
  const label = r.kind === 'scam' ? 'Scam risk' : 'Ghost job risk';
  const col = riskColor(r.top);
  const flags = r.flags.map(f => `<li><span class="dot" style="background:${sevColor(f.sev)}"></span>
      <span><strong>${esc(f.title)}</strong> <span class="muted">${esc(f.detail)}</span></span></li>`).join('');
  return `
    <div class="row between" style="align-items:flex-end">
      <div class="stack" style="gap:2px">
        <span class="small muted" style="font-weight:600">${label}</span>
        <span style="font-size:22px;font-weight:700;color:${col}">${esc(r.verdict)}</span>
      </div>
      <span class="score-big">${r.top}<span style="font-size:18px;font-weight:500" class="muted">/100</span></span>
    </div>
    <div class="bar" role="img" aria-label="${label} ${r.top} out of 100"><span style="width:${r.top}%;background:${col}"></span></div>
    <div class="row small">
      <span class="chip">Ghost ${r.ghost}</span><span class="chip">Scam ${r.scam}</span>
      ${r.salary ? `<span class="chip">Pay: ${esc(formatRange(r.salary))}</span>` : ''}
    </div>
    <ul class="flags">${flags}</ul>`;
}

export function shareCard(r, brand) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 1200, 630); grd.addColorStop(0, '#DDE7EF'); grd.addColorStop(1, '#E9E1D2');
  g.fillStyle = grd; g.fillRect(0, 0, 1200, 630);
  g.fillStyle = 'rgba(255,255,255,.55)'; roundRect(g, 60, 60, 1080, 510, 36); g.fill();
  g.fillStyle = '#15181C'; g.font = '700 40px Inter, Arial'; g.fillText(brand + ' · Ghost & Scam Check', 110, 140);
  g.fillStyle = riskColor(r.top); g.font = '700 120px Inter, Arial'; g.fillText(r.top + '/100', 110, 290);
  g.font = '700 46px Inter, Arial'; g.fillText(r.verdict, 110, 360);
  g.fillStyle = '#2B3138'; g.font = '500 30px Inter, Arial';
  r.flags.filter(f => f.sev !== 'good').slice(0, 3).forEach((f, i) => g.fillText('• ' + f.title, 110, 430 + i * 44));
  g.font = '500 24px Inter, Arial'; g.fillText('Free, no sign-in. Check any job post before you apply.', 110, 545);
  return new Promise(res => c.toBlob(res, 'image/png'));
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
