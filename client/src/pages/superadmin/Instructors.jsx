import { useEffect, useState } from "react";
import ContentReview from "./ContentReview";

const res = (...n) => n.map(([name, type]) => ({ name, type }));
const COURSES = [
  { id: 1, title: "Python for Beginners", category: "Programming", description: "Core Python syntax, loops, functions and small projects.", resources: res(["Week 1 Notes", "PDF"], ["Loops Walkthrough", "Video"]) },
  { id: 2, title: "Data Science with Python", category: "Data Science", description: "Data cleaning, analysis and charts with pandas.", resources: res(["Pandas Cheat Sheet", "PDF"], ["Module 3 Slides", "PPT"]) },
  { id: 3, title: "React: The Complete Guide", category: "Web Development", description: "Components, hooks, routing and building real apps.", resources: res(["Hooks Deep Dive", "Video"], ["Project Brief", "DOCX"]) },
  { id: 4, title: "Digital Marketing Mastery", category: "Marketing", description: "SEO, content, ads and campaign reporting.", resources: res(["SEO Basics", "PPT"]) },
  { id: 5, title: "Intro to Statistics", category: "Mathematics", description: "Descriptive statistics, probability and sampling.", resources: res(["Practice Questions", "PDF"]) },
  { id: 6, title: "UI/UX Basics", category: "Design", description: "User research, wireframes and usability testing.", resources: [] },
  { id: 7, title: "Cloud Computing Essentials", category: "IT", description: "Cloud models, storage, networking and deployment.", resources: res(["Cloud Overview", "PDF"]) },
];
const byId = (id) => COURSES.find((c) => c.id === id);

const initial = [
  ["Arun Kumar", "arun@example.com", "9876543210", "M.Sc Computer Science", "Python", "8", "Active", [1]],
  ["Meena R", "meena@example.com", "9876501234", "PhD Statistics", "Data Science", "11", "Active", [2, 5]],
  ["John Smith", "john@example.com", "9123456780", "B.E Information Technology", "Web Development", "6", "Active", [3, 6]],
  ["Sarah Williams", "sarah@example.com", "9012345678", "MBA Marketing", "Digital Marketing", "9", "Inactive", [4]],
].map(([name, email, phone, qualification, specialization, experience, status, courseIds], i) =>
  ({ id: i + 1, name, email, phone, qualification, specialization, experience, status, courseIds, photo: "" }));

const FIELDS = [["name", "Full Name *"], ["email", "Email *", "email"], ["phone", "Phone Number *", "tel"],
  ["qualification", "Qualification *"], ["specialization", "Specialization *"], ["experience", "Experience (years) *", "number"]];

const Avatar = ({ i }) => i.photo ? <img className="av" src={i.photo} alt="" /> : <span className="av">{i.name[0]}</span>;

function Modal({ label, title, onClose, children }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="overlay">
      <div className="imodal" role="dialog" aria-modal="true" aria-label={label}>
        <div className="head"><h3>{title}</h3><button type="button" aria-label="Close" onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  );
}

