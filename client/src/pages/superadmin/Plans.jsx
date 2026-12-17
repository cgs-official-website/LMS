
import { useEffect, useState } from "react";

const MODULES = [
  "Academic Structure", "Admission Management", "Student Management", "Teacher Management",
  "Department Management", "Course Management", "Learning Materials", "Assignments & Submissions",
  "Attendance Management", "Timetable Management", "Exams & Marks", "Results Management",
  "Academic & Events Calendar", "Fees & Financials", "Live Classes", "Notifications",
  "Reports & Analytics", "API Integrations",
];

const initialPlans = [
  { id: 1, name: "Starter", price: "₹3999", status: "ACTIVE", modules: MODULES.slice(0, 6) },
  { id: 2, name: "Professional", price: "₹7999", status: "ACTIVE", modules: MODULES.slice(0, 12) },
  { id: 3, name: "Enterprise", price: "Custom", status: "ACTIVE", modules: MODULES },
];

const Check = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" />
  </svg>
);
const Pencil = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3" />
  </svg>
);

function EditModal({ plan, others, onClose, onSave }) {
  const [name, setName] = useState(plan.name);
  const [price, setPrice] = useState(plan.price);
  const [modules, setModules] = useState(plan.modules);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const toggle = (m) => setModules((list) => (list.includes(m) ? list.filter((x) => x !== m) : [...list, m]));

  const submit = (e) => {
    e.preventDefault();
    const n = name.trim(), p = price.trim(), found = {};
    if (!n) found.name = "Plan name is required";
    else if (n.length > 40) found.name = "Use 40 characters or fewer";
    else if (others.some((o) => o.name.toLowerCase() === n.toLowerCase())) found.name = "Another plan already uses this name";
    if (!p) found.price = "Price text is required";
    else if (p.length > 20) found.price = "Use 20 characters or fewer";
    if (!modules.length) found.modules = "Select at least one module";
    setErrors(found);
    if (Object.keys(found).length) return document.getElementById(found.name ? "plan-name" : found.price ? "plan-price" : "plan-mods")?.focus();
    // keep modules in the standard order
    onSave({ ...plan, name: n, price: p, modules: MODULES.filter((m) => modules.includes(m)) });
  };

  return (
    <div className="overlay">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="edit-title">
        <div className="head">
          <h3 id="edit-title">Edit {plan.name}</h3>
          <button type="button" className="edit" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} noValidate>
          <div className="body">
            <div className="field">
              <label htmlFor="plan-name">Plan Name</label>
              <input id="plan-name" type="text" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
              {errors.name && <small role="alert">{errors.name}</small>}
            </div>
            <div className="field">
              <label htmlFor="plan-price">Price Text</label>
              <input id="plan-price" type="text" value={price} onChange={(e) => setPrice(e.target.value)} />
              {errors.price && <small role="alert">{errors.price}</small>}
            </div>
            <fieldset className="field">
              <legend>Included Modules</legend>
              <div className="mods" id="plan-mods" tabIndex={-1}>
                {MODULES.map((m) => (
                  <label key={m}>
                    <input type="checkbox" checked={modules.includes(m)} onChange={() => toggle(m)} />{m}
                  </label>
                ))}
              </div>
              {errors.modules && <small role="alert">{errors.modules}</small>}
            </fieldset>
          </div>
          <div className="foot">
            <button type="button" onClick={onClose}>Cancel</button>
            <button className="green">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Plans() {
  const [plans, setPlans] = useState(initialPlans);
  const [editing, setEditing] = useState(null);
  const save = (updated) => {
    setPlans((list) => list.map((p) => (p.id === updated.id ? updated : p)));
    setEditing(null);
  };
  const toggleStatus = (id) =>
    setPlans((list) => list.map((p) => (p.id === id ? { ...p, status: p.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" } : p)));
  return (
    <div className="plans">
      <h1>Subscription Plans</h1>
      <p>Manage the platform subscription offerings that appear on the landing page.</p>
      <div className="cards">
        {plans.map((p) => (
          <article className="card plan" key={p.id}>
            <div className="row1">
              <span className={`badge ${p.status}`}>{p.status}</span>
              <button className="edit" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil /></button>
            </div>
            <h2>{p.name}</h2>
            <p className="price"><b>{p.price}</b> / student</p>
            <ul>
              {p.modules.map((m) => <li key={m}><Check />{m}</li>)}
              {!p.modules.length && <li>No modules selected</li>}
            </ul>
            <button className={`toggle ${p.status === "ACTIVE" ? "off" : "on"}`} onClick={() => toggleStatus(p.id)}>
              {p.status === "ACTIVE" ? "Mark as Inactive" : "Mark as Active"}
            </button>
          </article>
        ))}
      </div>
      {editing && <EditModal key={editing.id} plan={editing} others={plans.filter((p) => p.id !== editing.id)} onClose={() => setEditing(null)} onSave={save} />}
    </div>
  );
}
