import { useEffect, useState } from "react";
import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { api } from "../api";
import StockBar from "../components/StockBar";

const STATUS_COLORS = {
  pending: "#94a3b8",
  processing: "#3b82f6",
  shipped: "#8b5cf6",
  completed: "#0f766e",
  cancelled: "#b91c1c",
};

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [statusCounts, setStatusCounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    Promise.all([api.inventorySummary(), api.lowStock(), api.orderStatusCounts()])
      .then(([s, ls, sc]) => {
        setSummary(s);
        setLowStock(ls);
        setStatusCounts(sc);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-state">Loading dashboard…</div>;
  if (err) return <div className="error-banner">{err}</div>;

  const chartData = statusCounts.map((s) => ({ name: s.status, count: s.count }));

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Live snapshot of inventory health and order flow.</div>
        </div>
      </div>

      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-label">Total SKUs</div>
          <div className="metric-value">{summary.total_products}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Units on hand</div>
          <div className="metric-value">{summary.total_units_on_hand.toLocaleString()}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Inventory value</div>
          <div className="metric-value">
            ${summary.total_inventory_value.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Low stock alerts</div>
          <div className={`metric-value ${summary.low_stock_count > 0 ? "alert" : ""}`}>
            {summary.low_stock_count}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16, alignItems: "start" }}>
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">Low stock alerts</div>
            <span className="text-muted" style={{ fontSize: 12 }}>
              At or below reorder threshold
            </span>
          </div>
          {lowStock.length === 0 ? (
            <div className="empty-state">Nothing below threshold right now — stock levels look healthy.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Supplier</th>
                  <th>On hand</th>
                </tr>
              </thead>
              <tbody>
                {lowStock.map((p) => (
                  <tr key={p.id}>
                    <td className="mono text-muted">{p.sku}</td>
                    <td>{p.name}</td>
                    <td className="text-muted">{p.supplier_name || "—"}</td>
                    <td>
                      <StockBar quantity={p.quantity_on_hand} threshold={p.reorder_threshold} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">Orders by status</div>
          </div>
          <div className="chart-wrap" style={{ height: 260 }}>
            {chartData.length === 0 ? (
              <div className="empty-state">No orders yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={80} />
                  <Tooltip cursor={{ fill: "#f5f4f0" }} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.name] || "#94a3b8"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
