// Pure EMI logic, kept separate from the UI so it can be tested on its own.

export const LIMITS = {
  amount: { min: 1000, max: 100000000 },
  rate: { min: 0, max: 50 },
  maxMonths: 480, // 40 years
  fee: { min: 0, max: 10 },
};

/**
 * Standard reducing-balance EMI:
 *   EMI = P * r * (1+r)^n / ((1+r)^n - 1)
 * r = monthly rate, n = months. At 0% the formula divides by zero, so EMI = P / n.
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
 * Month-by-month amortization. `extra` is a fixed prepayment added to every EMI;
 * it goes entirely to principal, so the loan closes early.
 * The first EMI falls one month after `start` (a Date).
 */
export function buildSchedule({ principal, rate, months, extra = 0, start = new Date() }) {
  const r = rate / 12 / 100;
  const { emi } = calculateEmi(principal, rate, months);
  const rows = [];
  let balance = principal;
  let cumInterest = 0;
  let cumPrincipal = 0;

  for (let n = 1; n <= months && balance > 0.005; n++) {
    const interest = balance * r;
    let princ = emi - interest;
    let prepay = extra;
    if (princ + prepay >= balance - 0.005) {
      // final payment: clear whatever is left
      princ = Math.min(princ, balance);
      prepay = balance - princ;
    }
    balance = Math.max(0, balance - princ - prepay);
    if (balance < 0.005) balance = 0;
    cumInterest += interest;
    cumPrincipal += princ + prepay;
    rows.push({
      n,
      date: new Date(start.getFullYear(), start.getMonth() + n, 1),
      payment: interest + princ + prepay,
      interest,
      principal: princ,
      prepay,
      balance,
      cumInterest,
      cumPrincipal,
    });
  }
  return rows;
}

/** Everything the UI needs to show for one set of validated inputs. */
export function summarize({ amount, rate, months, fee = 0, extra = 0, start = new Date() }) {
  const base = calculateEmi(amount, rate, months);
  const rows = buildSchedule({ principal: amount, rate, months, extra, start });
  const totalInterest = rows.length ? rows[rows.length - 1].cumInterest : 0;
  const totalPaid = amount + totalInterest;
  const feeAmount = (amount * fee) / 100;
  return {
    emi: base.emi,
    rows,
    actualMonths: rows.length,
    totalInterest,
    totalPaid,
    feeAmount,
    totalCost: totalPaid + feeAmount,
    interestPct: totalPaid ? (totalInterest / totalPaid) * 100 : 0,
    interestSaved: Math.max(0, base.totalInterest - totalInterest),
    monthsSaved: Math.max(0, months - rows.length),
    payoffDate: rows.length ? rows[rows.length - 1].date : null,
    baseTotalInterest: base.totalInterest,
  };
}

/** Group monthly rows into loan years (months 1-12, 13-24, ...). */
export function groupByYear(rows) {
  const years = [];
  rows.forEach((row) => {
    const idx = Math.floor((row.n - 1) / 12);
    if (!years[idx]) years[idx] = { year: idx + 1, rows: [], payment: 0, interest: 0, principal: 0, balance: 0 };
    const y = years[idx];
    y.rows.push(row);
    y.payment += row.payment;
    y.interest += row.interest;
    y.principal += row.principal + row.prepay;
    y.balance = row.balance;
  });
  return years;
}

/** Schedule as CSV text. */
export function scheduleToCsv(rows) {
  const head = "Month,Date,Payment,Principal,Interest,Prepayment,Balance";
  const f = (n) => n.toFixed(2);
  const lines = rows.map((r) =>
    [r.n, r.date.toISOString().slice(0, 7), f(r.payment), f(r.principal), f(r.interest), f(r.prepay), f(r.balance)].join(",")
  );
  return [head, ...lines].join("\n");
}

/**
 * Validate raw form strings. Returns { errors, values }.
 * `values` is only trustworthy when `errors` is empty.
 */
export function validate({ amount, rate, tenure, tenureUnit, fee = "", extra = "" }) {
  const errors = {};
  const values = {};
  const blank = (s) => String(s).trim() === "";
  const num = (s) => (blank(s) ? NaN : Number(s));
  const grp = (n) => n.toLocaleString("en-IN");

  const a = num(amount);
  if (Number.isNaN(a)) errors.amount = "Enter the loan amount.";
  else if (a < LIMITS.amount.min || a > LIMITS.amount.max)
    errors.amount = `Amount must be between ${grp(LIMITS.amount.min)} and ${grp(LIMITS.amount.max)}.`;
  else values.amount = a;

  const r = num(rate);
  if (Number.isNaN(r)) errors.rate = "Enter the annual interest rate.";
  else if (r < LIMITS.rate.min || r > LIMITS.rate.max)
    errors.rate = `Rate must be between ${LIMITS.rate.min}% and ${LIMITS.rate.max}%.`;
  else values.rate = r;

  const t = num(tenure);
  const months = tenureUnit === "years" ? Math.round(t * 12 * 1e6) / 1e6 : t;
  if (Number.isNaN(t)) errors.tenure = "Enter the loan tenure.";
  else if (!Number.isInteger(months)) errors.tenure = "Tenure must be a whole number of months.";
  else if (months < 1 || months > LIMITS.maxMonths)
    errors.tenure = `Tenure must be between 1 month and ${LIMITS.maxMonths / 12} years.`;
  else values.months = months;

  // Optional fields: blank means 0.
  const fe = blank(fee) ? 0 : num(fee);
  if (Number.isNaN(fe) || fe < LIMITS.fee.min || fe > LIMITS.fee.max)
    errors.fee = `Fee must be between ${LIMITS.fee.min}% and ${LIMITS.fee.max}%.`;
  else values.fee = fe;

  const ex = blank(extra) ? 0 : num(extra);
  if (Number.isNaN(ex) || ex < 0) errors.extra = "Prepayment must be 0 or more.";
  else if (values.amount !== undefined && ex > values.amount) errors.extra = "Prepayment cannot exceed the loan amount.";
  else values.extra = ex;

  return { errors, values };
}
