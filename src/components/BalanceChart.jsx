import { useRef, useState } from "react";
import { money, monthYear } from "../format.js";

const W = 640, H = 280, PL = 58, PR = 14, PT = 14, PB = 30;

// Outstanding balance (area) and cumulative interest (line) over the life of the loan.
export default function BalanceChart({ rows, principal, currency }) {
  const ref = useRef(null);
  const [hover, setHover] = useState(null);
  if (!rows.length) return null;

  const n = rows.length;
  const maxY = Math.max(principal, rows[n - 1].cumInterest) * 1.05;
  const x = (i) => PL + (n === 1 ? 0 : (i / (n - 1)) * (W - PL - PR));
  const y = (v) => PT + (1 - v / maxY) * (H - PT - PB);

  const points = [{ balance: principal, cumInterest: 0 }, ...rows];
  const px = (i) => PL + (i / n) * (W - PL - PR);
  const balPath = points.map((p, i) => `${i ? "L" : "M"}${px(i)},${y(p.balance)}`).join(" ");
  const area = `${balPath} L${px(n)},${H - PB} L${px(0)},${H - PB} Z`;
  const intPath = points.map((p, i) => `${i ? "L" : "M"}${px(i)},${y(p.cumInterest)}`).join(" ");

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxY);
  const yearStep = Math.max(1, Math.ceil(n / 12 / 6));
  const xTicks = [];
  for (let m = 0; m <= n; m += 12 * yearStep) xTicks.push(m);

  const onMove = (e) => {
    const box = ref.current.getBoundingClientRect();
    const sx = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(((sx - PL) / (W - PL - PR)) * n);
    setHover(Math.min(n, Math.max(0, i)));
  };

  const hp = hover === null ? null : points[hover];
  const hrow = hover ? rows[hover - 1] : null;

  return (
    <div className="chart-wrap">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label="Chart of outstanding balance and cumulative interest over time"
      >
        <defs>
          <linearGradient id="balfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--c-principal)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--c-principal)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PL - 8} y={y(t) + 4} textAnchor="end" className="tick">{money(t, currency, { compact: true })}</text>
          </g>
        ))}
        {xTicks.map((m) => (
          <text key={m} x={px(m)} y={H - 8} textAnchor="middle" className="tick">
            {m === 0 ? "Start" : `Yr ${m / 12}`}
          </text>
        ))}
        <path d={area} fill="url(#balfill)" />
        <path d={balPath} className="line" stroke="var(--c-principal)" />
        <path d={intPath} className="line" stroke="var(--c-interest)" />
        {hp && (
          <g>
            <line x1={px(hover)} x2={px(hover)} y1={PT} y2={H - PB} className="cross" />
            <circle cx={px(hover)} cy={y(hp.balance)} r="4.5" fill="var(--c-principal)" className="dot" />
            <circle cx={px(hover)} cy={y(hp.cumInterest)} r="4.5" fill="var(--c-interest)" className="dot" />
          </g>
        )}
      </svg>
      {hp && (
        <div className="tooltip" style={{ left: `${(px(hover) / W) * 100}%` }}>
          <strong>{hrow ? `${monthYear(hrow.date)} · month ${hrow.n}` : "Loan start"}</strong>
          <span><i style={{ background: "var(--c-principal)" }} />Balance {money(hp.balance, currency)}</span>
          <span><i style={{ background: "var(--c-interest)" }} />Interest paid {money(hp.cumInterest, currency)}</span>
        </div>
      )}
      <ul className="legend">
        <li><i style={{ background: "var(--c-principal)" }} />Outstanding balance</li>
        <li><i style={{ background: "var(--c-interest)" }} />Cumulative interest</li>
      </ul>
    </div>
  );
}
