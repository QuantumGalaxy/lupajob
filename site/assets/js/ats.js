// ATS readability checks. Pure (browser + Node): takes what was extracted from the file and returns a list of checks.
import { sections } from './keywords.js';

const PAGE_ADVICE = {
  US: { max: 2, note: '1 page under ~10 years of experience, 2 pages above that.' },
  CA: { max: 2, note: '1–2 pages is the norm in Canada.' },
  IN: { max: 3, note: '1–2 pages for most roles; 3 is fine for senior roles in India.' },
  MX: { max: 2, note: 'En México, 1–2 páginas (1–2 pages) is the norm.' },
};

// Lines that look split into side-by-side columns (PDF only).
export function columnSignal(items) {
  if (!items || !items.length) return { lines: 0, split: 0, share: 0 };
  const lines = new Map();
  for (const it of items) {
    if (!it.str || !it.str.trim()) continue;
    const k = it.page + ':' + Math.round(it.y / 3);
    (lines.get(k) || lines.set(k, []).get(k)).push(it);
  }
  let split = 0, total = 0;
  for (const arr of lines.values()) {
    arr.sort((a, b) => a.x - b.x);
    const W = arr[0].pageWidth || 612;
    total++;
    for (let i = 1; i < arr.length; i++) {
      const prev = arr[i - 1], cur = arr[i];
      const gap = cur.x - (prev.x + (prev.w || 0));
      if (gap < W * 0.08) continue;
      const right = arr.slice(i).map(a => a.str).join(' ').trim();
      const left = arr.slice(0, i).map(a => a.str).join(' ').trim();
      // a right-aligned date or city on a job title line is normal, not a column
      if (/(19|20)\d{2}|present|current|actual|remote|^[A-Z][a-z]+,\s?[A-Z]{2}$/i.test(right) && right.length < 40) continue;
      if (left.split(/\s+/).length >= 2 && right.split(/\s+/).length >= 2 && cur.x > W * 0.3) { split++; break; }
    }
  }
  return { lines: total, split, share: total ? split / total : 0 };
}

export function dateFormats(text) {
  const t = String(text || '');
  const f = {
    'Mon YYYY': (t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|ene|abr|ago|dic)[a-z]*\.?\s+(19|20)\d{2}\b/gi) || []).length,
    'MM/YYYY': (t.match(/\b(0?[1-9]|1[0-2])[/.-](19|20)\d{2}\b/g) || []).length,
    "Mon 'YY": (t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*'\d{2}\b/gi) || []).length,
  };
  const used = Object.entries(f).filter(([, n]) => n > 0);
  const years = (t.match(/\b(19|20)\d{2}\b/g) || []).length;
  return { used: used.map(([k]) => k), years };
}

/**
 * @param {object} x { text, kind:'pdf'|'docx'|'txt', pages?, items?, images?, fonts?, docx?: {tables, textBoxes, headerHasContact} }
 * @param {string} country US|CA|IN|MX
 */
