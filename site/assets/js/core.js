// Shared chrome, storage and helpers. Everything runs in the browser.
export const BRAND = 'LupaJob';
export const TAGLINE = 'A closer look at every job.';

export const TOOLS = [
  { id: 'jobs', name: 'Jobs Near You', group: 'Applications', desc: 'Real openings from employers\' own career sites, nearest first, with pay ranges and your fit score.' },
  { id: 'salaries', name: 'Salary Explorer', group: 'Money', desc: 'Typical pay by role and city from posted salaries, plus anonymous shares.' },
  { id: 'ghost-check', name: 'Ghost & Scam Check', group: 'Safety', desc: 'Risk score for any job post or recruiter message, with every red flag explained.' },
  { id: 'resume-match', name: 'Resume ↔ Job Match', group: 'Resume', desc: 'Match %, missing skills and keywords, and where to add them.' },
  { id: 'tracker', name: 'Application Tracker', group: 'Applications', desc: 'One board for every site, with follow-up reminders and reply rates.' },
  { id: 'answer-bank', name: 'Answer Bank', group: 'Applications', desc: 'Save your standard answers once. Copy any of them in one click.' },
  { id: 'ai-cliche', name: 'AI-Cliché Checker', group: 'Resume', desc: 'Flags overused AI phrases, weak verbs and bullets with no numbers.' },
  { id: 'ats-test', name: 'ATS Readability Test', group: 'Resume', desc: 'See the plain text a hiring system pulls from your PDF.' },
  { id: 'resume-builder', name: 'Resume Builder', group: 'Resume', desc: 'ATS-safe templates. PDF and Word download, no watermark.' },
  { id: 'cover-letter', name: 'Cover Letter Builder', group: 'Resume', desc: 'Templates that pull keywords from your job match.' },
  { id: 'follow-up', name: 'Follow-up Kit', group: 'Applications', desc: 'Emails for after applying, after interviews, after silence and offers.' },
  { id: 'reply-reader', name: 'Reply Reader', group: 'Applications', desc: 'Paste an employer reply. We suggest the next step and update your tracker.' },
  { id: 'job-compare', name: 'Job Compare', group: 'Money', desc: 'Compare jobs side by side: pay, fit, risk and commute. Spots duplicates.' },
  { id: 'ctc-calculator', name: 'CTC → Take-home (India)', group: 'Money', desc: 'Turn an Indian CTC offer into estimated monthly in-hand pay.' },
];
const GROUP_CLASS = { Safety: 'group-safety', Resume: 'group-resume', Applications: 'group-apps', Money: 'group-money' };
export const groupClass = g => GROUP_CLASS[g] || '';

export const COUNTRIES = {
  US: { name: 'United States', currency: 'USD', symbol: '$', locale: 'en-US' },
  CA: { name: 'Canada', currency: 'CAD', symbol: 'C$', locale: 'en-CA' },
  IN: { name: 'India', currency: 'INR', symbol: '₹', locale: 'en-IN' },
  MX: { name: 'Mexico', currency: 'MXN', symbol: 'MX$', locale: 'es-MX' },
};

/* ---------- storage ---------- */
const NS = 'lj.';
export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(NS + key); return v == null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(NS + key, JSON.stringify(value)); return true; }
    catch { toast('Could not save — browser storage is full or blocked.'); return false; }
  },
  remove(key) { try { localStorage.removeItem(NS + key); } catch {} },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith(NS)).map(k => k.slice(NS.length)); } catch { return []; } },
};

export const settings = {
  get() { return Object.assign({ country: 'US', lastBackup: null }, store.get('settings', {})); },
  set(patch) { const s = Object.assign(settings.get(), patch); store.set('settings', s); return s; },
};

