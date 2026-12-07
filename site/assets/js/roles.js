// Group job titles into comparable roles, so salaries can be pooled. Shared by collector and browser.

const LEVELS = [
  ['intern', /\b(intern|internship|trainee|apprentice|becario|practicante)\b/],
  ['entry', /\b(junior|jr|entry[- ]level|graduate|new grad|associate|fresher|i)\b/],
  ['lead', /\b(lead|principal|staff|head of|director|engineering manager|gerente|vp|chief|architect)\b/],
  ['senior', /\b(senior|sr|iii|iv|expert|specialist ii|sénior)\b/],
];
const STRIP = /\b(senior|sr|junior|jr|lead|principal|staff|entry[- ]level|associate|graduate|new grad|intern(ship)?|trainee|i{1,3}|iv|[1-5]|contract|temporary|part[- ]time|full[- ]time|remote|hybrid|on[- ]?site|sénior)\b/g;
const SYN = [
  [/\b(software|sw) (developer|dev|engineer)\b|\bswe\b|\bsde\b|\bprogrammer\b/, 'software engineer'],
  [/\bfront[- ]?end\b/, 'frontend'], [/\bback[- ]?end\b/, 'backend'], [/\bfull[- ]?stack\b/, 'full stack'],
  [/\b(ml|machine learning)\b/, 'machine learning'], [/\b(ai)\b/, 'ai'],
  [/\b(devops|site reliability|sre)( engineer)?\b/, 'devops engineer'],
  [/\b(qa|quality assurance|test) (engineer|analyst)\b|\bsdet\b/, 'qa engineer'],
  [/\b(customer service|customer support|call center|call centre) (representative|rep|agent|associate|executive)\b/, 'customer service representative'],
  [/\bcashier\b/, 'cashier'], [/\b(registered nurse|rn)\b/, 'registered nurse'],
  [/\b(truck|delivery|cdl) driver\b/, 'driver'], [/\b(warehouse|fulfillment) (associate|worker|operative)\b/, 'warehouse associate'],
  [/\bsales (representative|rep|executive|associate)\b|\baccount executive\b/, 'sales representative'],
  [/\bproduct manager\b|\bpm\b/, 'product manager'], [/\bdata analyst\b/, 'data analyst'], [/\bdata scientist\b/, 'data scientist'],
  [/\bbusiness analyst\b/, 'business analyst'], [/\b(ux|ui|product) designer\b/, 'product designer'],
  [/\baccountant\b|\bcontador\b/, 'accountant'], [/\bdesarrollador\b|\bingeniero de software\b/, 'software engineer'],
];

export function roleKey(title) {
  let t = String(title || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/\(.*?\)|\[.*?\]/g, ' ').split(/\s[-–|@,]\s|,\s/)[0];
  let level = 'mid';
  for (const [lv, re] of LEVELS) if (re.test(t)) { level = lv; break; }
  for (const [re, to] of SYN) if (re.test(t)) { t = t.replace(re, to); }
  t = t.replace(STRIP, ' ').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  const key = t.split(' ').slice(0, 4).join(' ');
  return { key, level };
}

export const LEVEL_NAMES = { intern: 'Intern', entry: 'Entry level', mid: 'Mid level', senior: 'Senior', lead: 'Lead / manager' };
