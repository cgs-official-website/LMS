import { useEffect, useMemo, useState } from "react";
import { useCourses } from "../../context/CourseContext";
// Styles live in superadmin.css (see the courses block provided with this update).

const COLORS = ["#1d3a6b", "#0f766e", "#7c3aed", "#b45309", "#be123c", "#0369a1", "#4d7c0f"];
const rupees = (n) => "₹" + n.toLocaleString("en-IN");
const where = (c) => c.institution || "Public";
const niceDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const lessonCount = (c) => c.modules.reduce((n, m) => n + m.lessons.length, 0);
const hoursText = (h) => `${Math.floor(h)}h${Math.round((h % 1) * 60) ? ` ${Math.round((h % 1) * 60)}m` : ""}`;
const unique = (list, key) => [...new Set(list.map(key))].sort();
const WITH_INSTRUCTOR = ["Draft", "Rejected"];

function Thumb({ c, big, categories }) {
  const color = COLORS[categories.indexOf(c.category) % COLORS.length];
  const initials = c.title.split(/\s+/).filter((w) => /[A-Za-z]/.test(w[0])).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span className={`cm-thumb ${big ? "big" : ""}`} style={{ background: `linear-gradient(135deg, ${color}, #0b1d3a)` }} aria-hidden="true">{initials}</span>;
}

