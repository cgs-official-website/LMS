// API helper for the Users module. Adjust getToken() to however your login stores the JWT.
const BASE = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/superadmin/users`;
const getToken = () => localStorage.getItem("token");

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(BASE + path, {
    credentials: "include",
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.errors = body.errors || {};
    throw err;
  }
  return res;
}
const query = (f) => new URLSearchParams(Object.entries(f).filter(([, v]) => v !== "" && v != null)).toString();
const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const realApi = {
  list: (f) => request(`?${query(f)}`).then((r) => r.json()),
  summary: () => request("/summary").then((r) => r.json()),
  meta: () => request("/meta").then((r) => r.json()),
  create: (d) => request("", json("POST", d)).then((r) => r.json()),
  update: (id, d) => request(`/${id}`, json("PUT", d)).then((r) => r.json()),
  setStatus: (id, status) => request(`/${id}/status`, json("PATCH", { status })).then((r) => r.json()),
  remove: (id) => request(`/${id}`, { method: "DELETE" }),
  exportCsv: (f) => request(`/export?${query(f)}`).then((r) => r.blob()),
};
