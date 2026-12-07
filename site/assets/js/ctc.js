// India CTC → take-home, new tax regime, FY 2026-27 (AY 2027-28). Pure (browser + Node).
// Slabs and rebate as per Finance Act 2025, carried forward. Estimates only — not tax advice.

export const FY = 'FY 2026-27';
export const SLABS = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]];
export const STD_DEDUCTION = 75000;
export const REBATE_LIMIT = 1200000; // taxable income up to this → zero tax (87A, max ₹60,000)
export const PT_BY_STATE = { 'Maharashtra': 2500, 'Karnataka': 2400, 'Tamil Nadu': 2500, 'Telangana': 2400, 'Andhra Pradesh': 2400, 'West Bengal': 2400, 'Gujarat': 2400, 'Kerala': 2500, 'Madhya Pradesh': 2500, 'Odisha': 2400, 'Assam': 2500, 'Delhi': 0, 'Haryana': 0, 'Uttar Pradesh': 0, 'Rajasthan': 0, 'Punjab': 2400, 'Other / not sure': 2400 };

export function slabTax(income) {
  let tax = 0, prev = 0;
  for (const [upto, rate] of SLABS) {
    if (income > prev) tax += (Math.min(income, upto) - prev) * rate;
    prev = upto;
  }
  return tax;
}

function surchargeRate(i) { return i > 20000000 ? 0.25 : i > 10000000 ? 0.15 : i > 5000000 ? 0.10 : 0; }

/** Income tax incl. 87A rebate, marginal relief, surcharge (with marginal relief) and 4% cess. */
export function incomeTax(taxable) {
  taxable = Math.max(0, Math.round(taxable));
  let tax = slabTax(taxable);
  if (taxable <= REBATE_LIMIT) tax = 0;
  else tax = Math.min(tax, taxable - REBATE_LIMIT); // marginal relief just above ₹12L
  let sur = tax * surchargeRate(taxable);
  for (const th of [5000000, 10000000, 20000000]) {
    if (taxable > th && surchargeRate(taxable) === surchargeRate(th + 1)) {
      const atTh = slabTax(th) * (1 + surchargeRate(th));
      if (tax + sur > atTh + (taxable - th)) sur = Math.max(0, atTh + (taxable - th) - tax);
    }
  }
  const cess = (tax + sur) * 0.04;
  return { tax: Math.round(tax), surcharge: Math.round(sur), cess: Math.round(cess), total: Math.round(tax + sur + cess) };
}

/**
 * o: { ctc, basicPct=40, pf:'full'|'capped'|'none', gratuity=true, variable=0, insurance=0, pt=2400, employerNps=0 }
 * Amounts are annual rupees.
 */
export function takeHome(o) {
  const ctc = +o.ctc || 0;
  const basic = ctc * (o.basicPct ?? 40) / 100;
  const pfOn = o.pf !== 'none';
  const pf = !pfOn ? 0 : o.pf === 'capped' ? Math.min(basic, 180000) * 0.12 : basic * 0.12;
  const gratuity = o.gratuity === false ? 0 : basic * 0.0481;
  const variable = +o.variable || 0, insurance = +o.insurance || 0, nps = +o.employerNps || 0;
  const pt = o.pt ?? 2400;
  const gross = Math.max(0, ctc - pf - gratuity - insurance - nps); // salary actually paid (incl. variable)
  const fixedGross = Math.max(0, gross - variable);
  // New regime allows the standard deduction and employer NPS (80CCD(2)); professional tax is not deductible.
  const taxable = Math.max(0, gross - STD_DEDUCTION);
  const t = incomeTax(taxable);
  const tFixed = incomeTax(Math.max(0, fixedGross - STD_DEDUCTION));
  const monthlyInHand = (fixedGross - pf - pt - tFixed.total) / 12;
  const variableNet = variable - (t.total - tFixed.total);
  return {
    ctc, basic, employerPF: pf, employeePF: pf, gratuity, insurance, employerNps: nps, variable, pt,
    gross, fixedGross, taxable, tax: t,
    monthlyInHand: Math.round(monthlyInHand), variableNet: Math.round(variableNet),
    yearInHand: Math.round(monthlyInHand * 12 + variableNet),
    effectiveRate: gross ? t.total / gross : 0,
    // what you keep vs CTC, counting PF (yours, retirement) as savings
    inHandShare: ctc ? (monthlyInHand * 12 + variableNet) / ctc : 0,
  };
}

/** Parse "18 LPA", "₹18,00,000", "1.2 Cr", "1800000" → rupees per year. */
export function parseCtc(s) {
  const t = String(s || '').toLowerCase().replace(/[,₹\s]/g, '').replace(/rs\.?|inr/g, '');
  const m = t.match(/^(\d+(?:\.\d+)?)(lpa|lakhs?|lacs?|l|cr|crores?|k)?/);
  if (!m) return 0;
  const n = parseFloat(m[1]); const u = m[2] || '';
  if (/^(lpa|lakh|lakhs|lac|lacs|l)$/.test(u)) return n * 100000;
  if (/^(cr|crore|crores)$/.test(u)) return n * 10000000;
  if (u === 'k') return n * 1000;
  return n < 1000 ? n * 100000 : n; // "18" on its own means 18 LPA
}

export const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
export const lakhs = n => n >= 10000000 ? '₹' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' Cr' : '₹' + (n / 100000).toFixed(2).replace(/\.?0+$/, '') + ' L';
