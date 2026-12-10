// Pure EMI logic, kept separate from the UI so it can be tested on its own.

export const LIMITS = {
  amount: { min: 1000, max: 100000000 }, // currency units
  rate: { min: 0, max: 50 }, // % per annum
  tenureYears: { min: 1 / 12, max: 40 }, // at least one month
};

/**
 * Standard reducing-balance EMI:
 *   EMI = P * r * (1+r)^n / ((1+r)^n - 1)
 * where r is the monthly rate and n the number of months.
 * A 0% rate is a special case (the formula divides by zero): EMI = P / n.
 */
export function calculateEmi(principal, annualRatePercent, months) {
  const r = annualRatePercent / 12 / 100;
  const emi =
    r === 0
      ? principal / months
      : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  const totalPayment = emi * months;
  return { emi, totalPayment, totalInterest: totalPayment - principal };
}

/**
 * Validate raw form strings. Returns { errors, values }.
 * `errors` has a message per invalid field; `values` is only trustworthy
 * when `errors` is empty.
 */
export function validate({ amount, rate, tenure, tenureUnit }) {
  const errors = {};
  const values = {};

  const num = (s) => (String(s).trim() === "" ? NaN : Number(s));

  const a = num(amount);
  if (Number.isNaN(a)) errors.amount = "Enter the loan amount.";
  else if (a < LIMITS.amount.min || a > LIMITS.amount.max)
    errors.amount = `Amount must be between ${LIMITS.amount.min.toLocaleString("en-IN")} and ${LIMITS.amount.max.toLocaleString("en-IN")}.`;
  else values.amount = a;

  const r = num(rate);
  if (Number.isNaN(r)) errors.rate = "Enter the annual interest rate.";
  else if (r < LIMITS.rate.min || r > LIMITS.rate.max)
    errors.rate = `Rate must be between ${LIMITS.rate.min}% and ${LIMITS.rate.max}%.`;
  else values.rate = r;

  const t = num(tenure);
  const inYears = tenureUnit === "years";
  const months = inYears ? t * 12 : t;
  if (Number.isNaN(t)) errors.tenure = "Enter the loan tenure.";
  else if (!Number.isInteger(months))
    errors.tenure = inYears
      ? "Tenure must be a whole number of months (e.g. 2.5 years is fine, 2.55 is not)."
      : "Tenure must be a whole number of months.";
  else if (months < 1 || months > LIMITS.tenureYears.max * 12)
    errors.tenure = `Tenure must be between 1 month and ${LIMITS.tenureYears.max} years.`;
  else values.months = months;

  return { errors, values };
}
