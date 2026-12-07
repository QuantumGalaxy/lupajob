// Ghost-job and scam rule engine. Transparent, rule-based, runs locally. Pure (browser + Node).
import { parseSalary } from './salary.js';

const FREE_MAIL = /@(gmail|yahoo|ymail|outlook|hotmail|live|aol|proton|protonmail|icloud|rediffmail|gmx|zoho)\.[a-z.]+/i;
const LOW_SKILL = /(data entry|typing|remote assistant|personal assistant|administrative assistant|package|reship|parcel|mystery shopper|customer service|chat (agent|support)|social media evaluator|part[- ]time|no experience)/i;
const HIGH_ANNUAL = { US: 70000, CA: 75000, IN: 1200000, MX: 600000 };

export const RULES = [
  // ---- scam ----
  { id: 'upfront-fee', kind: 'scam', sev: 'high', w: 35, re: /((pay|deposit|fee|charge|purchase|buy)[^.\n]{0,40}(training|equipment|laptop|kit|registration|onboarding|background check|starter|processing|certification|uniform))|((equipment|training|laptop|kit|registration|starter|onboarding|background check|processing|certification)\s+(fee|deposit|cost|payment))|security deposit|refundable (fee|deposit)|joining fee/i,
    title: 'Asks you to pay upfront.', detail: 'Real employers never charge for training, equipment or background checks.' },
  { id: 'chat-app', kind: 'scam', sev: 'high', w: 25, re: /\b(telegram|whatsapp|signal app|wechat|google hangouts|hangouts|wa\.me)\b/i,
    title: 'Moves you to a chat app.', detail: 'Recruiters who only talk on Telegram or WhatsApp are a common scam pattern.' },
  { id: 'money-movement', kind: 'scam', sev: 'high', w: 30, re: /(bitcoin|crypto|usdt|gift ?cards?|cashier'?s? check|cheque deposit|money order|reship|package forwarding|wire (the|it) back|send (the )?(balance|remainder) back)/i,
    title: 'Involves moving money, checks or crypto.', detail: 'Fake-check, reshipping and crypto schemes often pose as jobs.' },
  { id: 'task-scam', kind: 'scam', sev: 'high', w: 30, re: /((like|rate|review|optimi[sz]e) (videos|products|apps|hotels))|complete (simple )?tasks|commission per task|task[- ]based|earn [^.\n]{0,15}\d+[^.\n]{0,25}(per day|daily|a day|al día)/i,
    title: 'Sounds like a "task" scam.', detail: 'Paying per click, like or rating, with daily earnings, matches the FTC\'s game-like job scam pattern.' },
  { id: 'sensitive-info', kind: 'scam', sev: 'med', w: 20, re: /(ssn|social security( number)?|bank account (number|details)|routing number|aadhaar|pan card|passport (number|copy|scan)|\botp\b|curp|rfc completo|sin number)/i,
    title: 'Asks for sensitive personal details.', detail: 'ID numbers and bank details belong after a real offer and official onboarding, not in a first message.' },
  { id: 'no-interview', kind: 'scam', sev: 'med', w: 12, re: /(no interview|without (an )?interview|hired (immediately|today|on the spot)|start (immediately|today)|limited (slots|positions|spots)|act fast|urgent(ly)? hiring|sin entrevista)/i,
    title: 'Pressure and no real interview.', detail: 'Urgency plus skipping interviews is a classic pressure tactic.' },
  { id: 'unsolicited', kind: 'scam', sev: 'med', w: 12, re: /(your (resume|cv|profile) (was|has been|is) (selected|shortlisted|reviewed)|we found your (resume|cv|profile)|you have been (selected|shortlisted)|congratulations[^.\n]{0,40}(selected|hired))/i,
    title: 'Says you were "selected" out of nowhere.', detail: 'Unprompted "you\'re selected" messages are common openers in recruitment scams.' },
  { id: 'free-email', kind: 'scam', sev: 'med', w: 15, test: t => FREE_MAIL.test(t),
    title: 'Recruiter uses a free email address.', detail: 'Real company recruiters normally write from the company domain, not Gmail or Outlook.' },
  { id: 'too-good-pay', kind: 'scam', sev: 'med', w: 18, test: (t, ctx) => {
      const s = ctx.salary; if (!s || !LOW_SKILL.test(t)) return false;
      const cur = { USD: 'US', CAD: 'CA', INR: 'IN', MXN: 'MX' }[s.currency] || ctx.country;
      return s.annualMax >= (HIGH_ANNUAL[cur] || 70000);
    },
    title: 'Pay looks too high for the role.', detail: 'High pay for entry-level or no-experience work is a common lure.' },
  { id: 'shouting', kind: 'scam', sev: 'low', w: 6, test: t => (t.match(/!{2,}|\${2,}|💰|🔥|✅/g) || []).length >= 2,
    title: 'Hype punctuation and emojis.', detail: 'Lots of "!!!", "$$$" and money emojis is rare in real job posts.' },

  // ---- ghost ----
  { id: 'evergreen', kind: 'ghost', sev: 'high', w: 25, re: /(always (looking|hiring|accepting)|talent (pool|community|network)|future (opportunities|openings|roles|needs)|build(ing)? (a |our )?pipeline|evergreen|general application|expression of interest|bolsa de talento)/i,
    title: 'Collects resumes for "future" roles.', detail: 'Talent-pool and pipeline posts often have no open position behind them.' },
  { id: 'reposted', kind: 'ghost', sev: 'high', w: 22, re: /\bre-?posted\b|republished|reabierta/i,
    title: 'Reposted.', detail: 'The same job reposted with a new date often means it is not being filled.' },
  { id: 'many-applicants', kind: 'ghost', sev: 'med', w: 10, test: (t, ctx) => ctx.applicants >= 500,
    title: 'Hundreds of applicants already.', detail: 'Very high applicant counts lower your odds and can mean the post has been up a long time.' },
  { id: 'short-desc', kind: 'ghost', sev: 'med', w: 10, test: (t, ctx) => ctx.words < 40 && !ctx.messageLike,
    title: 'Very short description.', detail: 'Real openings usually describe duties, team and requirements in detail.' },
  { id: 'buzzwords', kind: 'ghost', sev: 'low', w: 6, test: t => (t.match(/fast-paced|dynamic|rockstar|ninja|guru|self-starter|wear many hats|competitive (salary|pay)|family/gi) || []).length >= 3,
    title: 'Mostly buzzwords.', detail: 'Lots of generic phrases and few specifics make the role hard to judge.' },
];

const SEV_COLOR = { high: '#B42318', med: '#A15C07', low: '#5B636D', good: '#2F7D4F' };
export const sevColor = s => SEV_COLOR[s];

export function extract(text) {
  const t = text || '';
  const words = (t.match(/\S+/g) || []).length;
  let postedDays = null;
  const pd = t.match(/(?:posted|reposted|active|publicado|hace)\s*(?:on\s*)?(\d+)\s*\+?\s*(day|days|d\b|week|weeks|wk|month|months|mo|días?|semanas?|mes(?:es)?)/i)
    || t.match(/(\d+)\s*\+?\s*(day|days|week|weeks|month|months)\s*ago/i);
  if (pd) {
    const n = parseInt(pd[1], 10), u = pd[2].toLowerCase();
    postedDays = /^w|^sem/.test(u) ? n * 7 : /^m|^mes/.test(u) ? n * 30 : n;
  } else if (/just posted|today|hoy|few hours ago|\d+\s*hours? ago/i.test(t)) postedDays = 0;
  const ap = t.match(/(\d[\d,]*)\s*\+?\s*(applicants|applications|people (clicked apply|applied)|candidatos)/i);
  const applicants = ap ? parseInt(ap[1].replace(/,/g, ''), 10) : null;
  const email = (t.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [])[0] || '';
  const lines = t.split(/\n/).map(s => s.trim()).filter(Boolean);
  const title = (lines.find(l => l.length <= 80 && !/@|http|posted|apply|hi\b|hello|dear/i.test(l)) || '').replace(/[–—-]\s*(remote|hybrid|on-?site).*$/i, '').trim();
  const companyM = t.match(/(?:company|employer|empresa)\s*[:\-]\s*([A-Z][\w&.,' -]{1,40})/)
    || t.match(/\b(?:at|with|join|en)[ \t]+([A-Z][A-Za-z0-9&.'-]+(?:[ \t]+[A-Z][A-Za-z0-9&.'-]+){0,3})\b/)
    || t.match(/\b([A-Z][A-Za-z0-9&.'-]+(?:[ \t]+[A-Z][A-Za-z0-9&.'-]+){0,2})[ \t]+is (?:hiring|looking)/);
  const company = companyM ? companyM[1].trim().replace(/[.,]$/, '') : '';
  const messageLike = /^(hi|hello|dear|hey|hola|congratulations)\b/i.test(t.trim()) || words < 45 && /you|your/i.test(t);
  return { words, postedDays, applicants, email, title, company, messageLike };
}

export function analyze(text, { country = 'US' } = {}) {
  const t = String(text || '');
  const ex = extract(t);
  const salary = parseSalary(t, country);
  const ctx = Object.assign({ country, salary }, ex);
  const flags = [];
  for (const r of RULES) {
    const hit = r.test ? r.test(t, ctx) : r.re.test(t);
    if (hit) flags.push({ id: r.id, kind: r.kind, sev: r.sev, w: r.w, title: r.title, detail: r.detail });
  }
  // posting age
  if (ex.postedDays != null) {
    if (ex.postedDays >= 60) flags.push({ id: 'old', kind: 'ghost', sev: 'high', w: 30, title: `Posted about ${ex.postedDays} days ago.`, detail: 'Real openings usually close within 30–45 days.' });
    else if (ex.postedDays >= 30) flags.push({ id: 'oldish', kind: 'ghost', sev: 'med', w: 18, title: `Posted ${ex.postedDays}+ days ago.`, detail: 'Getting old. Check the company careers page to confirm it is still open.' });
    else if (ex.postedDays <= 14) flags.push({ id: 'fresh', kind: 'ghost', sev: 'good', w: -10, title: 'Recently posted.', detail: 'Fresh posts are more likely to be actively hiring.' });
  }
  // salary transparency (country-aware)
  if (!salary) {
    if (country === 'US' || country === 'CA') flags.push({ id: 'no-salary', kind: 'ghost', sev: 'med', w: 12, title: 'No salary range.', detail: country === 'US' ? 'Several US states require pay ranges in job posts.' : 'Several provinces, including BC and Ontario, now require pay in job posts.' });
    else flags.push({ id: 'no-salary', kind: 'ghost', sev: 'low', w: 4, title: 'No salary listed.', detail: country === 'IN' ? 'Common in India, where pay disclosure is voluntary — a minor signal only.' : 'Common in Mexico — a minor signal only.' });
  } else {
    flags.push({ id: 'has-salary', kind: 'ghost', sev: 'good', w: -6, title: 'Salary listed.', detail: 'Transparent pay is a good sign.' });
  }
  if (!ex.company && ex.words > 8) flags.push({ id: 'no-company', kind: 'scam', sev: 'med', w: 10, title: 'Company not clearly named.', detail: 'Nothing to verify. Search the company name plus "scam" or "reviews" before applying.' });
  else if (ex.company) flags.push({ id: 'company', kind: 'scam', sev: 'good', w: -4, title: `Company named: ${ex.company}.`, detail: 'Verify it on the company\'s own careers page.' });

  const score = kind => {
    const s = flags.filter(f => f.kind === kind).reduce((a, f) => a + f.w, 0);
    return Math.max(1, Math.min(99, Math.round(s)));
  };
  const ghost = score('ghost'), scam = score('scam');
  const kind = scam >= ghost ? 'scam' : 'ghost';
  const top = Math.max(ghost, scam);
  const verdict = top < 25 ? 'Looks normal' : top < 50 ? 'Some warning signs'
    : kind === 'scam' ? (top < 75 ? 'Possible scam' : 'Very likely a scam') : (top < 75 ? 'Likely ghost job' : 'Very likely a ghost job');
  const sevOrder = { high: 0, med: 1, low: 2, good: 3 };
  flags.sort((a, b) => sevOrder[a.sev] - sevOrder[b.sev] || b.w - a.w);
  return { ghost, scam, top, kind, verdict, flags, extracted: ex, salary };
}

export function riskColor(score) { return score >= 50 ? '#B42318' : score >= 25 ? '#A15C07' : '#2F7D4F'; }
