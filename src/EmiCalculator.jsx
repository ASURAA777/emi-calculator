import { useEffect, useMemo, useState } from "react";
import Field from "./components/Field.jsx";
import Donut from "./components/Donut.jsx";
import BalanceChart from "./components/BalanceChart.jsx";
import Schedule from "./components/Schedule.jsx";
import Scenarios from "./components/Scenarios.jsx";
import { summarize, validate } from "./emi.js";
import { CURRENCIES, formatDuration, money, monthYear } from "./format.js";
import { useAnimatedNumber, useLocalStorage } from "./hooks.js";

const PRESETS = [
  { id: "home", label: "Home", icon: "🏠", amount: 5000000, rate: 8.5, tenure: 20, fee: 0.5 },
  { id: "car", label: "Car", icon: "🚗", amount: 800000, rate: 9.5, tenure: 5, fee: 1 },
  { id: "personal", label: "Personal", icon: "💳", amount: 300000, rate: 12.5, tenure: 3, fee: 2 },
  { id: "education", label: "Education", icon: "🎓", amount: 1000000, rate: 9, tenure: 7, fee: 0 },
];

const thisMonth = () => new Date().toISOString().slice(0, 7);
const DEFAULTS = { amount: "2500000", rate: "8.5", tenure: "15", tenureUnit: "years", fee: "0.5", extra: "0", start: thisMonth(), currency: "INR" };
const KEYS = Object.keys(DEFAULTS);

function readHash() {
  try {
    const p = new URLSearchParams(window.location.hash.slice(1));
    const out = {};
    KEYS.forEach((k) => p.has(k) && (out[k] = p.get(k)));
    if (out.currency && !CURRENCIES[out.currency]) delete out.currency;
    if (out.tenureUnit && !["years", "months"].includes(out.tenureUnit)) delete out.tenureUnit;
    return out;
  } catch {
    return {};
  }
}

