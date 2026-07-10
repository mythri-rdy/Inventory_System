import { useEffect, useState } from "react";
import { api } from "../api";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../components/Toast";

const STATUSES = ["pending", "processing", "shipped", "completed", "cancelled"];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formErr, setFormErr] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [custName, setCustName] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [items, setItems] = useState([{ product_id: "", quantity: 1 }]);
  const toast = useToast();

  const load = () =>
    api.listOrders(statusFilter ? { status: statusFilter } : {}).then(setOrders);

  useEffect(() => {
    setLoading(true);
    Promise.all([load(), api.listProducts({ limit: 500 }).then(setProducts)]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const productName = (id) => products.find((p) => p.id === id)?.name || `#${id}`;

  function openCreate() {
    setCustName("");
    setCustEmail("");
    setItems([{ product_id: "", quantity: 1 }]);
    setFormErr(null);
    setShowForm(true);
  }

  function updateItem(idx, patch) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function addItemRow() {
    setItems((prev) => [...prev, { product_id: "", quantity: 1 }]);
  }

  function removeItemRow(idx) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormErr(null);
    const cleanItems = items
      .filter((it) => it.product_id)
      .map((it) => ({ product_id: parseInt(it.product_id, 10), quantity: parseInt(it.quantity, 10) }));
    if (cleanItems.length === 0) {
      setFormErr("Add at least one product line to the order.");
      return;
    }
    setSubmitting(true);
    try {
      await api.createOrder({
        customer_name: custName,
        customer_email: custEmail || null,
        items: cleanItems,
      });
      setShowForm(false);
      toast(`Order placed for ${custName}`);
      load();
      api.listProducts({ limit: 500 }).then(setProducts);
    } catch (err) {
      setFormErr(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(order, status) {
    try {
      await api.updateOrderStatus(order.id, status);
      load();
      toast(`Order #${order.id} marked ${status}`);
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Orders</div>
          <div className="page-subtitle">{orders.length} orders shown.</div>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          + New order
        </button>
      </div>

      <div className="toolbar">
        <select className="select-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="panel">
        {loading ? (
          <div className="loading-state">Loading orders…</div>
        ) : orders.length === 0 ? (
          <div className="empty-state">No orders match this filter yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Status</th>
                <th>Placed</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="mono text-muted">#{o.id}</td>
                  <td>
                    {o.customer_name}
                    {o.customer_email && (
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {o.customer_email}
                      </div>
                    )}
                  </td>
                  <td className="text-muted" style={{ fontSize: 12.5 }}>
                    {o.items.map((it) => `${it.quantity}× ${productName(it.product_id)}`).join(", ")}
                  </td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="text-muted">{new Date(o.created_at).toLocaleDateString()}</td>
                  <td>
                    <select
                      className="select-input"
                      value={o.status}
                      onChange={(e) => handleStatusChange(o, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div className="form-overlay" onClick={() => setShowForm(false)}>
          <div className="form-panel" onClick={(e) => e.stopPropagation()}>
            <h3>New order</h3>
            {formErr && <div className="error-banner">{formErr}</div>}
            <form onSubmit={handleSubmit}>
              <div className="field-row">
                <div className="field">
                  <label>Customer name</label>
                  <input required value={custName} onChange={(e) => setCustName(e.target.value)} />
                </div>
                <div className="field">
                  <label>Customer email</label>
                  <input type="email" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} />
                </div>
              </div>

              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>
                Order items
              </label>
              {items.map((it, idx) => (
                <div className="order-item-row" key={idx}>
                  <select
                    value={it.product_id}
                    onChange={(e) => updateItem(idx, { product_id: e.target.value })}
                    required
                  >
                    <option value="">Select product…</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id} disabled={p.quantity_on_hand === 0}>
                        {p.name} ({p.quantity_on_hand} in stock)
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={it.quantity}
                    onChange={(e) => updateItem(idx, { quantity: e.target.value })}
                  />
                  <button
                    type="button"
                    className="remove-item-btn"
                    onClick={() => removeItemRow(idx)}
                    disabled={items.length === 1}
                    title="Remove line"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button type="button" className="btn btn-outline btn-sm" onClick={addItemRow} style={{ marginTop: 4 }}>
                + Add line
              </button>

              <div className="form-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Placing…" : "Place order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
