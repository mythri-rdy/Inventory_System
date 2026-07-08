const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      /* no-op */
    }
    throw new Error(detail);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Suppliers
  listSuppliers: () => request("/api/suppliers"),
  createSupplier: (data) =>
    request("/api/suppliers", { method: "POST", body: JSON.stringify(data) }),
  deleteSupplier: (id) => request(`/api/suppliers/${id}`, { method: "DELETE" }),

  // Products
  listProducts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/products${qs ? `?${qs}` : ""}`);
  },
  createProduct: (data) =>
    request("/api/products", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id, data) =>
    request(`/api/products/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  adjustStock: (id, delta) =>
    request(`/api/products/${id}/adjust-stock`, {
      method: "POST",
      body: JSON.stringify({ delta }),
    }),
  deleteProduct: (id) => request(`/api/products/${id}`, { method: "DELETE" }),

  // Orders
  listOrders: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/orders${qs ? `?${qs}` : ""}`);
  },
  createOrder: (data) =>
    request("/api/orders", { method: "POST", body: JSON.stringify(data) }),
  updateOrderStatus: (id, status) =>
    request(`/api/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // Reports
  lowStock: () => request("/api/reports/low-stock"),
  inventorySummary: () => request("/api/reports/inventory-summary"),
  orderStatusCounts: () => request("/api/reports/order-status-counts"),
};
