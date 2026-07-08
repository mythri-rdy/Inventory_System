export default function StockBar({ quantity, threshold }) {
  const isLow = quantity <= threshold;
  // scale the bar against 3x the reorder threshold, capped at 100%
  const cap = Math.max(threshold * 3, 1);
  const pct = Math.min(100, Math.round((quantity / cap) * 100));
  const color = isLow ? "var(--amber)" : "var(--teal)";

  return (
    <div className="stock-cell">
      <span className="stock-qty" style={{ color: isLow ? "var(--amber)" : "var(--ink)" }}>
        {quantity}
      </span>
      <div className="stock-bar-track" title={`Reorder threshold: ${threshold}`}>
        <div className="stock-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}
