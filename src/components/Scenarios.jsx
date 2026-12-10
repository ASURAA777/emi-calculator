import { formatDuration, money } from "../format.js";

// Saved loan offers side by side; the cheapest total cost is highlighted.
export default function Scenarios({ items, onLoad, onRemove, onClear }) {
  if (!items.length)
    return <p className="muted">Save the current loan with “Save scenario” to compare offers side by side (up to 4).</p>;

  const best = Math.min(...items.map((s) => s.totalCost / 1));
  return (
    <div>
      <div className="table-scroll">
        <table className="compare">
          <thead>
            <tr>
              <th>Scenario</th>
              <th>EMI</th>
              <th>Total interest</th>
              <th>Total cost</th>
              <th>Time</th>
              <th className="no-print" />
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id} className={s.totalCost === best && items.length > 1 ? "best" : ""}>
                <td>
                  <strong>{s.label}</strong>
                  {s.totalCost === best && items.length > 1 && <span className="badge">Lowest cost</span>}
                </td>
                <td>{money(s.emi, s.currency)}</td>
                <td>{money(s.totalInterest, s.currency)}</td>
                <td>{money(s.totalCost, s.currency)}</td>
                <td>{formatDuration(s.months)}</td>
                <td className="no-print row-actions">
                  <button className="link" onClick={() => onLoad(s)}>Load</button>
                  <button className="link danger" onClick={() => onRemove(s.id)}>Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="link danger clear" onClick={onClear}>Clear all</button>
    </div>
  );
}
