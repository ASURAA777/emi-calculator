import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateEmi, validate } from "./emi.js";

const close = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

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

test("valid input passes", () => {
  const { errors, values } = validate({ amount: "500000", rate: "8.5", tenure: "3", tenureUnit: "years" });
  assert.deepEqual(errors, {});
  assert.equal(values.months, 36);
});

test("empty, negative and out-of-range inputs are rejected", () => {
  const { errors } = validate({ amount: "", rate: "-1", tenure: "0", tenureUnit: "months" });
  assert.ok(errors.amount && errors.rate && errors.tenure);
});

test("non-numeric and over-limit values are rejected", () => {
  const { errors } = validate({ amount: "abc", rate: "99", tenure: "50", tenureUnit: "years" });
  assert.ok(errors.amount && errors.rate && errors.tenure);
});

test("fractional months are rejected, half years accepted", () => {
  assert.ok(validate({ amount: "5000", rate: "5", tenure: "2.55", tenureUnit: "years" }).errors.tenure);
  assert.deepEqual(validate({ amount: "5000", rate: "5", tenure: "2.5", tenureUnit: "years" }).errors, {});
});
