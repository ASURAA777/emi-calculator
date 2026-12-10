# Loan EMI Calculator

**Live demo: https://asuraa777.github.io/emi-calculator/**

A full-featured loan EMI calculator built with React and Vite. Enter an amount, interest rate and tenure to get the monthly EMI, total interest and the full repayment schedule, then see how prepayments change the cost.

## Run it

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests for the maths and validation
npm run build   # production build in dist/
```

## Features

**Core**
- Monthly EMI, total interest, total payment, with live updates as you type
- Loan amount, interest rate and tenure (in years or months), each with a number field and a synced slider
- Input validation with inline messages (required, numeric, range, whole months), shown after a field is touched

**Beyond the brief**
- Full amortization schedule, yearly with expandable months, or monthly. Export to CSV or print
- Extra monthly prepayment: shows interest saved and how much sooner the loan ends
- Processing fee and an all-in cost figure
- Balance-over-time chart with hover tooltip, plus a principal vs interest donut (hand-written SVG, no chart library)
- Loan type presets (home, car, personal, education)
- Currency switch (INR, USD, EUR, GBP) with correct number formatting
- Compare up to 4 saved scenarios side by side; the cheapest is highlighted (kept in localStorage)
- Shareable link: the inputs are encoded in the URL hash
- Royal dark theme (deep violet, burgundy and gold) with an ivory-and-gold light mode; remembers your choice
- Responsive layout, keyboard and screen-reader friendly (labels, `aria-invalid`, `role="alert"`, live results), reduced-motion support

## How the maths works

```
EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
```

`P` is the principal, `r` the monthly rate (annual % / 12 / 100), `n` the number of months. At 0% interest the formula divides by zero, so that case is handled as `P / n`. With a prepayment, the schedule is simulated month by month: interest = balance * r, the rest of the EMI plus the extra amount reduce the principal, and the loan closes when the balance reaches zero.

## Validation rules

| Field | Rule |
| --- | --- |
| Amount | Required, 1,000 to 10 crore |
| Rate | Required, 0% to 50% |
| Tenure | Required, a whole number of months, 1 month to 40 years |
| Processing fee | Optional, 0% to 10% |
| Prepayment | Optional, 0 up to the loan amount |

## Structure

```
src/emi.js            pure logic: calculateEmi, buildSchedule, summarize, validate
src/emi.test.js       13 tests (Node's built-in runner, no extra dependencies)
src/format.js         currency and date formatting
src/hooks.js          animated numbers, localStorage state
src/EmiCalculator.jsx the main component
src/components/       Field, Donut, BalanceChart, Schedule, Scenarios
```

The calculation code has no React in it, so it is easy to test and reuse.

## Assumptions

- EMI is computed from exact values. Lenders usually round the EMI, so their totals can differ by a few rupees.
- Interest is compounded monthly on the reducing balance, the usual convention for retail loans.
- The first EMI is due one month after the chosen start month.
- Changing currency changes formatting and slider ranges only; it does not convert the amount.
