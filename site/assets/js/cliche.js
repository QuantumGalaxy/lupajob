// Flags AI-sounding clichés, weak verbs, bullets without numbers and passive voice. Pure (browser + Node).
export const CLICHES = [
  ['delve', 'look at / dig into'], ['tapestry', '(cut it)'], ['testament to', 'shows'], ['in today\'s fast-paced', '(cut it)'], ['fast-paced environment', 'name the actual pace or volume'],
  ['ever-evolving', 'changing'], ['ever-changing', 'changing'], ['navigate the complexities', 'handle'], ['seamlessly', '(cut it or say how)'], ['robust', 'name what makes it strong'],
  ['cutting-edge', 'name the technology'], ['leverage', 'use'], ['leveraged', 'used'], ['leveraging', 'using'], ['synergy', '(cut it)'], ['synergies', '(cut it)'],
  ['results-driven', 'show a result instead'], ['results-oriented', 'show a result instead'], ['detail-oriented', 'give an example of catching an error'], ['team player', 'show a team result'],
  ['go-getter', '(cut it)'], ['self-starter', 'show something you started'], ['think outside the box', 'describe the idea'], ['proven track record', 'give the numbers'],
  ['passionate about', 'say what you did about it'], ['highly motivated', '(cut it)'], ['dynamic', '(cut it)'], ['innovative', 'name the innovation'], ['spearheaded', 'led'],
  ['foster', 'build'], ['fostered', 'built'], ['elevate', 'improve'], ['elevated', 'improved'], ['showcase', 'show'], ['showcased', 'showed'], ['harness', 'use'], ['harnessed', 'used'],
  ['unlock', 'enable'], ['unlocked', 'enabled'], ['realm', 'area'], ['landscape', 'market / field'], ['pivotal', 'key'], ['meticulous', 'careful'], ['meticulously', 'carefully'],
  ['i am writing to express my interest', 'start with why this role'], ['i am excited to apply', 'start with a specific reason'], ['i believe i would be a great fit', 'show the fit with one example'],
  ['wear many hats', 'list the roles'], ['hit the ground running', 'say what you would do first'], ['best-in-class', 'give the benchmark'], ['world-class', 'give the evidence'],
  ['stakeholders across the organization', 'name the teams'], ['drive impactful', 'say the impact'], ['impactful', 'say the impact'], ['transformative', 'say what changed'],
];
export const WEAK = [
  ['responsible for', 'Led / Ran / Owned'], ['duties included', 'Start with an action verb'], ['helped', 'Built / Improved / Cut / Grew'], ['assisted with', 'Supported → better: what you did'],
  ['worked on', 'Built / Designed / Shipped'], ['involved in', 'Say your part'], ['participated in', 'Say your part'], ['tasked with', 'Delivered'], ['handled', 'Managed / Resolved (with a number)'],
  ['in charge of', 'Led'], ['was part of', 'Say your part'],
];
const STRONG = ['Led', 'Built', 'Cut', 'Grew', 'Launched', 'Shipped', 'Automated', 'Reduced', 'Increased', 'Designed', 'Negotiated', 'Resolved', 'Trained', 'Saved', 'Won', 'Improved', 'Created', 'Delivered'];
export const strongVerbs = () => STRONG;

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function check(text) {
  const t = String(text || '');
  const low = t.toLowerCase();
  const hits = [];
  for (const [p, fix] of CLICHES) {
    const re = new RegExp('\\b' + esc(p) + '\\b', 'gi'); let m;
    while ((m = re.exec(t))) hits.push({ kind: 'cliche', start: m.index, end: m.index + m[0].length, text: m[0], fix });
  }
  for (const [p, fix] of WEAK) {
    const re = new RegExp('\\b' + esc(p) + '\\b', 'gi'); let m;
    while ((m = re.exec(t))) hits.push({ kind: 'weak', start: m.index, end: m.index + m[0].length, text: m[0], fix });
  }
  const passiveRe = /\b(was|were|been|being|is|are)\s+(\w+ed)\b(\s+by\b)?/gi; let pm;
  while ((pm = passiveRe.exec(t))) if (pm[3] || /^(was|were)$/i.test(pm[1])) hits.push({ kind: 'passive', start: pm.index, end: pm.index + pm[0].length, text: pm[0], fix: 'Use active voice: say who did it' });
  // bullets
  const lines = t.split('\n');
  const bullets = lines.map(l => l.trim()).filter(l => /^([-•*▪●◦·]|\d+[.)])\s+/.test(l) || (l.length > 30 && /^[A-Z][a-z]+ed\b|^[A-Z][a-z]+s\b/.test(l)));
  const bulletIssues = [];
  for (const b of bullets) {
    const clean = b.replace(/^([-•*▪●◦·]|\d+[.)])\s+/, '');
    const words = clean.split(/\s+/).length;
    const issues = [];
    if (!/\d/.test(clean)) issues.push('no number');
    if (words > 32) issues.push(`long (${words} words)`);
    if (/^(i|my|we)\b/i.test(clean)) issues.push('starts with "I/We"');
    if (WEAK.some(([p]) => clean.toLowerCase().startsWith(p))) issues.push('weak opener');
    if (issues.length) bulletIssues.push({ text: clean, issues });
  }
  hits.sort((a, b) => a.start - b.start);
  const dedup = []; for (const h of hits) if (!dedup.length || h.start >= dedup[dedup.length - 1].end) dedup.push(h);
  const words = (t.match(/\S+/g) || []).length || 1;
  const penalty = dedup.filter(h => h.kind === 'cliche').length * 6 + dedup.filter(h => h.kind === 'weak').length * 5 + dedup.filter(h => h.kind === 'passive').length * 3
    + bulletIssues.reduce((a, b) => a + b.issues.length * 3, 0);
  const score = Math.max(0, Math.min(100, Math.round(100 - penalty * Math.max(0.5, Math.min(1.5, 250 / words)))));
  const numbered = bullets.filter(b => /\d/.test(b)).length;
  return { score, hits: dedup, bullets: bullets.length, bulletIssues, numberedShare: bullets.length ? Math.round(numbered / bullets.length * 100) : null, words, lowerHasAI: /as an ai|language model/i.test(low) };
}
