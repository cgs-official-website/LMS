import { useEffect, useState } from "react";

export const ROLES = {
  institution_admin: "Institution Admin", teacher: "Teacher", student: "Student",
  public_instructor: "Public Instructor", public_learner: "Public Learner",
};
const INSTITUTION_ROLES = ["institution_admin", "teacher", "student"];
const COURSE_LABEL = { teacher: "Assigned courses", student: "Enrolled courses", public_instructor: "Published courses", public_learner: "Enrolled courses" };
export const date = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export const Avatar = ({ user }) =>
  user.photo ? <img className="av" src={user.photo} alt="" /> : <span className="av">{user.fullName[0]}</span>;
export const StatusBadge = ({ status }) => <span className={`badge ${status}`}>{status}</span>;

export function affiliation(u) {
  const courses = u.courses.map((c) => c.title).join(", ");
  if (u.role === "institution_admin") return [u.institution, ""];
  if (u.institution) return [u.institution, courses];
  return [courses || "No courses", u.role === "public_instructor" ? "Published" : "Enrolled"];
}

export function Modal({ title, label, onClose, children }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="overlay">
      <div className="umodal" role="dialog" aria-modal="true" aria-label={label || title}>
        <div className="head"><h3>{title}</h3><button type="button" aria-label="Close" onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel, danger, busy, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="body"><p>{message}</p></div>
      <div className="foot">
        <button onClick={onCancel}>Cancel</button>
        <button className={danger ? "red" : "green"} disabled={busy} onClick={onConfirm}>{busy ? "Please wait..." : confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function SummaryCards({ summary }) {
  const items = [["Total Users", "total"], ["Institution Admins", "institutionAdmins"], ["Teachers", "teachers"],
    ["Students", "students"], ["Public Instructors", "publicInstructors"], ["Public Learners", "publicLearners"]];
  return (
    <div className="ustats">
      {items.map(([label, key]) => <div className="card" key={label}>{label}<b>{summary ? summary[key] : "–"}</b></div>)}
    </div>
  );
}

export function Pagination({ page, pages, total, onPage }) {
  const nums = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <div className="pager">
      <span>{total} user{total === 1 ? "" : "s"}</span>
      <div>
        <button disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        {nums.map((n) => <button key={n} className={n === page ? "green" : ""} aria-current={n === page} onClick={() => onPage(n)}>{n}</button>)}
        <button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function UserTable({ users, onView, onEdit, onToggle, onDelete }) {
  return (
    <div className="card">
      <table>
        <thead><tr>{["", "Full Name", "Email", "User ID", "Role", "Institution / Course", "Status", "Joined", "Actions"].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>
          {users.map((u) => {
            const [main, sub] = affiliation(u);
            return (
              <tr key={u.id}>
                <td><Avatar user={u} /></td>
                <td><b>{u.fullName}</b></td><td>{u.email}</td><td>{u.userCode}</td><td>{ROLES[u.role]}</td>
                <td>{main}{sub && <small className="muted">{sub}</small>}</td>
                <td><StatusBadge status={u.status} /></td><td>{date(u.joinedAt)}</td>
                <td className="acts">
                  <button onClick={() => onView(u)}>View</button>
                  <button onClick={() => onEdit(u)}>Edit</button>
                  <button onClick={() => onToggle(u)}>{u.status === "Active" ? "Suspend" : "Activate"}</button>
                  <button className="danger" onClick={() => onDelete(u)}>Delete</button>
                </td>
              </tr>
            );
          })}
          {!users.length && <tr><td colSpan="9">No users match your filters.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function ProfileModal({ user: u, onClose }) {
  const facts = [["Email", u.email], ["Phone", u.phone || "–"], ["User ID", u.userCode], ["Role", ROLES[u.role]],
    ["Institution", u.institution || "–"], ["Status", u.status], ["Joined", date(u.joinedAt)]];
  return (
    <Modal title="User Profile" onClose={onClose}>
      <div className="body">
        <p className="who"><Avatar user={u} /><b>{u.fullName}</b></p>
        <div className="facts">{facts.map(([k, v]) => <span key={k}>{k}<b>{v}</b></span>)}</div>
        {u.role !== "institution_admin" && (
          <>
            <h4>{COURSE_LABEL[u.role]}</h4>
            {u.courses.length ? <ul>{u.courses.map((c) => <li key={c.id}>{c.title}</li>)}</ul> : <p className="muted">None</p>}
          </>
        )}
      </div>
      <div className="foot"><button onClick={onClose}>Close</button></div>
    </Modal>
  );
}

const shrink = (file) => new Promise((ok, fail) => {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const s = Math.min(1, 160 / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    ok(c.toDataURL("image/jpeg", 0.8));
  };
  img.onerror = fail;
  img.src = url;
});

export function UserFormModal({ user, meta, onClose, onSave }) {
  const isNew = !user;
  const [d, setD] = useState(user
    ? { ...user, phone: user.phone || "", password: "", institutionId: user.institutionId || "", courseIds: user.courses.map((c) => c.id) }
    : { fullName: "", email: "", phone: "", role: "", institutionId: "", courseIds: [], password: "", status: "Active", photo: "" });
  const [err, setErr] = useState({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));

  const needsInst = INSTITUTION_ROLES.includes(d.role);
  const hasCourses = d.role && d.role !== "institution_admin";
  const available = meta.courses.filter((c) => (needsInst ? c.institutionId === Number(d.institutionId) : c.institutionId === null));
  const toggle = (id) => set("courseIds", d.courseIds.includes(id) ? d.courseIds.filter((x) => x !== id) : [...d.courseIds, id]);

  const pickPhoto = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) return setErr({ ...err, photo: "Choose an image file" });
    try { set("photo", await shrink(f)); setErr((x) => ({ ...x, photo: "" })); } catch { setErr({ ...err, photo: "Could not read this image" }); }
  };

  const submit = async (e) => {
    e.preventDefault();
    const f = {};
    if (d.fullName.trim().length < 2) f.fullName = "Enter the full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) f.email = "Enter a valid email";
    if (d.phone && !/^\d{10}$/.test(d.phone)) f.phone = "Enter exactly 10 digits";
    if (!d.role) f.role = "Select a role";
    if (needsInst && !d.institutionId) f.institutionId = "Select an institution";
    if ((isNew || d.password) && d.password.length < 8) f.password = "Use at least 8 characters";
    setErr(f);
    const first = Object.keys(f)[0];
    if (first) return document.getElementById(first)?.focus();
    setBusy(true);
    try {
      await onSave({ ...d, fullName: d.fullName.trim(), email: d.email.trim(), institutionId: needsInst ? Number(d.institutionId) : null,
        courseIds: d.courseIds.filter((id) => available.some((c) => c.id === id)) });
    } catch (ex) {
      setErr({ ...ex.errors, form: ex.message });
      setBusy(false);
    }
  };

  const field = (k, label, type = "text", extra = {}) => (
    <label htmlFor={k}>{label}
      <input id={k} type={type} value={d[k] ?? ""} onChange={(e) => set(k, e.target.value)} {...extra} />
      {err[k] && <small className="error" role="alert">{err[k]}</small>}
    </label>
  );

  return (
    <Modal title={isNew ? "Add New User" : "Edit User"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="body">
          {err.form && <p className="banner" role="alert">{err.form}</p>}
          <div className="grid">
            {field("fullName", "Full Name *", "text", { autoFocus: true })}
            {field("email", "Email *", "email")}
            {field("phone", "Phone Number (10 digits)", "tel")}
            <label htmlFor="role">User Role *
              <select id="role" value={d.role} onChange={(e) => set("role", e.target.value)}>
                <option value="">Select role</option>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              {err.role && <small className="error">{err.role}</small>}
            </label>
            {needsInst && (
              <label htmlFor="institutionId">Institution *
                <select id="institutionId" value={d.institutionId} onChange={(e) => set("institutionId", e.target.value)}>
                  <option value="">Select institution</option>
                  {meta.institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
                {err.institutionId && <small className="error">{err.institutionId}</small>}
              </label>
            )}
            <label htmlFor="status">Account Status
              <select id="status" value={d.status} onChange={(e) => set("status", e.target.value)}>
                <option>Active</option><option>Suspended</option><option>Inactive</option>
              </select>
            </label>
            <label htmlFor="password">{isNew ? "Password *" : "New Password (optional)"}
              <span className="pw">
                <input id="password" type={show ? "text" : "password"} autoComplete="new-password" value={d.password} onChange={(e) => set("password", e.target.value)} />
                <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
              </span>
              {err.password && <small className="error" role="alert">{err.password}</small>}
            </label>
            <div className="photo">
              {d.photo ? <img src={d.photo} alt="Profile preview" /> : <span className="av">?</span>}
              <label>Profile Photo<input type="file" accept="image/*" onChange={pickPhoto} />{err.photo && <small className="error">{err.photo}</small>}</label>
            </div>
          </div>
          {hasCourses && (
            <>
              <p><b>{COURSE_LABEL[d.role]}</b></p>
              <div className="mods">
                {available.map((c) => <label key={c.id}><input type="checkbox" checked={d.courseIds.includes(c.id)} onChange={() => toggle(c.id)} />{c.title}</label>)}
                {!available.length && <span className="muted">{needsInst && !d.institutionId ? "Select an institution first." : "No courses available."}</span>}
              </div>
            </>
          )}
        </div>
        <div className="foot">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="green" disabled={busy}>{busy ? "Saving..." : isNew ? "Add User" : "Save Changes"}</button>
        </div>
      </form>
    </Modal>
  );
}
