// Salary parsing and normalization for US, CA, IN, MX. Pure functions (browser + Node).
const PERIOD_FACTOR = { hour: 2080, day: 260, week: 52, month: 12, year: 1 };
const CUR = { US: 'USD', CA: 'CAD', IN: 'INR', MX: 'MXN' };

function num(s) { return parseFloat(String(s).replace(/,/g, '')); }

// Finds the first salary mention. Returns null if none.
export function parseSalary(text, country = 'US') {
  if (!text) return null;
  const t = String(text).replace(/–|—|–|—/g, '-').replace(/\s+/g, ' ');

  // India: lakhs / LPA / crore
  const lakh = t.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(lpa|lakhs?|lacs?|l\b|cr(?:ore)?s?)(?:\s*(?:p\.?a\.?|per annum|\/\s*yr|a year|per year))?/i)
    || t.match(/(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)\s*(lpa|lakhs?|lacs?|l\b|cr(?:ore)?s?)/i)
    || t.match(/\b(\d+(?:\.\d+)?)\s*(lpa)\b/i);
  if (lakh) {
    const unitRaw = (lakh[3] && isNaN(lakh[3]) ? lakh[3] : lakh[2]).toLowerCase();
    const mult = unitRaw.startsWith('cr') ? 1e7 : 1e5;
    const a = num(lakh[1]); const b = lakh[3] && isNaN(lakh[3]) ? num(lakh[2]) : a;
    return finish(a * mult, b * mult, 'year', 'INR', lakh[0]);
  }

  // Generic money with optional k, range and period
  const re = /(C\$|CA\$|MX\$|US\$|\$|₹|rs\.?|inr|usd|cad|mxn)\s?(\d[\d,]*(?:\.\d+)?)\s*(k|K|M)?(?![a-zA-Z])(?:\s*(?:-|to)\s*(?:C\$|CA\$|MX\$|US\$|\$|₹|rs\.?)?\s?(\d[\d,]*(?:\.\d+)?)\s*(k|K|M)?(?![a-zA-Z]))?\s*(?:(?:per|an|a|\/)\s*)?(hour|hr|h\b|day|week|wk|month|mo\b|year|yr|annum|annually|monthly|weekly|hourly|daily|mensuales?|al mes|por hora|anuales?)?/i;
  const m = t.match(re);
  if (m) {
    const k1 = m[3] ? (m[3] === 'M' ? 1e6 : 1e3) : 1;
    const k2 = m[5] ? (m[5] === 'M' ? 1e6 : 1e3) : (m[3] && m[4] ? k1 : 1);
    let a = num(m[2]) * k1, b = m[4] ? num(m[4]) * k2 : a;
    const sym = m[1].toLowerCase();
    let currency = sym.includes('c') && sym.includes('$') || sym === 'cad' ? 'CAD'
      : sym.includes('mx') ? 'MXN' : sym === '₹' || sym.startsWith('rs') || sym === 'inr' ? 'INR'
      : sym.startsWith('us') ? 'USD' : (country === 'MX' ? 'MXN' : country === 'CA' ? 'CAD' : 'USD');
    let period = periodOf(m[6]);
    if (!period) period = guessPeriod(Math.max(a, b), currency, t);
    if (a < 1) return null;
    return finish(a, b, period, currency, m[0].trim());
  }

  // Bare numbers with a period word, e.g. "15,000 per month" or "salary 20000 - 25000 monthly"
  const bare = t.match(/(\d[\d,]{3,}(?:\.\d+)?)\s*(?:-|to)?\s*(\d[\d,]{3,})?\s*(?:per|a|\/)?\s*(month|year|annum|hour|week|monthly|annually|mensual(?:es)?)/i);
  if (bare && /salary|pay|stipend|ctc|sueldo|salario|compensation|wage/i.test(t)) {
    const a = num(bare[1]), b = bare[2] ? num(bare[2]) : a;
    return finish(a, b, periodOf(bare[3]) || 'month', CUR[country] || 'USD', bare[0]);
  }
  return null;
}

function periodOf(w) {
  if (!w) return null; w = w.toLowerCase();
  if (/^(hour|hr|h|hourly|por hora)$/.test(w)) return 'hour';
  if (/^(day|daily)$/.test(w)) return 'day';
  if (/^(week|wk|weekly)$/.test(w)) return 'week';
  if (/^(month|mo|monthly|mensuales?|mensual|al mes)$/.test(w)) return 'month';
  if (/^(year|yr|annum|annually|anuales?)$/.test(w)) return 'year';
  return null;
}
function guessPeriod(v, currency, text) {
  if (/\b(lpa|p\.a\.|per annum|ctc)\b/i.test(text)) return 'year';
  if (currency === 'INR') return v < 200000 ? 'month' : 'year';
  if (currency === 'MXN') return v < 150000 ? 'month' : 'year';
  return v < 200 ? 'hour' : v < 15000 ? 'month' : 'year';
}
function finish(a, b, period, currency, text) {
  const min = Math.min(a, b), max = Math.max(a, b), f = PERIOD_FACTOR[period];
  return { min, max, period, currency, annualMin: min * f, annualMax: max * f, annualMid: (min + max) / 2 * f, monthlyMid: (min + max) / 2 * f / 12, text };
}

export function formatMoney(n, currency = 'USD', compact = true) {
  if (n == null || isNaN(n)) return '—';
  if (currency === 'INR' && compact) {
    if (n >= 1e7) return '₹' + trim(n / 1e7) + ' Cr';
    if (n >= 1e5) return '₹' + trim(n / 1e5) + 'L';
    return '₹' + Math.round(n).toLocaleString('en-IN');
  }
  const sym = { USD: '$', CAD: 'C$', MXN: 'MX$', INR: '₹' }[currency] || '';
  if (compact && n >= 10000) return sym + trim(n / 1000) + 'k';
  return sym + Math.round(n).toLocaleString(currency === 'MXN' ? 'es-MX' : 'en-US');
}
function trim(x) { return (Math.round(x * 10) / 10).toString(); }

export function formatRange(s, mode = 'annual') {
  if (!s) return 'Not listed';
  if (mode === 'monthly') return formatMoney(s.annualMin / 12, s.currency) + (s.annualMax > s.annualMin ? '–' + formatMoney(s.annualMax / 12, s.currency) : '') + ' /mo';
  return formatMoney(s.annualMin, s.currency) + (s.annualMax > s.annualMin ? '–' + formatMoney(s.annualMax, s.currency) : '') + ' /yr';
}