export function analyzeAts(x, country = 'US') {
  const text = String(x.text || '');
  const words = (text.match(/\S+/g) || []).length;
  const checks = [];
  const add = (id, status, title, detail) => checks.push({ id, status, title, detail });

  // 1. Readable text
  if (text.replace(/\s/g, '').length < 200) {
    add('text', 'fail', 'Almost no readable text', 'This file looks like a scanned image or a picture of a resume. An ATS will see a blank page. Export it again from Word or Google Docs as a text PDF.');
    return { score: 5, checks, words };
  } else add('text', 'pass', 'Text can be read', `${words} words were read from the file.`);

  // 2. Garbled characters
  const garbled = (text.match(/�|\(cid:\d+\)/g) || []).length;
  const icons = (text.match(/[-]/g) || []).length;
  if (garbled > 3) add('garbled', 'fail', 'Garbled characters', `${garbled} characters came out as junk — usually an unusual font. Switch to a standard font (Calibri, Arial, Georgia) and export again.`);
  if (icons > 0) add('icons', 'warn', 'Icon fonts found', `${icons} icon symbols (phone, email, LinkedIn icons) were read as blank boxes. Replace icons with plain words like "Email:" and "Phone:".`);

  // 3. Columns / tables / text boxes
  if (x.kind === 'pdf') {
    const c = columnSignal(x.items);
    if (c.split >= 6 && c.share > 0.2) add('columns', 'warn', 'Looks like two columns', `${Math.round(c.share * 100)}% of lines have text side by side. Many ATS read straight across, mixing the columns. A single column is safest.`);
    else add('columns', 'pass', 'Single-column layout', 'Text reads top to bottom in order.');
    const hid = hiddenText(x.items);
    if (hid.count) add('hidden', 'fail', 'Hidden or tiny text found', `${hid.count} piece(s) of text are too small to see or sit off the page (e.g. "${hid.sample}"). Stuffing invisible keywords is detected by many ATS and recruiters — and can get you rejected. Remove it.`);
  }
  if (x.docx) {
    if (x.docx.textBoxes > 0) add('textbox', 'fail', 'Text boxes found', `${x.docx.textBoxes} text box(es). Many ATS skip text inside text boxes completely. Move that text into the normal page.`);
    if (x.docx.tables > 0) add('tables', 'warn', 'Tables used for layout', `${x.docx.tables} table(s). Simple tables usually work, but nested or multi-column tables can scramble the order. Plain lines are safest.`);
    if (x.docx.headerHasContact) add('header', 'warn', 'Contact details in the page header', 'Some ATS ignore the Word header/footer area. Put your name, email and phone in the main body.');
  }

  // 4. Contact info
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  const phone = text.match(/(\+?\d[\d\s().-]{8,}\d)/);
  if (!email) add('email', 'fail', 'No email address found', 'Recruiters and ATS need an email they can read as text. Add it near your name.');
  else add('email', 'pass', 'Email found', email[0]);
  if (!phone || phone[0].replace(/\D/g, '').length < 10) add('phone', 'warn', 'No phone number found', country === 'IN' ? 'Add a mobile number with +91.' : country === 'MX' ? 'Add a phone number with +52.' : 'Add a phone number with area code.');
  else add('phone', 'pass', 'Phone found', phone[0].trim());

  // 5. Sections
  const s = sections(text);
  const missing = ['experience', 'education', 'skills'].filter(k => !s[k]);
  if (missing.length) add('sections', missing.includes('experience') ? 'fail' : 'warn', 'Standard headings missing', `Couldn't find: ${missing.map(m => m[0].toUpperCase() + m.slice(1)).join(', ')}. Use plain headings like "Experience", "Education", "Skills" — creative ones ("My Journey") confuse ATS.`);
  else add('sections', 'pass', 'Standard headings found', Object.entries(s).filter(([, v]) => v).map(([k]) => k[0].toUpperCase() + k.slice(1)).join(', '));

  // 6. Length
  const pa = PAGE_ADVICE[country] || PAGE_ADVICE.US;
  if (x.pages && x.pages > pa.max) add('length', 'warn', `${x.pages} pages`, `Longer than usual. ${pa.note}`);
  else if (words < 200 && words > 0 && text.replace(/\s/g, '').length >= 200) add('length', 'warn', 'Very short', `Only ${words} words. Add results and numbers under each role.`);
  else if (words > 1100) add('length', 'warn', 'Very long', `${words} words. ${pa.note}`);
  else add('length', 'pass', 'Good length', (x.pages ? `${x.pages} page(s), ` : '') + `${words} words. ${pa.note}`);

  // 7. Dates
  const d = dateFormats(text);
  if (!d.years) add('dates', 'warn', 'No dates found', 'Add start and end dates (e.g. "Jan 2022 – Present") to each role. ATS use them to calculate experience.');
  else if (d.used.length > 1) add('dates', 'warn', 'Mixed date formats', `Found ${d.used.join(' and ')}. Pick one format, e.g. "Jan 2022 – Mar 2024".`);
  else add('dates', 'pass', 'Dates look consistent', d.used.length ? `Format: ${d.used[0]}` : 'Years found.');

  // 8. Photos / images
  if (x.images > 0) {
    const photoOk = country === 'IN' || country === 'MX';
    add('images', photoOk ? 'warn' : 'fail', `${x.images} image(s) in the file`, photoOk
      ? 'ATS ignore images, so any text in them is lost. A small photo is still common in India and Mexico — keep it only if the employer expects one.'
      : 'In the US and Canada, leave out photos (it can cause the resume to be set aside to avoid bias claims). Logos and skill-bar graphics are also unreadable to ATS.');
  }

  // 9. Fonts
  if (x.fonts && x.fonts > (x.kind === 'pdf' ? 6 : 4)) add('fonts', 'warn', `${x.fonts} different fonts`, 'Stick to one or two fonts for a clean look.');

  // 10. File type
  if (x.kind === 'txt') add('filetype', 'warn', 'Plain text file', 'Send a PDF or Word file to employers; plain text was only checked for content.');

  const W = { fail: 22, warn: 8, pass: 0 };
  const score = Math.max(0, 100 - checks.reduce((a, c) => a + W[c.status], 0));
  return { score, checks: checks.sort((a, b) => ({ fail: 0, warn: 1, pass: 2 })[a.status] - ({ fail: 0, warn: 1, pass: 2 })[b.status]), words };
}