/* ---------- jobs (shared by tracker, compare, reply reader, follow-up) ---------- */
export const STATUSES = [
  { id: 'saved', name: 'Saved', color: '#5B636D' },
  { id: 'applied', name: 'Applied', color: '#1F5FA8' },
  { id: 'interview', name: 'Interview', color: '#2F7D4F' },
  { id: 'offer', name: 'Offer', color: '#0F6E6A' },
  { id: 'closed', name: 'Closed', color: '#B42318' },
];
export const jobs = {
  all() { return store.get('jobs', []); },
  get(id) { return jobs.all().find(j => j.id === id); },
  saveAll(list) { return store.set('jobs', list); },
  add(job) {
    const now = new Date().toISOString();
    const j = Object.assign({ id: uid(), status: 'saved', createdAt: now, statusAt: now, followUps: [], notes: '' }, job);
    const list = jobs.all(); list.unshift(j); jobs.saveAll(list); return j;
  },
  update(id, patch) {
    const list = jobs.all(); const i = list.findIndex(j => j.id === id); if (i < 0) return null;
    if (patch.status && patch.status !== list[i].status) {
      patch.statusAt = new Date().toISOString();
      if (patch.status === 'applied' && !list[i].appliedAt) patch.appliedAt = patch.statusAt;
    }
    list[i] = Object.assign({}, list[i], patch); jobs.saveAll(list); return list[i];
  },
  remove(id) { jobs.saveAll(jobs.all().filter(j => j.id !== id)); },
};

/* ---------- helpers ---------- */
export function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
export function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
export function daysSince(iso) { if (!iso) return null; return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000); }
export function fmtDate(iso) { if (!iso) return ''; return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
export function $(sel, root = document) { return root.querySelector(sel); }
export function $$(sel, root = document) { return [...root.querySelectorAll(sel)]; }
export function qs(name) { return new URLSearchParams(location.search).get(name); }

export async function copy(text, msg = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(msg); } catch { toast('Copy failed — select and copy manually'); }
    ta.remove();
  }
}
export function download(filename, content, mime = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
let toastTimer;
export function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}
const scriptCache = {};
export function loadScript(src) {
  if (!scriptCache[src]) scriptCache[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src));
    document.head.appendChild(s);
  });
  return scriptCache[src];
}
export function mailto(to, subject, body) {
  return 'mailto:' + encodeURIComponent(to || '') + '?subject=' + encodeURIComponent(subject || '') + '&body=' + encodeURIComponent(body || '');
}
export async function readFileText(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) { const { extractPdf } = await import('./pdftext.js'); return (await extractPdf(file)).text; }
  if (name.endsWith('.docx')) {
    await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js');
    const res = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return res.value;
  }
  return await file.text();
}
export function setupDropzone(zone, input, onFile) {
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('over'); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); });
  input.addEventListener('change', () => { if (input.files[0]) onFile(input.files[0]); input.value = ''; });
}

/* ---------- chrome ---------- */
const LOGO = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6"/></svg>`;

