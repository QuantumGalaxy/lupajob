// Resume data model, ATS-safe HTML templates and .docx export.
export const EMPTY = {
  name: '', title: '', email: '', phone: '', location: '', links: '',
  summary: '',
  experience: [{ role: '', company: '', location: '', start: '', end: '', bullets: '' }],
  education: [{ degree: '', school: '', year: '', details: '' }],
  skills: '', projects: [{ name: '', link: '', bullets: '' }], certifications: '', languages: '',
};
export const SAMPLE = {
  name: 'Priya Sharma', title: 'Data Analyst', email: 'priya.sharma@email.com', phone: '+1 206 555 0142', location: 'Seattle, WA', links: 'linkedin.com/in/priyasharma · github.com/priyas',
  summary: 'Data analyst with 4 years of experience turning messy data into decisions. Built Power BI dashboards used by 40+ managers and automated reporting that saved 12 hours a week.',
  experience: [
    { role: 'Data Analyst', company: 'Contoso Retail', location: 'Seattle, WA', start: 'Mar 2022', end: 'Present', bullets: 'Built 15 Power BI dashboards for sales and inventory, used weekly by 40+ store managers\nAutomated monthly finance reporting in Python and SQL, saving 12 hours per week\nRan 6 pricing A/B tests that lifted basket size by 4%' },
    { role: 'Junior Analyst', company: 'Fabrikam', location: 'Bengaluru, India', start: 'Jul 2020', end: 'Feb 2022', bullets: 'Cleaned and modeled 2M+ customer records in SQL for churn analysis\nCreated Excel forecasting models used in quarterly budgeting' },
  ],
  education: [{ degree: 'B.Tech, Computer Science', school: 'VIT University', year: '2020', details: '' }],
  skills: 'SQL, Python (pandas), Power BI, Tableau, Excel, Snowflake, A/B testing, Forecasting, Stakeholder communication',
  projects: [{ name: 'Job market dashboard', link: 'github.com/priyas/jobs', bullets: 'Tracked 5,000 job posts to show salary trends by city' }],
  certifications: 'Microsoft PL-300 (Power BI Data Analyst)', languages: 'English, Hindi',
};

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lines = s => String(s || '').split('\n').map(x => x.replace(/^[-•*▪●]\s*/, '').trim()).filter(Boolean);
const filled = arr => (arr || []).filter(o => Object.values(o).some(v => String(v).trim()));