function InstructorForm({ initial: start, others, onClose, onSave }) {
  const isNew = !start.id;
  const [d, setD] = useState({ courseIds: [], ...start });
  const [err, setErr] = useState({});
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const toggle = (id) => set("courseIds", d.courseIds.includes(id) ? d.courseIds.filter((x) => x !== id) : [...d.courseIds, id]);
  const photo = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > 2e6) return setErr({ ...err, photo: "Choose an image under 2 MB" });
    const r = new FileReader();
    r.onload = () => { set("photo", r.result); setErr((x) => ({ ...x, photo: "" })); };
    r.readAsDataURL(f);
  };
  const submit = (e) => {
    e.preventDefault();
    const f = {};
    FIELDS.forEach(([k]) => { if (!String(d[k] ?? "").trim()) f[k] = "Required"; });
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) f.email = "Enter a valid email";
    else if (others.some((o) => o.email.toLowerCase() === d.email?.trim().toLowerCase())) f.email = "This email is already used";
    if (d.phone && !/^\d{10}$/.test(d.phone)) f.phone = "Enter exactly 10 digits";
    if (d.experience !== "" && d.experience !== undefined && !(d.experience >= 0 && d.experience <= 60)) f.experience = "Enter 0 to 60";
    setErr(f);
    const first = Object.keys(f)[0];
    if (first) return document.getElementById(first)?.focus();
    onSave({ ...d, name: d.name.trim(), email: d.email.trim(), status: d.status || "Active", id: d.id || Date.now() });
  };
  return (
    <Modal label="Instructor form" title={isNew ? "Add Instructor" : "Edit Instructor"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="body">
          <div className="grid">
            {FIELDS.map(([k, label, type = "text"]) => (
              <label key={k} htmlFor={k}>{label}
                <input id={k} type={type} autoFocus={k === "name"} value={d[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
                {err[k] && <small role="alert">{err[k]}</small>}
              </label>
            ))}
            <div className="photo">
              {d.photo ? <img src={d.photo} alt="Profile preview" /> : <span className="av">?</span>}
              <label>Profile Photo<input type="file" accept="image/*" onChange={photo} />{err.photo && <small>{err.photo}</small>}</label>
            </div>
          </div>
          <p><b>Assigned Courses</b></p>
          <div className="mods">
            {COURSES.map((c) => <label key={c.id}><input type="checkbox" checked={d.courseIds.includes(c.id)} onChange={() => toggle(c.id)} />{c.title}</label>)}
          </div>
        </div>
        <div className="foot"><button type="button" onClick={onClose}>Cancel</button><button className="green">{isNew ? "Add Instructor" : "Save Changes"}</button></div>
      </form>
    </Modal>
  );
}

function Details({ i, onClose }) {
  const courses = i.courseIds.map(byId).filter(Boolean);
  return (
    <Modal label="Instructor details" title={i.name} onClose={onClose}>
      <div className="body">
        <p className="who"><Avatar i={i} /><span className={`badge ${i.status}`}>{i.status}</span></p>
        <div className="facts">
          {[["Email", i.email], ["Phone", i.phone], ["Qualification", i.qualification], ["Specialization", i.specialization], ["Experience", `${i.experience} years`]]
            .map(([k, v]) => <span key={k}>{k}<b>{v}</b></span>)}
        </div>
        <h3>Assigned courses ({courses.length})</h3>
        {courses.map((c) => (
          <details key={c.id} open>
            <summary>{c.title} · {c.category}</summary>
            <p>{c.description}</p>
            <b>Learning resources</b>
            {c.resources.length ? <ul>{c.resources.map((r) => <li key={r.name}>{r.name} ({r.type})</li>)}</ul> : <p>No resources uploaded yet.</p>}
          </details>
        ))}
        {!courses.length && <p>No courses assigned.</p>}
      </div>
      <div className="foot"><button onClick={onClose}>Close</button></div>
    </Modal>
  );
}

export default function Instructors() {
  const [rows, setRows] = useState(initial);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(null); // {mode:"form"|"view", item}

  const shown = rows.filter((r) =>
    `${r.name} ${r.email} ${r.specialization}`.toLowerCase().includes(query.trim().toLowerCase()) && (!status || r.status === status));
  const save = (d) => { setRows((l) => (l.some((r) => r.id === d.id) ? l.map((r) => (r.id === d.id ? d : r)) : [d, ...l])); setModal(null); };
  const toggle = (id) => setRows(rows.map((r) => (r.id === id ? { ...r, status: r.status === "Active" ? "Inactive" : "Active" } : r)));
  const remove = (r) => window.confirm(`Delete ${r.name}?`) && setRows(rows.filter((x) => x.id !== r.id));

  return (
    <div className="inst">
      <h1>Instructors</h1>
      <p className="sub">Manage instructors and review the content they share.</p>

      <div className="top">
        <h2>Instructor Management</h2>
        <button className="green" onClick={() => setModal({ mode: "form", item: {} })}>Add Instructor</button>
      </div>
      <div className="card filters">
        <input aria-label="Search instructors" placeholder="Search by name, email or specialization..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option><option>Active</option><option>Inactive</option>
        </select>
      </div>
      <div className="card">
        <table>
          <thead><tr>{["Name", "Email", "Specialization", "Courses", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td><div className="who"><Avatar i={r} /><button className="link" onClick={() => setModal({ mode: "view", item: r })}>{r.name}</button></div></td>
                <td>{r.email}</td><td>{r.specialization}</td><td>{r.courseIds.length}</td>
                <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                <td>
                  <button onClick={() => setModal({ mode: "view", item: r })}>View</button>
                  <button onClick={() => setModal({ mode: "form", item: r })}>Edit</button>
                  <button onClick={() => toggle(r.id)}>{r.status === "Active" ? "Deactivate" : "Activate"}</button>
                  <button className="danger" onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan="6">No instructors found.</td></tr>}
          </tbody>
        </table>
      </div>

      {modal?.mode === "form" && <InstructorForm initial={modal.item} others={rows.filter((r) => r.id !== modal.item.id)} onClose={() => setModal(null)} onSave={save} />}
      {modal?.mode === "view" && <Details i={rows.find((r) => r.id === modal.item.id) || modal.item} onClose={() => setModal(null)} />}

      <ContentReview />
    </div>
  );
}