export function renderChrome(current) {
  const base = document.body.dataset.base || '';
  const back = document.createElement('div'); back.className = 'backdrop'; back.setAttribute('aria-hidden', 'true');
  back.innerHTML = '<i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i><i class="b5"></i>';
  document.body.prepend(back);
  const s = settings.get();
  const header = document.getElementById('site-header');
  if (header) {
    header.className = 'site-header glass';
    header.innerHTML = `
      <a class="brand" href="${base}index.html"><span class="brand-mark">${LOGO}</span>${BRAND}</a>
      <nav class="nav" aria-label="Main">
        <a href="${base}tools/jobs.html" ${current === 'jobs' ? 'aria-current="page"' : ''}>Jobs</a>
        <a href="${base}index.html#tools">All tools</a>
        <a href="${base}tools/ghost-check.html" ${current === 'ghost-check' ? 'aria-current="page"' : ''}>Ghost Check</a>
        <a href="${base}tools/tracker.html" ${current === 'tracker' ? 'aria-current="page"' : ''}>Tracker</a>
        <a href="${base}tools/job-compare.html" ${current === 'job-compare' ? 'aria-current="page"' : ''}>Compare</a>
        <a href="${base}index.html#privacy">Privacy</a>
      </nav>
      <div class="header-tools">
        <label class="sr-only" for="country-select">Country</label>
        <select id="country-select" style="width:auto;min-height:40px;padding:6px 10px" title="Country for salary and rules">
          ${Object.entries(COUNTRIES).map(([k, c]) => `<option value="${k}" ${k === s.country ? 'selected' : ''}>${k}</option>`).join('')}
        </select>
        <button class="btn" id="open-palette" type="button" aria-label="Search tools">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <span>Search</span><span class="kbd">⌘K</span>
        </button>
      </div>`;
    header.querySelector('#country-select').addEventListener('change', e => {
      settings.set({ country: e.target.value });
      document.dispatchEvent(new CustomEvent('countrychange', { detail: e.target.value }));
      toast('Country set to ' + COUNTRIES[e.target.value].name);
    });
  }
  const footer = document.getElementById('site-footer');
  if (footer) {
    footer.className = 'site-footer glass';
    footer.innerHTML = `<span>${BRAND} · free tools for job seekers · no sign-in</span><span>Your data stays in this browser</span>`;
  }
  setupPalette(base);
}

function setupPalette(base) {
  const dlg = document.createElement('dialog'); dlg.id = 'palette'; dlg.setAttribute('aria-label', 'Search tools');
  dlg.innerHTML = `<div class="dialog-body"><input type="search" id="palette-q" placeholder="Search tools…" aria-label="Search tools" autocomplete="off"><ul class="palette-list" id="palette-list"></ul></div>`;
  document.body.appendChild(dlg);
  const q = dlg.querySelector('#palette-q'), list = dlg.querySelector('#palette-list');
  let active = 0;
  const render = () => {
    const term = q.value.trim().toLowerCase();
    const items = TOOLS.filter(t => !term || (t.name + ' ' + t.desc + ' ' + t.group).toLowerCase().includes(term));
    active = Math.min(active, Math.max(items.length - 1, 0));
    list.innerHTML = items.map((t, i) => `<li><a href="${base}tools/${t.id}.html" class="${i === active ? 'active' : ''}"><span>${esc(t.name)}</span><span class="small ${groupClass(t.group)}">${t.group}</span></a></li>`).join('') || '<li class="muted small" style="padding:10px">No tools match.</li>';
  };
  const open = () => { q.value = ''; active = 0; render(); dlg.showModal(); q.focus(); };
  document.getElementById('open-palette')?.addEventListener('click', open);
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : open(); }
  });
  q.addEventListener('input', () => { active = 0; render(); });
  q.addEventListener('keydown', e => {
    const links = [...list.querySelectorAll('a')];
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, links.length - 1); render(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); render(); }
    if (e.key === 'Enter' && links[active]) { location.href = links[active].href; }
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}

/* ---------- job picker used by several tools ---------- */
export function jobOptions(selectedId) {
  const list = jobs.all();
  if (!list.length) return '<option value="">No jobs in your tracker yet</option>';
  return '<option value="">Choose a job from your tracker…</option>' + list.map(j =>
    `<option value="${j.id}" ${j.id === selectedId ? 'selected' : ''}>${esc(j.title || 'Untitled')} · ${esc(j.company || '—')}</option>`).join('');
}

/* Print a standalone HTML fragment (used for "Download PDF" via the browser's Save as PDF). */
export function printHTML(bodyHTML, title = 'Document', css = '') {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const d = f.contentDocument;
  d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
    <style>@page{size:auto;margin:18mm}body{margin:0;font:11pt/1.55 Inter,Arial,sans-serif;color:#15181C}p{margin:0 0 11pt}${css}</style></head><body>${bodyHTML}</body></html>`); d.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 2000); }, 400);
}
