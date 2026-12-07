// Resume ↔ job keyword matching. Dictionary + phrase extraction, no AI. Pure (browser + Node).
const SKILLS = `python|java|javascript|typescript|c++|c#|go|golang|rust|ruby|php|swift|kotlin|scala|r|matlab|sql|nosql|html|css|react|angular|vue|next.js|node.js|express|django|flask|fastapi|spring|spring boot|.net|asp.net|graphql|rest api|microservices|
aws|azure|gcp|google cloud|docker|kubernetes|terraform|ansible|jenkins|ci/cd|git|github|gitlab|linux|bash|devops|sre|serverless|lambda|kafka|spark|hadoop|airflow|dbt|snowflake|databricks|bigquery|redshift|postgresql|mysql|mongodb|redis|elasticsearch|oracle|sap|salesforce|servicenow|workday|
machine learning|deep learning|nlp|computer vision|tensorflow|pytorch|scikit-learn|pandas|numpy|llm|generative ai|data analysis|data analytics|data science|data engineering|data visualization|statistics|a/b testing|etl|data modeling|data warehouse|power bi|tableau|looker|excel|vba|google sheets|
agile|scrum|kanban|jira|confluence|project management|program management|product management|product roadmap|stakeholder management|requirements gathering|business analysis|user stories|okrs|kpis|
ux|ui|figma|user research|wireframing|prototyping|design systems|accessibility|seo|sem|google analytics|content marketing|social media|email marketing|copywriting|brand management|digital marketing|performance marketing|crm|hubspot|marketo|
sales|business development|lead generation|account management|key account management|negotiation|cold calling|b2b|b2c|saas|customer success|customer service|customer support|retention|upselling|
accounting|bookkeeping|financial analysis|financial modeling|fp&a|budgeting|forecasting|audit|tax|gaap|ifrs|accounts payable|accounts receivable|payroll|reconciliation|quickbooks|tally|gst|
recruiting|talent acquisition|onboarding|employee relations|hris|compensation|benefits|training|learning and development|performance management|
supply chain|logistics|procurement|inventory management|operations management|lean|six sigma|quality assurance|quality control|manufacturing|warehouse|forklift|
nursing|patient care|emr|ehr|hipaa|clinical|pharmacy|medical billing|
testing|qa automation|selenium|cypress|playwright|unit testing|test automation|manual testing|
cybersecurity|network security|siem|penetration testing|iam|iso 27001|soc 2|networking|tcp/ip|cisco|
communication|leadership|teamwork|problem solving|time management|mentoring|presentation|public speaking|attention to detail|spanish|english|hindi|french|bilingual`
  .split('|').map(s => s.trim()).filter(Boolean);

const ALIASES = {
  javascript: ['js', 'ecmascript'], typescript: ['ts'], kubernetes: ['k8s'], 'machine learning': ['ml'], 'power bi': ['powerbi'],
  'node.js': ['nodejs', 'node'], react: ['react.js', 'reactjs'], 'next.js': ['nextjs'], postgresql: ['postgres'], 'google cloud': ['gcp'],
  'ci/cd': ['cicd', 'continuous integration'], 'customer support': ['customer service'], 'project management': ['project manager', 'pmp'],
  'a/b testing': ['ab testing', 'experimentation'], 'data visualization': ['dashboards', 'dashboarding'], excel: ['ms excel', 'microsoft excel', 'spreadsheets'],
  golang: ['go'], 'rest api': ['restful', 'rest apis', 'apis'], 'generative ai': ['genai', 'gen ai'], llm: ['large language models', 'llms'],
  'talent acquisition': ['recruiting', 'recruitment'], 'quality assurance': ['qa'], 'financial modeling': ['financial modelling'],
};
const STOP = new Set(`a an and the or of to in for on with at by from as is are be will we you our your this that these those it its their they them who what which how all any can may must should able ability strong excellent good great work working team role job position company candidate candidates experience years year plus including include such other new use using within across per etc also well both more most including responsibilities requirements required preferred qualifications skills knowledge understanding about into over under up out not but if than then so do does via day days time full part based like help make ensure support provide develop manage across key level high`.split(/\s+/));