export function resumeToText(r) {
  const out = [r.name, r.title, [r.email, r.phone, r.location].filter(Boolean).join(' | '), r.links, ''];
  if (r.summary) out.push('SUMMARY', r.summary, '');
  const ex = filled(r.experience);
  if (ex.length) { out.push('EXPERIENCE'); for (const e of ex) { out.push(`${e.role} — ${e.company}${e.location ? ', ' + e.location : ''} (${e.start}${e.end ? ' – ' + e.end : ''})`); lines(e.bullets).forEach(b => out.push('- ' + b)); out.push(''); } }
  if (r.skills) out.push('SKILLS', r.skills, '');
  const pr = filled(r.projects);
  if (pr.length) { out.push('PROJECTS'); for (const p of pr) { out.push(p.name + (p.link ? ' — ' + p.link : '')); lines(p.bullets).forEach(b => out.push('- ' + b)); } out.push(''); }
  const ed = filled(r.education);
  if (ed.length) { out.push('EDUCATION'); ed.forEach(e => out.push(`${e.degree}, ${e.school}${e.year ? ' (' + e.year + ')' : ''}${e.details ? ' — ' + e.details : ''}`)); out.push(''); }
  if (r.certifications) out.push('CERTIFICATIONS', r.certifications, '');
  if (r.languages) out.push('LANGUAGES', r.languages);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export const TEMPLATES = {
  classic: { name: 'Classic', font: 'Georgia, "Times New Roman", serif', head: '#111', rule: '1px solid #111', size: '11pt' },
  modern: { name: 'Modern', font: 'Inter, Arial, sans-serif', head: '#1F5FA8', rule: '2px solid #1F5FA8', size: '10.5pt' },
  compact: { name: 'Compact', font: 'Arial, Helvetica, sans-serif', head: '#111', rule: '1px solid #999', size: '10pt' },
};

export function resumeHTML(r, tpl = 'modern') {
  const T = TEMPLATES[tpl] || TEMPLATES.modern;
  const sec = (title, body) => body ? `<section style="margin-top:12px"><h2 style="font-size:1.05em;letter-spacing:.06em;text-transform:uppercase;color:${T.head};border-bottom:${T.rule};padding-bottom:3px;margin:0 0 6px">${title}</h2>${body}</section>` : '';
  const ul = s => { const l = lines(s); return l.length ? `<ul style="margin:4px 0 0;padding-left:18px">${l.map(b => `<li style="margin:2px 0">${esc(b)}</li>`).join('')}</ul>` : ''; };
  const exp = filled(r.experience).map(e => `<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>${esc(e.role)}${e.company ? ' — ' + esc(e.company) : ''}</strong><span>${esc(e.start)}${e.end ? ' – ' + esc(e.end) : ''}</span></div>${e.location ? `<div style="color:#444">${esc(e.location)}</div>` : ''}${ul(e.bullets)}</div>`).join('');
  const edu = filled(r.education).map(e => `<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span><strong>${esc(e.degree)}</strong>${e.school ? ', ' + esc(e.school) : ''}${e.details ? ' — ' + esc(e.details) : ''}</span><span>${esc(e.year)}</span></div>`).join('');
  const prj = filled(r.projects).map(p => `<div style="margin-bottom:6px"><strong>${esc(p.name)}</strong>${p.link ? ' — ' + esc(p.link) : ''}${ul(p.bullets)}</div>`).join('');
  const contact = [r.email, r.phone, r.location].filter(Boolean).map(esc).join(' · ');
  return `<article class="resume-paper" style="font-family:${T.font};font-size:${T.size};line-height:1.4;color:#111;background:#fff;padding:${tpl === 'compact' ? '28px 34px' : '40px 46px'}">
    <header style="text-align:${tpl === 'classic' ? 'center' : 'left'}"><h1 style="font-size:1.9em;margin:0;letter-spacing:0;color:#111">${esc(r.name) || 'Your Name'}</h1>
    ${r.title ? `<div style="font-size:1.1em;color:${T.head};margin-top:2px">${esc(r.title)}</div>` : ''}
    <div style="margin-top:4px;color:#333">${contact}</div>${r.links ? `<div style="color:#333">${esc(r.links)}</div>` : ''}</header>
    ${sec('Summary', r.summary ? `<p style="margin:0">${esc(r.summary)}</p>` : '')}
    ${sec('Experience', exp)}${sec('Skills', r.skills ? `<p style="margin:0">${esc(r.skills)}</p>` : '')}${sec('Projects', prj)}
    ${sec('Education', edu)}${sec('Certifications', r.certifications ? `<p style="margin:0">${esc(r.certifications)}</p>` : '')}${sec('Languages', r.languages ? `<p style="margin:0">${esc(r.languages)}</p>` : '')}
  </article>`;
}

/* ---- .docx (Office Open XML) — plain paragraphs, ATS-friendly ---- */
const xesc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function para(text, { bold = false, size = 21, align, color, spaceAfter = 60, border = false } = {}) {
  const ppr = `<w:pPr>${align ? `<w:jc w:val="${align}"/>` : ''}<w:spacing w:after="${spaceAfter}"/>${border ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="333333"/></w:pBdr>' : ''}</w:pPr>`;
  const rpr = `<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${bold ? '<w:b/>' : ''}${color ? `<w:color w:val="${color}"/>` : ''}<w:sz w:val="${size}"/></w:rPr>`;
  const runs = String(text ?? '').split('\n').map(t => `<w:t xml:space="preserve">${xesc(t)}</w:t>`).join('<w:br/>');
  return `<w:p>${ppr}<w:r>${rpr}${runs}</w:r></w:p>`;
}
export function docxXml(r) {
  const p = [];
  p.push(para(r.name || 'Your Name', { bold: true, size: 36, spaceAfter: 20 }));
  if (r.title) p.push(para(r.title, { size: 24, color: '1F5FA8', spaceAfter: 20 }));
  p.push(para([r.email, r.phone, r.location].filter(Boolean).join(' | '), { size: 20, spaceAfter: 20 }));
  if (r.links) p.push(para(r.links, { size: 20 }));
  const head = t => p.push(para(t.toUpperCase(), { bold: true, size: 22, border: true, spaceAfter: 80 }));
  if (r.summary) { head('Summary'); p.push(para(r.summary)); }
  const ex = filled(r.experience);
  if (ex.length) { head('Experience'); for (const e of ex) { p.push(para(`${e.role}${e.company ? ' — ' + e.company : ''}${e.location ? ', ' + e.location : ''}   ${e.start}${e.end ? ' – ' + e.end : ''}`, { bold: true, spaceAfter: 20 })); lines(e.bullets).forEach(b => p.push(para('• ' + b, { spaceAfter: 20 }))); } }
  if (r.skills) { head('Skills'); p.push(para(r.skills)); }
  const pr = filled(r.projects);
  if (pr.length) { head('Projects'); for (const x of pr) { p.push(para(x.name + (x.link ? ' — ' + x.link : ''), { bold: true, spaceAfter: 20 })); lines(x.bullets).forEach(b => p.push(para('• ' + b, { spaceAfter: 20 }))); } }
  const ed = filled(r.education);
  if (ed.length) { head('Education'); ed.forEach(e => p.push(para(`${e.degree}, ${e.school}${e.year ? ' (' + e.year + ')' : ''}${e.details ? ' — ' + e.details : ''}`))); }
  if (r.certifications) { head('Certifications'); p.push(para(r.certifications)); }
  if (r.languages) { head('Languages'); p.push(para(r.languages)); }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${p.join('')}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
export function docxFromParagraphs(paras) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paras.map(t => para(t, { spaceAfter: 160, size: 22 })).join('')}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1200" w:right="1200" w:bottom="1200" w:left="1200" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
export async function buildDocx(documentXml) {
  const JSZip = window.JSZip;
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', documentXml);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
export const JSZIP_URL = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
