import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import StockBar from "../components/StockBar";
import { useToast } from "../components/Toast";

const emptyForm = {
  sku: "",
  name: "",
  category: "",
  unit_price: "",
  quantity_on_hand: "",
  reorder_threshold: "10",
  supplier_id: "",
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formErr, setFormErr] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const loadProducts = () =>
    api.listProducts({ ...(search ? { search } : {}), ...(category ? { category } : {}) }).then(setProducts);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadProducts(), api.listSuppliers().then(setSuppliers)]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      loadProducts();
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category]);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))],
    [products]
  );

  const supplierName = (id) => suppliers.find((s) => s.id === id)?.name;

  function openCreate() {
    setForm(emptyForm);
    setFormErr(null);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setFormErr(null);
    try {
      await api.createProduct({
        sku: form.sku,
        name: form.name,
        category: form.category || null,
        unit_price: parseFloat(form.unit_price),
        quantity_on_hand: parseInt(form.quantity_on_hand || "0", 10),
        reorder_threshold: parseInt(form.reorder_threshold || "0", 10),
        supplier_id: form.supplier_id ? parseInt(form.supplier_id, 10) : null,
      });
      setShowForm(false);
      toast(`${form.name} added to inventory`);
      loadProducts();
    } catch (err) {
      setFormErr(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdjust(product, delta) {
    try {
      await api.adjustStock(product.id, delta);
      loadProducts();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function handleDelete(product) {
    if (!confirm(`Remove "${product.name}" from inventory? This can't be undone.`)) return;
    try {
      await api.deleteProduct(product.id);
      toast(`${product.name} removed`);
      loadProducts();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Products</div>
          <div className="page-subtitle">{products.length} SKUs tracked across all suppliers.</div>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          + Add product
        </button>
      </div>

      <div className="toolbar">
        <input
          className="search-input"
          placeholder="Search by name or SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="select-input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="panel">
        {loading ? (
          <div className="loading-state">Loading products…</div>
        ) : products.length === 0 ? (
          <div className="empty-state">No products match your filters yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Category</th>
                <th>Supplier</th>
                <th>Price</th>
                <th>On hand</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="mono text-muted">{p.sku}</td>
                  <td>{p.name}</td>
                  <td className="text-muted">{p.category || "—"}</td>
                  <td className="text-muted">{supplierName(p.supplier_id) || "—"}</td>
                  <td className="mono">${p.unit_price.toFixed(2)}</td>
                  <td>
                    <StockBar quantity={p.quantity_on_hand} threshold={p.reorder_threshold} />
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => handleAdjust(p, 1)}>
                        +1
                      </button>
                      <button className="btn btn-outline btn-sm" onClick={() => handleAdjust(p, -1)}>
                        −1
                      </button>
                      <button className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(p)}>
                        Remove
                      </button>
                    </div>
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
            <h3>Add product</h3>
            {formErr && <div className="error-banner">{formErr}</div>}
            <form onSubmit={handleSubmit}>
              <div className="field-row">
                <div className="field">
                  <label>SKU</label>
                  <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
                </div>
                <div className="field">
                  <label>Category</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Name</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field-row">
                <div className="field">
                  <label>Unit price ($)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.unit_price}
                    onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Starting quantity</label>
                  <input
                    type="number"
                    min="0"
                    value={form.quantity_on_hand}
                    onChange={(e) => setForm({ ...form, quantity_on_hand: e.target.value })}
                  />
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label>Reorder threshold</label>
                  <input
                    type="number"
                    min="0"
                    value={form.reorder_threshold}
                    onChange={(e) => setForm({ ...form, reorder_threshold: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Supplier</label>
                  <select
                    value={form.supplier_id}
                    onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                  >
                    <option value="">None</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Saving…" : "Save product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
