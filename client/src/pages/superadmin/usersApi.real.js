import api from "../../services/api";

const cleanParams = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null));

function wrapError(err) {
  const msg = err.response?.data?.message || err.message || "Request failed";
  const wrapped = new Error(msg);
  wrapped.status = err.response?.status;
  wrapped.errors = err.response?.data?.errors || {};
  throw wrapped;
}

export const realApi = {
  list: (f) =>
    api
      .get("/superadmin/users", { params: cleanParams(f) })
      .then((r) => r.data)
      .catch(wrapError),
  summary: () =>
    api
      .get("/superadmin/users/summary")
      .then((r) => r.data)
      .catch(wrapError),
  meta: () =>
    api
      .get("/superadmin/users/meta")
      .then((r) => r.data)
      .catch(wrapError),
  create: (d) =>
    api
      .post("/superadmin/users", d)
      .then((r) => r.data)
      .catch(wrapError),
  update: (id, d) =>
    api
      .put(`/superadmin/users/${id}`, d)
      .then((r) => r.data)
      .catch(wrapError),
  setStatus: (id, status) =>
    api
      .patch(`/superadmin/users/${id}/status`, { status })
      .then((r) => r.data)
      .catch(wrapError),
  remove: (id) =>
    api
      .delete(`/superadmin/users/${id}`)
      .then((r) => r.data)
      .catch(wrapError),
  exportCsv: (f) =>
    api
      .get("/superadmin/users/export", { params: cleanParams(f), responseType: "blob" })
      .then((r) => r.data)
      .catch(wrapError),
};