export default function EmiCalculator() {
  const [form, setForm] = useState(() => ({ ...DEFAULTS, ...readHash() }));
  const [touched, setTouched] = useState({});
  // The royal dark look is the default; the choice is remembered.
  const [theme, setTheme] = useLocalStorage("emi-theme-v2", "dark");
  const [scenarios, setScenarios] = useLocalStorage("emi-scenarios", []);
  const [toast, setToast] = useState("");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const cur = CURRENCIES[form.currency];
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));

  const { errors, values } = useMemo(() => validate(form), [form]);
  const valid = Object.keys(errors).length === 0;
  const startDate = useMemo(() => {
    const [y, m] = form.start.split("-").map(Number);
    return y && m ? new Date(y, m - 1, 1) : new Date();
  }, [form.start]);

  const result = useMemo(() => (valid ? summarize({ ...values, start: startDate }) : null), [valid, values, startDate]);

  const emiShown = useAnimatedNumber(result?.emi ?? 0);
  const m = (v, o) => money(v, form.currency, o);

  const switchUnit = (unit) => {
    if (unit === form.tenureUnit) return;
    const t = Number(form.tenure);
    setForm((f) => ({
      ...f,
      tenureUnit: unit,
      tenure: Number.isFinite(t) && f.tenure !== "" ? String(unit === "months" ? Math.round(t * 12) : +(t / 12).toFixed(2)) : f.tenure,
    }));
  };

  const applyPreset = (p) => {
    const amount = Math.max(1000, Math.round((p.amount * cur.scale) / 1000) * 1000);
    setForm((f) => ({ ...f, amount: String(amount), rate: String(p.rate), tenure: String(p.tenure), tenureUnit: "years", fee: String(p.fee), extra: "0" }));
    setTouched({});
  };

  const reset = () => {
    setForm({ ...DEFAULTS, start: thisMonth(), currency: form.currency });
    setTouched({});
  };

  const share = async () => {
    const hash = new URLSearchParams(form).toString();
    const url = `${window.location.origin}${window.location.pathname}#${hash}`;
    window.history.replaceState(null, "", `#${hash}`);
    try {
      await navigator.clipboard.writeText(url);
      setToast("Link copied to clipboard");
    } catch {
      setToast("Link is in the address bar");
    }
  };

  const saveScenario = () => {
    if (!result) return;
    if (scenarios.length >= 4) return setToast("Up to 4 scenarios. Remove one first.");
    const label = `${m(values.amount, { compact: true })} · ${values.rate}% · ${formatDuration(values.months)}`;
    setScenarios((s) => [
      ...s,
      { id: Date.now(), label, currency: form.currency, form, emi: result.emi, totalInterest: result.totalInterest, totalCost: result.totalCost, months: result.actualMonths },
    ]);
    setToast("Scenario saved");
  };

  const loadScenario = (s) => {
    setForm({ ...DEFAULTS, ...s.form });
    setTouched({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const years = values.months ? values.months / 12 : 0;

  return (
    <div className="shell">
      <div className="bg" aria-hidden="true"><i /><i /><i /></div>

      <header className="topbar no-print">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18h18M4 18 3 7l5 4 4-6 4 6 5-4-1 11" /></svg>
          </span>
          <div>
            <h1>Loan EMI Calculator</h1>
            <p>Plan your loan, see the true cost, and pay it off sooner</p>
          </div>
        </div>
        <div className="top-actions">
          <select aria-label="Currency" value={form.currency} onChange={(e) => set("currency")(e.target.value)}>
            {Object.entries(CURRENCIES).map(([code, c]) => (
              <option key={code} value={code}>{c.symbol} {code}</option>
            ))}
          </select>
          <button className="icon-btn" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle dark mode" title="Toggle theme">
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="panel inputs no-print" aria-label="Loan details">
          <div className="chips" role="group" aria-label="Loan type presets">
            {PRESETS.map((p) => (
              <button key={p.id} className="chip" onClick={() => applyPreset(p)}>
                <span aria-hidden="true">{p.icon}</span> {p.label}
              </button>
            ))}
          </div>

          <Field
            id="amount" label="Loan amount" value={form.amount} onChange={set("amount")} onBlur={blur("amount")}
            error={errors.amount} touched={touched.amount} prefix={cur.symbol}
            sliderMin={1000} sliderMax={cur.sliderMax} step={cur.sliderStep}
            minLabel={m(1000, { compact: true })} maxLabel={m(cur.sliderMax, { compact: true })}
          />
          <Field
            id="rate" label="Interest rate (per year)" value={form.rate} onChange={set("rate")} onBlur={blur("rate")}
            error={errors.rate} touched={touched.rate} suffix="%"
            sliderMin={0} sliderMax={30} step={0.1} minLabel="0%" maxLabel="30%"
          />
          <Field
            id="tenure" label="Tenure" value={form.tenure} onChange={set("tenure")} onBlur={blur("tenure")}
            error={errors.tenure} touched={touched.tenure} suffix={form.tenureUnit === "years" ? "yrs" : "mos"}
            sliderMin={1} sliderMax={form.tenureUnit === "years" ? 30 : 360} step={1}
            minLabel={form.tenureUnit === "years" ? "1 yr" : "1 mo"} maxLabel={form.tenureUnit === "years" ? "30 yrs" : "360 mos"}
          >
            <div className="seg small" role="group" aria-label="Tenure unit">
              {["years", "months"].map((u) => (
                <button key={u} className={form.tenureUnit === u ? "on" : ""} aria-pressed={form.tenureUnit === u} onClick={() => switchUnit(u)}>
                  {u === "years" ? "Yrs" : "Mos"}
                </button>
              ))}
            </div>
          </Field>

          <details className="advanced" open={Boolean(Number(form.extra)) || undefined}>
            <summary>Advanced options</summary>
            <Field
              id="extra" label="Extra monthly prepayment" value={form.extra} onChange={set("extra")} onBlur={blur("extra")}
              error={errors.extra} touched={touched.extra} prefix={cur.symbol}
              sliderMin={0} sliderMax={Math.max(10000, Math.round(cur.sliderMax / 100))} step={cur.sliderStep / 10}
              hint="Paid on top of every EMI, straight against the principal."
            />
            <Field
              id="fee" label="Processing fee" value={form.fee} onChange={set("fee")} onBlur={blur("fee")}
              error={errors.fee} touched={touched.fee} suffix="%"
              sliderMin={0} sliderMax={5} step={0.1} hint="One-time charge, as a percentage of the loan."
            />
            <div className="field">
              <label htmlFor="start">First EMI after</label>
              <div className="input-wrap">
                <input id="start" type="month" value={form.start} onChange={(e) => set("start")(e.target.value || thisMonth())} />
              </div>
            </div>
          </details>

          <div className="btn-row">
            <button className="btn ghost" onClick={reset}>Reset</button>
            <button className="btn ghost" onClick={share}>Copy share link</button>
          </div>
        </section>

        <div className="results-col">
          {result ? (
            <>
              <section className="panel hero" aria-live="polite">
                <div className="hero-main">
                  <span className="eyebrow">Your monthly EMI</span>
                  <div className="emi">{m(emiShown)}</div>
                  <p className="sub">
                    for {formatDuration(result.actualMonths)}
                    {result.monthsSaved > 0 && <span className="tag good">{formatDuration(result.monthsSaved)} sooner</span>}
                    {result.payoffDate && <> · debt-free by <strong>{monthYear(result.payoffDate)}</strong></>}
                  </p>
                </div>
                <Donut principal={values.amount} interest={result.totalInterest} />
              </section>

              <div className="stats">
                <Stat label="Total interest" value={m(result.totalInterest)} tone="interest" />
                <Stat label="Total payment" value={m(result.totalPaid)} />
                <Stat label="Processing fee" value={m(result.feeAmount)} />
                <Stat label="All-in cost" value={m(result.totalCost)} tone="strong" />
              </div>

              {result.interestSaved > 0.5 && (
                <div className="callout good">
                  <strong>Prepayment pays off.</strong> Paying {m(values.extra)} extra each month saves you{" "}
                  <strong>{m(result.interestSaved)}</strong> in interest and ends the loan{" "}
                  <strong>{formatDuration(result.monthsSaved)}</strong> early.
                </div>
              )}
              {years > 0 && result.interestPct > 50 && (
                <div className="callout warn">
                  Over half of everything you pay is interest. A shorter tenure or a prepayment could change that a lot.
                </div>
              )}

              <section className="panel">
                <div className="panel-head">
                  <h2>Balance over time</h2>
                  <button className="btn primary small no-print" onClick={saveScenario}>+ Save scenario</button>
                </div>
                <BalanceChart rows={result.rows} principal={values.amount} currency={form.currency} />
              </section>
            </>
          ) : (
            <section className="panel empty">
              <div className="empty-art" aria-hidden="true">📉</div>
              <h2>Almost there</h2>
              <p>Fix the highlighted fields on the left to see your EMI, charts and full repayment schedule.</p>
            </section>
          )}
        </div>
      </main>

      {result && (
        <section className="panel wide">
          <div className="panel-head"><h2>Repayment schedule</h2></div>
          <Schedule rows={result.rows} currency={form.currency} />
        </section>
      )}

      <section className="panel wide">
        <div className="panel-head"><h2>Compare scenarios</h2></div>
        <Scenarios
          items={scenarios}
          onLoad={loadScenario}
          onRemove={(id) => setScenarios((s) => s.filter((x) => x.id !== id))}
          onClear={() => setScenarios([])}
        />
      </section>

      <footer className="no-print">
        <span className="footer-mark" aria-hidden="true">♛</span>
        EMI = P × r × (1+r)<sup>n</sup> ÷ ((1+r)<sup>n</sup> − 1). Figures are estimates; your lender's rounding may differ slightly.
      </footer>

      <div className={`toast${toast ? " show" : ""}`} role="status">{toast}</div>
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className={`stat ${tone || ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