/** Text a person can't see: tiny font or placed off the page. */
export function hiddenText(items) {
  const bad = (items || []).filter(it => it.str && it.str.trim().length > 2 && (
    (it.h && it.h < 3.5) || (it.pageWidth && (it.x > it.pageWidth || it.x + (it.w || 0) < 0)) || (it.pageHeight && (it.y < 0 || it.y > it.pageHeight + 5))));
  return { count: bad.length, sample: bad[0]?.str.trim().slice(0, 40) || '' };
}

const DEGREE = /\b(ph\.?d|doctorate|m\.?tech|m\.?sc|m\.?s\b|mba|m\.?b\.?a|master'?s?|maestr[ií]a|b\.?tech|b\.?e\b|b\.?sc|b\.?com|bca|mca|b\.?a\b|bachelor'?s?|licenciatura|ingenier[ií]a|diploma|associate'?s? degree|high school|12th|hsc)\b/i;
const TITLE_WORDS = /\b(engineer|developer|analyst|manager|designer|consultant|specialist|associate|executive|intern|lead|architect|scientist|administrator|coordinator|officer|nurse|teacher|accountant|representative|technician|director|assistant|ingeniero|desarrollador|analista|gerente)\b/i;

/** What an ATS would put in its form fields. */
export function extractFields(text) {
  const t = String(text || ''); const lines = t.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const email = (t.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [])[0] || null;
  const phone = ((t.match(/(\+?\d[\d\s().-]{8,}\d)/) || [])[0] || '').trim() || null;
  const linkedin = (t.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w-]+/i) || [])[0] || null;
  const name = lines.find(l => !/@|\d{3}|http|linkedin|resume|curriculum|cv\b/i.test(l) && l.split(/\s+/).length >= 2 && l.split(/\s+/).length <= 5 && l.length < 45) || null;
  const titles = lines.filter(l => TITLE_WORDS.test(l) && l.length < 90 && !/^[-•*]/.test(l) && !DEGREE.test(l)).slice(0, 4);
  const degree = lines.find(l => DEGREE.test(l) && l.length < 140) || null;
  const dates = (t.match(/\b((jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(19|20)\d{2}\s*[-–—to]+\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?((19|20)\d{2}|present|current|now|actual)/gi) || []).slice(0, 8);
  return { name, email, phone, linkedin, titles, degree, dates };
}

// Inspect a .docx with JSZip (passed in) for text boxes, tables and contact info in headers.
export async function inspectDocx(JSZip, buf) {
  const zip = await JSZip.loadAsync(buf);
  const doc = (await zip.file('word/document.xml')?.async('string')) || '';
  let headerHasContact = false;
  for (const name of Object.keys(zip.files).filter(n => /^word\/(header|footer)\d*\.xml$/.test(n))) {
    const xml = await zip.file(name).async('string');
    const txt = xml.replace(/<[^>]+>/g, ' ');
    if (/@|\+?\d[\d\s().-]{8,}\d/.test(txt)) headerHasContact = true;
  }
  const fonts = new Set((doc.match(/w:ascii="([^"]+)"/g) || []).map(s => s.slice(9, -1)));
  return {
    tables: (doc.match(/<w:tbl>/g) || []).length,
    textBoxes: (doc.match(/<w:txbxContent/g) || []).length,
    images: (doc.match(/<pic:pic\b/g) || []).length,
    fonts: fonts.size,
    headerHasContact,
  };
}
