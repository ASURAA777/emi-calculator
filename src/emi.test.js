import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateEmi, buildSchedule, summarize, groupByYear, scheduleToCsv, validate } from "./emi.js";

const close = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);
const start = new Date(2026, 0, 1);

test("known EMI: 10,00,000 at 10% for 5 years", () => {
  const { emi, totalInterest, totalPayment } = calculateEmi(1000000, 10, 60);
  close(emi, 21247.04);
  close(totalPayment, emi * 60);
  close(totalInterest, 274822.4, 1);
});

test("0% interest splits principal evenly", () => {
  const { emi, totalInterest } = calculateEmi(120000, 0, 12);
  close(emi, 10000);
  close(totalInterest, 0);
});

test("schedule amortizes to zero and matches the formula's interest", () => {
  const rows = buildSchedule({ principal: 1000000, rate: 10, months: 60, start });
  assert.equal(rows.length, 60);
  assert.equal(rows[59].balance, 0);
  close(rows[59].cumInterest, calculateEmi(1000000, 10, 60).totalInterest, 0.5);
  close(rows[0].interest, 1000000 * 0.1 / 12);
  assert.equal(rows[0].date.getMonth(), 1); // first EMI one month after start
});

test("prepayment shortens the loan and saves interest", () => {
  const s = summarize({ amount: 1000000, rate: 10, months: 60, extra: 5000, start });
  assert.ok(s.monthsSaved > 0);
  assert.ok(s.interestSaved > 0);
  assert.equal(s.rows[s.rows.length - 1].balance, 0);
  // principal repaid always equals the loan amount
  close(s.rows[s.rows.length - 1].cumPrincipal, 1000000, 0.01);
});

test("no prepayment saves nothing", () => {
  const s = summarize({ amount: 500000, rate: 9, months: 36, start });
  close(s.interestSaved, 0, 0.5);
  assert.equal(s.monthsSaved, 0);
});

test("processing fee is a percentage of the principal", () => {
  const s = summarize({ amount: 200000, rate: 8, months: 24, fee: 2, start });
  close(s.feeAmount, 4000);
  close(s.totalCost, s.totalPaid + 4000);
});

test("yearly grouping sums to the totals", () => {
  const s = summarize({ amount: 800000, rate: 9, months: 30, start });
  const years = groupByYear(s.rows);
  assert.equal(years.length, 3);
  close(years.reduce((a, y) => a + y.interest, 0), s.totalInterest, 0.01);
});

test("CSV has a header and one line per month", () => {
  const rows = buildSchedule({ principal: 100000, rate: 12, months: 6, start });
  assert.equal(scheduleToCsv(rows).split("\n").length, 7);
});

test("valid input passes", () => {
  const { errors, values } = validate({ amount: "500000", rate: "8.5", tenure: "3", tenureUnit: "years" });
  assert.deepEqual(errors, {});
  assert.equal(values.months, 36);
  assert.equal(values.fee, 0);
  assert.equal(values.extra, 0);
});

test("empty, negative and out-of-range inputs are rejected", () => {
  const { errors } = validate({ amount: "", rate: "-1", tenure: "0", tenureUnit: "months" });
  assert.ok(errors.amount && errors.rate && errors.tenure);
});

test("non-numeric and over-limit values are rejected", () => {
  const { errors } = validate({ amount: "abc", rate: "99", tenure: "50", tenureUnit: "years" });
  assert.ok(errors.amount && errors.rate && errors.tenure);
});

test("fractional months rejected, half years accepted", () => {
  assert.ok(validate({ amount: "5000", rate: "5", tenure: "2.55", tenureUnit: "years" }).errors.tenure);
  assert.deepEqual(validate({ amount: "5000", rate: "5", tenure: "2.5", tenureUnit: "years" }).errors, {});
});

test("optional fields are validated when present", () => {
  const bad = validate({ amount: "5000", rate: "5", tenure: "2", tenureUnit: "years", fee: "20", extra: "99999" });
  assert.ok(bad.errors.fee && bad.errors.extra);
});
