import { useMemo, useState } from "react";
import { groupByYear, scheduleToCsv } from "../emi.js";
import { money, monthYear } from "../format.js";

export default function Schedule({ rows, currency }) {
  const [view, setView] = useState("yearly");
  const [open, setOpen] = useState(() => new Set([1]));
  const years = useMemo(() => groupByYear(rows), [rows]);
  const m = (v) => money(v, currency);

  const toggle = (y) =>
    setOpen((s) => {
      const next = new Set(s);
      next.has(y) ? next.delete(y) : next.add(y);
      return next;
    });

  const download = () => {
    const blob = new Blob([scheduleToCsv(rows)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "emi-schedule.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const row = (r) => (
    <tr key={r.n} className="month-row">
      <td>{monthYear(r.date)}</td>
      <td>{m(r.payment)}</td>
      <td>{m(r.principal + r.prepay)}</td>
      <td>{m(r.interest)}</td>
      <td>{m(r.balance)}</td>
    </tr>
  );

  return (
    <div>
      <div className="schedule-bar">
        <div className="seg" role="tablist" aria-label="Schedule view">
          {["yearly", "monthly"].map((v) => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? "on" : ""} onClick={() => setView(v)}>
              {v === "yearly" ? "Yearly" : "Monthly"}
            </button>
          ))}
        </div>
        <div className="bar-actions no-print">
          <button className="btn ghost" onClick={download}>Download CSV</button>
          <button className="btn ghost" onClick={() => window.print()}>Print</button>
        </div>
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>{view === "yearly" ? "Year" : "Month"}</th>
              <th>Payment</th>
              <th>Principal</th>
              <th>Interest</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {view === "monthly"
              ? rows.map(row)
              : years.map((y) => (
                  <FragmentYear key={y.year} y={y} open={open.has(y.year)} toggle={toggle} m={m} row={row} />
                ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FragmentYear({ y, open, toggle, m, row }) {
  const first = y.rows[0].date;
  return (
    <>
      <tr className="year-row" onClick={() => toggle(y.year)}>
        <td>
          <button className="caret" aria-expanded={open} aria-label={`Toggle year ${y.year}`}>
            <span style={{ transform: open ? "rotate(90deg)" : "none" }}>▸</span>
          </button>
          Year {y.year} <small>{first.getFullYear()}</small>
        </td>
        <td>{m(y.payment)}</td>
        <td>{m(y.principal)}</td>
        <td>{m(y.interest)}</td>
        <td>{m(y.balance)}</td>
      </tr>
      {open && y.rows.map(row)}
    </>
  );
}
