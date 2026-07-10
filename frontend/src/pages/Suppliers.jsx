import { useEffect, useState } from "react";
import { api } from "../api";
import { useToast } from "../components/Toast";

const emptyForm = { name: "", contact_email: "", phone: "", address: "" };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formErr, setFormErr] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = () => api.listSuppliers().then(setSuppliers).finally(() => setLoading(false));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setFormErr(null);
    try {
      await api.createSupplier({
        name: form.name,
        contact_email: form.contact_email || null,
        phone: form.phone || null,
        address: form.address || null,
      });
      setShowForm(false);
      setForm(emptyForm);
      toast(`${form.name} added`);
      load();
    } catch (err) {
      setFormErr(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(s) {
    if (!confirm(`Remove supplier "${s.name}"? Linked products will keep their history but lose this reference.`))
      return;
    try {
      await api.deleteSupplier(s.id);
      toast(`${s.name} removed`);
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Suppliers</div>
          <div className="page-subtitle">{suppliers.length} suppliers on file.</div>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setForm(emptyForm);
            setFormErr(null);
            setShowForm(true);
          }}
        >
          + Add supplier
        </button>
      </div>

      <div className="panel">
        {loading ? (
          <div className="loading-state">Loading suppliers…</div>
        ) : suppliers.length === 0 ? (
          <div className="empty-state">No suppliers yet — add your first one to start linking products.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact email</th>
                <th>Phone</th>
                <th>Address</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td className="text-muted">{s.contact_email || "—"}</td>
                  <td className="mono text-muted">{s.phone || "—"}</td>
                  <td className="text-muted">{s.address || "—"}</td>
                  <td>
                    <button className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(s)}>
                      Remove
                    </button>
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
            <h3>Add supplier</h3>
            {formErr && <div className="error-banner">{formErr}</div>}
            <form onSubmit={handleSubmit}>
              <div className="field">
                <label>Name</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field">
                <label>Contact email</label>
                <input
                  type="email"
                  value={form.contact_email}
                  onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Phone</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="field">
                <label>Address</label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Saving…" : "Save supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
