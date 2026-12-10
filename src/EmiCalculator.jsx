import { useMemo, useState } from "react";
import { calculateEmi, validate } from "./emi.js";

const fmt = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

export default function EmiCalculator() {
  const [form, setForm] = useState({ amount: "500000", rate: "9", tenure: "5", tenureUnit: "years" });
  const [touched, setTouched] = useState({});

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  const { errors, values } = useMemo(() => validate(form), [form]);
  const valid = Object.keys(errors).length === 0;

  // Results are recomputed live; they only render while every field is valid.
  const result = useMemo(
    () => (valid ? calculateEmi(values.amount, values.rate, values.months) : null),
    [valid, values]
  );

  const field = (id, label, props) => {
    const showError = touched[id] && errors[id];
    return (
      <div className="field">
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          inputMode="decimal"
          value={form[id]}
          onChange={set(id)}
          onBlur={blur(id)}
          aria-invalid={Boolean(showError)}
          aria-describedby={showError ? `${id}-err` : undefined}
          {...props}
        />
        {showError && (
          <p className="error" id={`${id}-err`} role="alert">
            {errors[id]}
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="card" aria-labelledby="title">
      <h1 id="title">Loan EMI Calculator</h1>

      <form onSubmit={(e) => e.preventDefault()} noValidate>
        {field("amount", "Loan amount (₹)", { placeholder: "e.g. 500000" })}
        {field("rate", "Interest rate (% per year)", { placeholder: "e.g. 9" })}

        <div className="field">
          <label htmlFor="tenure">Tenure</label>
          <div className="row">
            <input
              id="tenure"
              inputMode="decimal"
              value={form.tenure}
              onChange={set("tenure")}
              onBlur={blur("tenure")}
              aria-invalid={Boolean(touched.tenure && errors.tenure)}
              aria-describedby={touched.tenure && errors.tenure ? "tenure-err" : undefined}
            />
            <select aria-label="Tenure unit" value={form.tenureUnit} onChange={set("tenureUnit")}>
              <option value="years">Years</option>
              <option value="months">Months</option>
            </select>
          </div>
          {touched.tenure && errors.tenure && (
            <p className="error" id="tenure-err" role="alert">
              {errors.tenure}
            </p>
          )}
        </div>
      </form>

      <div className="results" aria-live="polite">
        {result ? (
          <>
            <div className="primary">
              <span>Monthly EMI</span>
              <strong>{fmt(result.emi)}</strong>
            </div>
            <dl>
              <div>
                <dt>Total interest</dt>
                <dd>{fmt(result.totalInterest)}</dd>
              </div>
              <div>
                <dt>Total payment</dt>
                <dd>{fmt(result.totalPayment)}</dd>
              </div>
              <div>
                <dt>Number of EMIs</dt>
                <dd>{values.months}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="hint">Fix the highlighted fields to see your EMI.</p>
        )}
      </div>
    </section>
  );
}
