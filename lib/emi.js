// Standard reducing-balance EMI. Rate is annual percent, tenure in years.
export function calcEmi(principal, annualRate, years) {
  const n = Math.round(years * 12);
  const r = annualRate / 12 / 100;
  if (!(principal > 0) || !(n > 0)) return { emi: 0, total: 0, interest: 0 };
  const emi = r > 0
    ? (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
    : principal / n;
  const total = emi * n;
  return { emi, total, interest: total - principal };
}

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const money = (n) => '₹' + inr.format(Math.round(n));
