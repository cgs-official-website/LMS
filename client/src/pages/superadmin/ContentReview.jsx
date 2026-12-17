import { useEffect, useState } from "react";

const resources = [
  ["Arun Kumar", "Python for Beginners", "Week 1 Notes", "PDF", "Good"],
  ["Arun Kumar", "Python for Beginners", "Loops Walkthrough", "Video", "Good"],
  ["Meena R", "Data Science with Python", "Pandas Cheat Sheet", "PDF", "Bad"],
  ["Meena R", "Data Science with Python", "Module 3 Slides", "PPT", "No Content"],
  ["John Smith", "React: The Complete Guide", "Hooks Deep Dive", "Video", "Good"],
  ["John Smith", "React: The Complete Guide", "Project Brief", "DOCX", "Good"],
  ["Sarah Williams", "Digital Marketing Mastery", "SEO Basics", "PPT", "Bad"],
  ["Emily Johnson", "Intro to Statistics", "Practice Questions", "PDF", "No Content"],
].map(([instructor, course, title, type, quality], i) => ({
  id: i + 1, instructor, course, title, type, quality, status: "Pending", feedback: "",
}));

const STATUS = { Pending: "Pending Review", Approved: "Approved", Changes: "Needs Changes" };
const QUALITY = { Good: "Good", Bad: "Bad", "No Content": "Empty" };

function Modal({ children, onClose, label }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </div>
  );
}

export default function ContentReview() {
  const [rows, setRows] = useState(resources);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [quality, setQuality] = useState("");
  const [preview, setPreview] = useState(null);
  const [fixing, setFixing] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const count = (s) => rows.filter((r) => r.status === s).length;
  const reviewed = rows.length - count("Pending");
  const update = (id, changes) => setRows((list) => list.map((r) => (r.id === id ? { ...r, ...changes } : r)));

  const shown = rows.filter((r) =>
    `${r.instructor} ${r.course} ${r.title}`.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!status || r.status === status) && (!quality || r.quality === quality));

  const openFix = (r) => { setFixing(r); setText(r.feedback); setError(""); };
  const sendFeedback = (e) => {
    e.preventDefault();
    if (text.trim().length < 10) return setError("Please write at least 10 characters so the instructor knows what to fix.");
    update(fixing.id, { status: "Changes", feedback: text.trim() });
    setFixing(null);
  };

  return (
    <div className="review">
      <h2>Content Review</h2>
      <p className="sub">Check the quality of shared resources and send feedback to instructors.</p>

      <div className="card summary">
        <b>{reviewed} of {rows.length} reviewed</b>
        <progress value={reviewed} max={rows.length} aria-label="Review progress" />
        <span>Approved: {count("Approved")}</span>
        <span>Needs changes: {count("Changes")}</span>
        <span>Pending: {count("Pending")}</span>
      </div>

      <div className="card filters">
        <input aria-label="Search resources" placeholder="Search by instructor, course or resource..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Review status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Quality" value={quality} onChange={(e) => setQuality(e.target.value)}>
          <option value="">All quality</option><option>Good</option><option>Bad</option><option>No Content</option>
        </select>
      </div>

      <div className="cards">
        {shown.map((r) => (
          <article className="card res" key={r.id}>
            <div className="tags">
              <span className={`badge ${r.status}`}>{STATUS[r.status]}</span>
              <span className={`badge ${QUALITY[r.quality]}`}>Quality: {r.quality}</span>
            </div>
            <h3>{r.title} <span className="badge type">{r.type}</span></h3>
            <div className="meta">
              <span>Instructor: <b>{r.instructor}</b></span>
              <span>Course: <b>{r.course}</b></span>
            </div>
            {r.status === "Changes" && <p className="note"><b>Feedback sent:</b> {r.feedback}</p>}
            <button className="preview" onClick={() => setPreview(r)}>Preview Resource</button>
            <div className="acts">
              <button className="ok" disabled={r.quality === "No Content" || r.status === "Approved"}
                title={r.quality === "No Content" ? "Nothing to approve" : undefined}
                onClick={() => update(r.id, { status: "Approved", feedback: "" })}>
                {r.status === "Approved" ? "Approved ✓" : "Approve"}
              </button>
              <button className="fix" onClick={() => openFix(r)}>Needs Changes</button>
            </div>
          </article>
        ))}
      </div>
      {!shown.length && <div className="card">No resources match your filters.</div>}

      {preview && (
        <Modal label="Resource preview" onClose={() => setPreview(null)}>
          <h3>{preview.title}</h3>
          <div className="meta"><span>{preview.type} · {preview.course} · {preview.instructor}</span></div>
          <div className="stage">
            {preview.quality === "No Content"
              ? <span>This resource has no content.</span>
              : <span><b>{preview.type} preview</b><br />Sample only. Show the real file here once your API provides its URL.</span>}
          </div>
          <div className="mfoot"><button onClick={() => setPreview(null)}>Close</button></div>
        </Modal>
      )}

      {fixing && (
        <Modal label="Request changes" onClose={() => setFixing(null)}>
          <form onSubmit={sendFeedback}>
            <h3>Request changes</h3>
            <div className="meta"><span>{fixing.title} · {fixing.instructor} · {fixing.course}</span></div>
            <label htmlFor="fb">Feedback for the instructor</label>
            <textarea id="fb" rows="5" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Explain what needs to be corrected..." />
            {error && <small role="alert">{error}</small>}
            <div className="mfoot">
              <button type="button" onClick={() => setFixing(null)}>Cancel</button>
              <button className="fix">Send Feedback</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