function Modal({ title, onClose, small, children }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="cm-overlay">
      <div className={`cm-modal ${small ? "sm" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="cm-head"><h2>{title}</h2><button type="button" aria-label="Close" onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  );
}

function Details({ c, categories, onClose, onAction }) {
  const [tab, setTab] = useState("Overview");
  const modTitle = (id) => c.modules.find((m) => m.id === id)?.title || "General";
  const facts = [["Instructor", c.instructor], ["Institution", where(c)], ["Category", c.category], ["Type", c.type],
    ["Price", c.price ? rupees(c.price) : "Free"], ["Duration", hoursText(c.hours)], ["Enrolled students", c.enrolled.toLocaleString("en-IN")],
    ["Rating", c.ratings ? `★ ${c.rating} (${c.ratings} ratings)` : "No ratings yet"], ["Created", niceDate(c.createdAt)]];
  return (
    <Modal title={c.title} onClose={onClose}>
      <div className="cm-body">
        <Thumb c={c} big categories={categories} />
        <p><span className={`cm-badge ${c.status}`}>{c.status}</span></p>
        <div className="cm-inner" role="tablist">
          {["Overview", "Curriculum", "Resources"].map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t}</button>)}
        </div>
        {tab === "Overview" && (<>
          <p>{c.description}</p>
          <div className="cm-facts">{facts.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
          <h3>Syllabus: what students will learn</h3>
          {c.learn.length ? <ol>{c.learn.map((x) => <li key={x}>{x}</li>)}</ol> : <p className="cm-sub">The instructor has not added learning outcomes yet.</p>}
          {c.status === "Rejected" && c.reviewNote && <p className="cm-note"><b>Rejected:</b> {c.reviewNote}</p>}
          {c.status === "Draft" && <p className="cm-sub">Waiting for {c.instructor} to add content and submit it for review.</p>}
        </>)}
        {tab === "Curriculum" && (<>
          <p>{c.modules.length} modules · {lessonCount(c)} lessons · {hoursText(c.hours)}</p>
          {c.modules.map((m, i) => (
            <details className="cm-module" key={m.id} open={i === 0}>
              <summary>Module {i + 1}: {m.title}</summary>
              {m.lessons.length ? <ul>{m.lessons.map((l) => <li key={l.id}>{l.title}</li>)}</ul> : <p className="cm-sub">No lessons yet.</p>}
            </details>
          ))}
        </>)}
        {tab === "Resources" && (<>
          <h3>Learning materials ({c.materials.length})</h3>
          {c.materials.length ? <ul>{c.materials.map((x) => <li key={x.id}>{x.name} <small>· {modTitle(x.moduleId)}</small></li>)}</ul> : <p className="cm-sub">None uploaded yet.</p>}
          <h3>Assignments ({c.assignments.length})</h3>
          {c.assignments.length ? <ul>{c.assignments.map((x) => <li key={x.id}>{x.title} <small>· {x.points} points · due {x.dueDate}</small></li>)}</ul> : <p className="cm-sub">None created yet.</p>}
          <h3>Quizzes ({c.quizzes.length})</h3>
          {c.quizzes.length ? <ul>{c.quizzes.map((x) => <li key={x.id}>{x.title} <small>· {x.questions} questions</small></li>)}</ul> : <p className="cm-sub">None created yet.</p>}
        </>)}
      </div>
      <div className="cm-mfoot">
        <button onClick={onClose}>Close</button>
        {c.status === "Published" && <button className="cm-red" onClick={() => onAction("unpublish", c)}>Unpublish</button>}
        {c.status === "Unpublished" && <button className="cm-green" onClick={() => onAction("publish", c)}>Publish</button>}
        {c.status === "Pending" && <button className="cm-green" onClick={() => onAction("review", c)}>Review</button>}
      </div>
    </Modal>
  );
}

function Review({ c, onClose, onApprove, onReject }) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const reject = () => (reason.trim().length < 10 ? setErr("Enter a reason of at least 10 characters so the instructor can fix the course.") : onReject(reason.trim()));
  return (
    <Modal title="Review course" onClose={onClose}>
      <div className="cm-body">
        <p><b>{c.title}</b> by {c.instructor} · {where(c)}</p>
        <p>{c.modules.length} modules · {lessonCount(c)} lessons · {c.materials.length} materials · {c.quizzes.length} quizzes · {c.assignments.length} assignments</p>
        <label htmlFor="cm-reason">Rejection reason (required only when rejecting)
          <textarea id="cm-reason" rows="4" value={reason} onChange={(e) => { setReason(e.target.value); setErr(""); }} placeholder="Explain what needs to be corrected..." />
        </label>
        {err && <p className="cm-err" role="alert">{err}</p>}
      </div>
      <div className="cm-mfoot">
        <button onClick={onClose}>Cancel</button>
        <button className="cm-red" onClick={reject}>Reject</button>
        <button className="cm-green" onClick={onApprove}>Approve &amp; Publish</button>
      </div>
    </Modal>
  );
}

function Confirm({ title, message, label, danger, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} small>
      <div className="cm-body"><p>{message}</p></div>
      <div className="cm-mfoot"><button onClick={onClose}>Cancel</button><button className={danger ? "cm-red" : "cm-green"} onClick={onConfirm}>{label}</button></div>
    </Modal>
  );
}

let key = 0;
const newModule = () => ({ key: ++key, title: "", lessons: "" });

function AddCourse({ instructors, categories, institutions, onClose, onSave }) {
  const [d, setD] = useState({ title: "", description: "", category: "", type: "Paid", price: "", hours: "", institution: "", instructorId: "", modules: [newModule()] });
  const [err, setErr] = useState({});
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const setMod = (i, k, v) => setD({ ...d, modules: d.modules.map((m, j) => (j === i ? { ...m, [k]: v } : m)) });

  const submit = (e) => {
    e.preventDefault();
    const f = {};
    if (d.title.trim().length < 3) f.title = "Enter a course title";
    if (d.description.trim().length < 20) f.description = "Write at least 20 characters";
    if (!d.category.trim()) f.category = "Enter or pick a category";
    if (d.type === "Paid" && !(Number(d.price) > 0)) f.price = "Enter a price greater than 0";
    if (!(Number(d.hours) > 0) || Number(d.hours) > 1000) f.hours = "Enter the duration in hours";
    if (!d.instructorId) f.instructorId = "Assign an instructor";
    const modules = d.modules.map((m) => ({ title: m.title.trim(), lessons: m.lessons.split("\n").map((x) => x.trim()).filter(Boolean) }));
    if (modules.some((m) => !m.title || !m.lessons.length)) f.modules = "Every module needs a title and at least one lesson title.";
    setErr(f);
    const first = Object.keys(f)[0];
    if (first) return document.getElementById("cm-" + first)?.focus();
    onSave({ ...d, title: d.title.trim(), description: d.description.trim(), category: d.category.trim(), price: Number(d.price) || 0, hours: Number(d.hours), modules });
  };

  const error = (k) => err[k] && <span className="cm-err" role="alert">{err[k]}</span>;
  return (
    <Modal title="Add Course" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="cm-body">
          <div className="cm-form">
            <label className="wide" htmlFor="cm-title">Course Title *<input id="cm-title" autoFocus value={d.title} onChange={set("title")} />{error("title")}</label>
            <label className="wide" htmlFor="cm-description">Description *<textarea id="cm-description" rows="3" value={d.description} onChange={set("description")} />{error("description")}</label>
            <label htmlFor="cm-category">Category *<input id="cm-category" list="cm-cats" value={d.category} onChange={set("category")} /><datalist id="cm-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>{error("category")}</label>
            <label htmlFor="cm-institution">Institution
              <select id="cm-institution" value={d.institution} onChange={set("institution")}><option value="">Public (no institution)</option>{institutions.map((i) => <option key={i}>{i}</option>)}</select>
            </label>
            <label htmlFor="cm-type">Course Type *
              <select id="cm-type" value={d.type} onChange={(e) => setD({ ...d, type: e.target.value, price: e.target.value === "Free" ? "" : d.price })}><option>Paid</option><option>Free</option></select>
            </label>
            <label htmlFor="cm-price">Price (₹){d.type === "Paid" && " *"}<input id="cm-price" type="number" min="1" disabled={d.type === "Free"} value={d.price} onChange={set("price")} />{error("price")}</label>
            <label htmlFor="cm-hours">Duration (hours) *<input id="cm-hours" type="number" min="0.5" step="0.5" value={d.hours} onChange={set("hours")} />{error("hours")}</label>
            <label htmlFor="cm-instructorId">Assign Instructor *
              <select id="cm-instructorId" value={d.instructorId} onChange={set("instructorId")}><option value="">Select instructor</option>{instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
              {error("instructorId")}
            </label>
          </div>
          <h3>Initial course structure</h3>
          <p className="cm-sub">Add modules and lesson titles. The instructor adds content, materials, quizzes and assignments.</p>
          {d.modules.map((m, i) => (
            <div className="cm-modrow" key={m.key}>
              <label>Module {i + 1} title<input value={m.title} onChange={(e) => setMod(i, "title", e.target.value)} /></label>
              <label>Lesson titles (one per line)<textarea rows="3" value={m.lessons} onChange={(e) => setMod(i, "lessons", e.target.value)} /></label>
              {d.modules.length > 1 && <button type="button" className="cm-danger" onClick={() => setD({ ...d, modules: d.modules.filter((_, j) => j !== i) })}>Remove module</button>}
            </div>
          ))}
          <p id="cm-modules" tabIndex={-1}>{error("modules")}</p>
          <button type="button" onClick={() => setD({ ...d, modules: [...d.modules, newModule()] })}>+ Add module</button>
        </div>
        <div className="cm-mfoot"><button type="button" onClick={onClose}>Cancel</button><button className="cm-primary">Create &amp; Assign Course</button></div>
      </form>
    </Modal>
  );
}

const EMPTY = { q: "", instructor: "", institution: "", category: "", type: "", status: "" };

export default function Courses() {
  const { courses, instructors, addCourse, deleteCourse, setStatus } = useCourses();
  const [tab, setTab] = useState("All");
  const [f, setF] = useState(EMPTY);
  const [modal, setModal] = useState(null); // { kind: add|view|review|publish|unpublish|delete, course }
  const [toast, setToast] = useState("");

  const categories = useMemo(() => unique(courses, (x) => x.category), [courses]);
  const institutions = useMemo(() => unique(courses.filter((x) => x.institution), (x) => x.institution), [courses]);
  const say = (t) => { setToast(t); setTimeout(() => setToast(""), 5000); };
  const open = (kind, course) => setModal({ kind, course });
  const close = () => setModal(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const shown = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return courses.filter((c) =>
      (tab === "All" || (tab === "Institution" ? c.institution : !c.institution)) &&
      (!q || `${c.title} ${c.instructor} ${where(c)}`.toLowerCase().includes(q)) &&
      (!f.instructor || c.instructor === f.instructor) && (!f.institution || where(c) === f.institution) &&
      (!f.category || c.category === f.category) && (!f.type || c.type === f.type) && (!f.status || c.status === f.status));
  }, [courses, tab, f]);

  const run = {
    approve: (c) => { setStatus(c.id, "Published"); say(`${c.title} was approved and published.`); close(); },
    reject: (c, reason) => { setStatus(c.id, "Rejected", reason); say(`${c.title} was sent back to ${c.instructor} with your feedback.`); close(); },
    publish: (c) => { setStatus(c.id, "Published"); say(`${c.title} is now published.`); close(); },
    unpublish: (c) => { setStatus(c.id, "Unpublished"); say(`${c.title} was unpublished.`); close(); },
    delete: (c) => { deleteCourse(c.id); say(`${c.title} was deleted.`); close(); },
  };
  const create = (data) => {
    const course = addCourse(data);
    say(`${course.title} was created and assigned to ${course.instructor}. It now appears in their My Courses.`);
    close();
  };
  const c = modal?.course && courses.find((x) => x.id === modal.course.id);
  const free = courses.filter((x) => !x.price).length;
  const select = (k, label, options) => (
    <label>{label}<select value={f[k]} onChange={set(k)}><option value="">All</option>{options.map((o) => <option key={o}>{o}</option>)}</select></label>
  );

  return (
    <div className="cm">
      <div className="cm-top">
        <div><h1>Course Management</h1><p className="cm-sub">Create courses, assign instructors and approve what they submit.</p></div>
        <button className="cm-primary" onClick={() => open("add")}>+ Add Course</button>
      </div>
      {toast && <p className="cm-toast" role="status">{toast}</p>}

      <div className="cm-cards">
        <div className="cm-card"><span>Total Courses</span><b>{courses.length}</b><small>{courses.filter((x) => x.status === "Published").length} published · {courses.filter((x) => x.status === "Pending").length} awaiting review</small></div>
        <div className="cm-card"><span>Free Courses</span><b>{free}</b><small>No price</small></div>
        <div className="cm-card"><span>Paid Courses</span><b>{courses.length - free}</b><small>With a price</small></div>
      </div>

      <div className="cm-tabs" role="tablist">
        {[["All", "All Courses", courses.length], ["Institution", "Institution Courses", courses.filter((x) => x.institution).length], ["Public", "Public Courses", courses.filter((x) => !x.institution).length]].map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`cm-tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{label}<em>{n}</em></button>
        ))}
      </div>

      <div className="cm-panel">
        <div className="cm-filters">
          <label className="cm-search">Search<input placeholder="Course, instructor or institution..." value={f.q} onChange={set("q")} /></label>
          {select("instructor", "Instructor", unique(courses, (x) => x.instructor))}
          {select("institution", "Institution", unique(courses, where))}
          {select("category", "Category", categories)}
          {select("type", "Type", ["Free", "Paid"])}
          {select("status", "Status", ["Draft", "Pending", "Published", "Unpublished", "Rejected"])}
          <button onClick={() => setF(EMPTY)}>Clear</button>
        </div>
        <div className="cm-scroll">
          <table>
            <thead><tr>{["Thumbnail", "Course Name", "Instructor", "Institution", "Category", "Type", "Price", "Enrolled", "Created", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((x) => (
                <tr key={x.id}>
                  <td><Thumb c={x} categories={categories} /></td>
                  <td><b>{x.title}</b><small>{x.modules.length} modules · {lessonCount(x)} lessons</small></td>
                  <td>{x.instructor}</td><td>{where(x)}</td><td>{x.category}</td>
                  <td><span className={`cm-badge ${x.type}`}>{x.type}</span></td>
                  <td>{x.price ? rupees(x.price) : "Free"}</td>
                  <td>{x.enrolled.toLocaleString("en-IN")}</td><td>{niceDate(x.createdAt)}</td>
                  <td><span className={`cm-badge ${x.status}`}>{x.status}</span></td>
                  <td className="cm-acts">
                    <button onClick={() => open("view", x)}>View</button>
                    {x.status === "Published" && <button onClick={() => open("unpublish", x)}>Unpublish</button>}
                    {x.status === "Unpublished" && <button onClick={() => open("publish", x)}>Publish</button>}
                    {x.status === "Pending" && <button onClick={() => open("review", x)}>Review</button>}
                    {WITH_INSTRUCTOR.includes(x.status) && <button disabled title="The instructor must submit this course for review">With instructor</button>}
                    <button className="cm-danger" onClick={() => open("delete", x)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!shown.length && <div className="cm-empty">No courses match your filters.</div>}
        </div>
        <div className="cm-foot">Showing {shown.length} of {courses.length} courses</div>
      </div>

      {modal?.kind === "add" && <AddCourse instructors={instructors} categories={categories} institutions={institutions} onClose={close} onSave={create} />}
      {c && modal.kind === "view" && <Details c={c} categories={categories} onClose={close} onAction={open} />}
      {c && modal.kind === "review" && <Review c={c} onClose={close} onApprove={() => run.approve(c)} onReject={(r) => run.reject(c, r)} />}
      {c && modal.kind === "publish" && <Confirm title="Publish course?" message={`${c.title} will become visible to learners.`} label="Publish" onConfirm={() => run.publish(c)} onClose={close} />}
      {c && modal.kind === "unpublish" && <Confirm danger title="Unpublish course?" message={`${c.title} will be hidden from learners. Enrolled students (${c.enrolled}) keep their records.`} label="Unpublish" onConfirm={() => run.unpublish(c)} onClose={close} />}
      {c && modal.kind === "delete" && <Confirm danger title="Delete course?" message={`This permanently deletes ${c.title}, including the instructor's lessons and materials. This cannot be undone.`} label="Delete" onConfirm={() => run.delete(c)} onClose={close} />}
    </div>
  );
}
