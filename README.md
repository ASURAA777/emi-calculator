# Loan EMI Calculator

A small React component that takes a loan amount, annual interest rate and tenure, and shows the monthly EMI, total interest and total payment.

## Run it

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests for the EMI maths and validation
npm run build   # production build in dist/
```

## How it works

EMI uses the standard reducing-balance formula:

```
EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
```

- `P` is the principal, `r` the monthly rate (annual % / 12 / 100), `n` the number of months.
- Total payment = EMI * n, and total interest = total payment - P.
- At 0% interest the formula divides by zero, so that case is handled separately as `P / n`.

## Validation

| Field | Rule |
| --- | --- |
| Amount | Required, number, 1,000 to 10 crore |
| Rate | Required, number, 0% to 50% |
| Tenure | Required, in years or months, must come to a whole number of months, 1 month to 40 years |

Errors show after a field is touched (on blur), so the form is not red on first load. Results update live and are hidden while any field is invalid, rather than showing a misleading number.

## Structure

- `src/emi.js`: pure functions (`calculateEmi`, `validate`), no React, easy to test.
- `src/emi.test.js`: tests using Node's built-in test runner, no extra dependencies. Includes a hand-checkable case (10,00,000 at 10% for 5 years gives about 21,247.04).
- `src/EmiCalculator.jsx`: the UI component. Labels, `aria-invalid` and `role="alert"` errors, and an `aria-live` results area keep it accessible.

## Assumptions and limits

- Currency is shown as INR with Indian digit grouping; change `fmt` in `EmiCalculator.jsx` for another locale.
- EMI is computed from exact (unrounded) values. Real lenders round the EMI to the rupee, so their totals can differ by a few rupees.
- No amortization schedule or charts. I kept scope to what was asked.
