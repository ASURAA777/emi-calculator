// Principal vs interest split as an SVG donut.
export default function Donut({ principal, interest }) {
  const total = principal + interest;
  const R = 70;
  const C = 2 * Math.PI * R;
  const interestFrac = total ? interest / total : 0;
  const interestLen = C * interestFrac;
  const principalLen = C - interestLen;
  const gap = interestFrac > 0 && interestFrac < 1 ? 4 : 0;

  return (
    <div className="donut">
      <svg viewBox="0 0 180 180" role="img" aria-label={`Interest is ${(interestFrac * 100).toFixed(1)}% of total payment`}>
        <g transform="rotate(-90 90 90)" fill="none" strokeWidth="22">
          <circle cx="90" cy="90" r={R} stroke="var(--track)" />
          <circle
            className="arc"
            cx="90" cy="90" r={R}
            stroke="var(--c-principal)"
            strokeDasharray={`${Math.max(0, principalLen - gap)} ${C}`}
            strokeLinecap="round"
          />
          <circle
            className="arc"
            cx="90" cy="90" r={R}
            stroke="var(--c-interest)"
            strokeDasharray={`${Math.max(0, interestLen - gap)} ${C}`}
            strokeDashoffset={-principalLen}
            strokeLinecap="round"
          />
        </g>
        <text x="90" y="84" textAnchor="middle" className="donut-big">{(interestFrac * 100).toFixed(0)}%</text>
        <text x="90" y="104" textAnchor="middle" className="donut-small">is interest</text>
      </svg>
      <ul className="legend">
        <li><i style={{ background: "var(--c-principal)" }} />Principal</li>
        <li><i style={{ background: "var(--c-interest)" }} />Interest</li>
      </ul>
    </div>
  );
}
