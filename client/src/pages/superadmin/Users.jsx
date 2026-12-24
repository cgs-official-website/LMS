import { useEffect, useState } from "react";
import { usersApi } from "./usersApi";
import { ROLES, SummaryCards, UserTable, Pagination, ProfileModal, UserFormModal, ConfirmDialog } from "./UserComponents";

const EMPTY = { q: "", role: "", institution: "", status: "", from: "", to: "" };

export default function Users() {
  const [filters, setFilters] = useState(EMPTY);
  const [search, setSearch] = useState("");          // debounced copy of filters.q
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], total: 0, pages: 1 });
  const [summary, setSummary] = useState(null);
  const [meta, setMeta] = useState({ institutions: [], courses: [] });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);      // { text, error }
  const [modal, setModal] = useState(null);          // { type: view|form|toggle|delete, user }
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);               // bump to reload

  const notify = (text, error = false) => { setMessage({ text, error }); setTimeout(() => setMessage(null), 4500); };
  const fail = (e) => notify(e.status === 403 ? "You do not have access to manage users." : e.message, true);
  const reload = () => setTick((t) => t + 1);

  useEffect(() => { const t = setTimeout(() => { setSearch(filters.q); setPage(1); }, 300); return () => clearTimeout(t); }, [filters.q]);
  useEffect(() => { usersApi.meta().then(setMeta).catch(fail); }, []);
  useEffect(() => { usersApi.summary().then(setSummary).catch(() => {}); }, [tick]);
  useEffect(() => {
    let stale = false;
    setLoading(true);
    usersApi.list({ ...filters, q: search, page }).then((r) => !stale && setResult(r)).catch(fail).finally(() => !stale && setLoading(false));
    return () => { stale = true; };
  }, [search, filters.role, filters.institution, filters.status, filters.from, filters.to, page, tick]); // eslint-disable-line

  const setFilter = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); if (k !== "q") setPage(1); };
  const clear = () => { setFilters(EMPTY); setSearch(""); setPage(1); };
  const close = () => setModal(null);

  const save = async (data) => {
    const saved = modal.user ? await usersApi.update(modal.user.id, data) : await usersApi.create(data);
    notify(`${saved.fullName} was ${modal.user ? "updated" : "added"}.`);
    close(); reload();
  };
  const act = async (fn, okText) => {
    setBusy(true);
    try { await fn(); notify(okText); close(); reload(); } catch (e) { fail(e); close(); } finally { setBusy(false); }
  };
  const exportCsv = async () => {
    try {
      const blob = await usersApi.exportCsv({ ...filters, q: search });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "users.csv"; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { fail(e); }
  };

  const u = modal?.user;
  return (
    <div className="users">
      <div className="top">
        <div><h1>Users Management</h1><p className="sub">Manage every account across institutions and the public platform.</p></div>
        <div>
          <button onClick={exportCsv}>Export CSV</button>
          <button className="green" onClick={() => setModal({ type: "form" })}>Add User</button>
        </div>
      </div>
      {message && <p className={`banner ${message.error ? "" : "okmsg"}`} role="status">{message.text}</p>}

      <SummaryCards summary={summary} />

      <div className="card ufilters">
        <input aria-label="Search users" placeholder="Search by name, email or User ID..." value={filters.q} onChange={setFilter("q")} />
        <select aria-label="Role" value={filters.role} onChange={setFilter("role")}>
          <option value="">All roles</option>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Institution" value={filters.institution} onChange={setFilter("institution")}>
          <option value="">All institutions</option>{meta.institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
        <select aria-label="Status" value={filters.status} onChange={setFilter("status")}>
          <option value="">All statuses</option><option>Active</option><option>Suspended</option><option>Inactive</option>
        </select>
        <label>Joined from<input type="date" value={filters.from} max={filters.to || undefined} onChange={setFilter("from")} /></label>
        <label>Joined to<input type="date" value={filters.to} min={filters.from || undefined} onChange={setFilter("to")} /></label>
        <button onClick={clear}>Clear filters</button>
      </div>

      {loading && <p className="muted" role="status">Loading users...</p>}
      <UserTable users={result.data}
        onView={(x) => setModal({ type: "view", user: x })} onEdit={(x) => setModal({ type: "form", user: x })}
        onToggle={(x) => setModal({ type: "toggle", user: x })} onDelete={(x) => setModal({ type: "delete", user: x })} />
      <Pagination page={page} pages={result.pages} total={result.total} onPage={setPage} />

      {modal?.type === "view" && <ProfileModal user={u} onClose={close} />}
      {modal?.type === "form" && <UserFormModal user={u} meta={meta} onClose={close} onSave={save} />}
      {modal?.type === "toggle" && (
        <ConfirmDialog busy={busy} danger={u.status === "Active"} title={u.status === "Active" ? "Suspend account?" : "Activate account?"}
          message={u.status === "Active" ? `${u.fullName} will no longer be able to sign in.` : `${u.fullName} will be able to sign in again.`}
          confirmLabel={u.status === "Active" ? "Suspend" : "Activate"} onCancel={close}
          onConfirm={() => act(() => usersApi.setStatus(u.id, u.status === "Active" ? "Suspended" : "Active"), `${u.fullName} is now ${u.status === "Active" ? "suspended" : "active"}.`)} />
      )}
      {modal?.type === "delete" && (
        <ConfirmDialog busy={busy} danger title="Delete user?" message={`This permanently deletes ${u.fullName} (${u.userCode}). This cannot be undone.`}
          confirmLabel="Delete" onCancel={close} onConfirm={() => act(() => usersApi.remove(u.id), `${u.fullName} was deleted.`)} />
      )}
    </div>
  );
}