const esc = s => s.replace(/[.*+?^${}()|[\]\\/#]/g, '\\$&');
function termRe(term) { return new RegExp('(^|[^a-z0-9+#])' + esc(term) + '(?=$|[^a-z0-9+#])', 'g'); }
function count(text, term) { const m = text.match(termRe(term)); return m ? m.length : 0; }
export function norm(t) { return ' ' + String(t || '').toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ') + ' '; }

function hasSkill(text, skill) {
  if (count(text, skill)) return true;
  return (ALIASES[skill] || []).some(a => count(text, a));
}

export function extractKeywords(jd) {
  const t = norm(jd);
  const skills = [];
  for (const s of SKILLS) {
    if (s.length <= 2 && !/\b(r|go|c#|ui|ux|qa)\b/.test(s)) continue;
    let n = count(t, s) + (ALIASES[s] || []).reduce((a, x) => a + (x.length > 2 ? count(t, x) : 0), 0);
    if (s === 'r' && !/\b(r programming|r,|r\/|in r\b|r and python|python and r|python or r|r or python)/.test(t)) n = 0;
    if (s === 'go' && !/\b(golang|go programming|in go\b|go,|go \(golang\))/.test(t)) n = 0;
    if (n) skills.push({ term: s, count: n, type: 'skill' });
  }
  // remove skills that are substrings of longer matched skills ("spring" vs "spring boot")
  const filtered = skills.filter(a => !skills.some(b => b !== a && b.term.includes(a.term) && b.count >= a.count && b.term.length > a.term.length));
  // frequent 2-word phrases not covered by the dictionary
  const words = t.replace(/[^a-z0-9+#.\s-]/g, ' ').split(/\s+/).filter(Boolean);
  const bi = {};
  for (let i = 0; i < words.length - 1; i++) {
    const a = words[i].replace(/\.$/, ''), b = words[i + 1].replace(/\.$/, '');
    if (STOP.has(a) || STOP.has(b) || a.length < 3 || b.length < 3 || /^\d/.test(a) || /^\d/.test(b)) continue;
    const k = a + ' ' + b; bi[k] = (bi[k] || 0) + 1;
  }
  const phrases = Object.entries(bi).filter(([k, n]) => n >= 2 && !filtered.some(s => k.includes(s.term) || s.term.includes(k)))
    .sort((x, y) => y[1] - x[1]).slice(0, 8).map(([term, count]) => ({ term, count, type: 'phrase' }));
  const yrs = (t.match(/(\d+)\s*\+?\s*(?:-\s*\d+\s*)?(?:years|yrs)/) || [])[1];
  return { skills: filtered.sort((a, b) => b.count - a.count), phrases, yearsRequired: yrs ? +yrs : null };
}

const SECTION_RE = {
  summary: /^(summary|profile|professional summary|about me|objective)\b/im,
  experience: /^(experience|work experience|professional experience|employment|work history)\b/im,
  skills: /^(skills|technical skills|core skills|key skills|competencies)\b/im,
  projects: /^(projects|key projects)\b/im,
  education: /^(education|academic)\b/im,
  certifications: /^(certifications?|licenses)\b/im,
};
export function sections(resume) { const out = {}; for (const [k, re] of Object.entries(SECTION_RE)) out[k] = re.test(resume || ''); return out; }

export function match(resume, jd) {
  const kw = extractKeywords(jd), r = norm(resume);
  const present = [], missing = [];
  for (const s of kw.skills) (hasSkill(r, s.term) ? present : missing).push(s);
  const pPresent = [], pMissing = [];
  for (const p of kw.phrases) (count(r, p.term) ? pPresent : pMissing).push(p);
  const w = x => 1 + Math.min(x.count, 4) * 0.5;
  const skillTotal = kw.skills.reduce((a, s) => a + w(s), 0), skillHit = present.reduce((a, s) => a + w(s), 0);
  const phraseTotal = kw.phrases.length, phraseHit = pPresent.length;
  let score = skillTotal ? (skillHit / skillTotal) * (phraseTotal ? 85 : 100) + (phraseTotal ? (phraseHit / phraseTotal) * 15 : 0) : (phraseTotal ? phraseHit / phraseTotal * 100 : 0);
  score = Math.round(Math.max(0, Math.min(100, score)));
  const resumeYears = (norm(resume).match(/(\d+)\s*\+?\s*(?:years|yrs)/) || [])[1];
  const sec = sections(resume);
  const tips = [];
  const top = missing.slice(0, 3).map(m => m.term);
  if (top.length) tips.push(`Add ${top.join(', ')} — but only if you really have the experience. Put them in ${sec.skills ? 'your Skills section' : 'a new Skills section'} and in one bullet that shows how you used them.`);
  if (!sec.summary) tips.push('Add a 2–3 line Summary at the top that uses the job title and your top matching skills.');
  if (kw.yearsRequired && resumeYears && +resumeYears < kw.yearsRequired) tips.push(`The post asks for ${kw.yearsRequired}+ years; your resume mentions ${resumeYears}. Highlight related experience (projects, internships, freelance).`);
  if (pMissing.length) tips.push(`Mirror the job's own wording where true, e.g. "${pMissing[0].term}".`);
  if (score >= 75) tips.push('Strong match. Tailor your first 2 bullets to the top 3 requirements and apply soon.');
  return { score, present, missing, phrasesPresent: pPresent, phrasesMissing: pMissing, yearsRequired: kw.yearsRequired, resumeYears: resumeYears ? +resumeYears : null, sections: sec, tips };
}
