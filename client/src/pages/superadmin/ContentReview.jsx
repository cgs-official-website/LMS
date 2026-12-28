import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";

const STATUS = {
  PENDING: "Pending Review",
  PUBLISHED: "Approved",
  CHANGES_REQUESTED: "Needs Changes",
  REJECTED: "Rejected",
  DRAFT: "Draft",
};

const STATUS_CLASS = {
  PENDING: "Pending",
  PUBLISHED: "Approved",
  CHANGES_REQUESTED: "Changes",
  REJECTED: "Changes",
  DRAFT: "Pending",
};

function Modal({ children, onClose, label }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

export default function ContentReview({ onCourseUpdated }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [preview, setPreview] = useState(null);
  const [fixing, setFixing] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setApiError("");
    try {
      const res = await api.get("/superadmin/courses", { params: { limit: 100 } });
      const mapped = (res.data?.data || []).map((c) => {
        const materialCount = c._count?.materials ?? 0;
        const moduleCount = c._count?.modules ?? 0;
        return {
          id: c.id,
          instructor: c.instructor?.name || "Unassigned",
          course: c.title,
          title: `${c.title} (${moduleCount} modules · ${materialCount} materials)`,
          type: c.category?.name || "Course",
          quality: materialCount > 0 || moduleCount > 0 ? "Good" : "No Content",
          status: c.status,
          feedback: c.reviewNote || "",
        };
      });
      setRows(mapped);
    } catch (err) {
      setApiError(err.response?.data?.message || err.message || "Failed to load course content.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const count = (s) => rows.filter((r) => r.status === s).length;
  const reviewed = rows.length - count("PENDING");

  const shown = rows.filter(
    (r) =>
      `${r.instructor} ${r.course} ${r.title}`.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!status || r.status === status)
  );

  const approve = async (r) => {
    setApiError("");
    try {
      await api.patch(`/superadmin/courses/${r.id}/approve`);
      await loadCourses();
      onCourseUpdated?.();
    } catch (err) {
      setApiError(err.response?.data?.message || err.message || "Failed to approve course.");
    }
  };

  const openPreview = async (r) => {
    try {
      const res = await api.get(`/superadmin/courses/${r.id}`);
      const c = res.data?.data;
      setPreview({
        ...r,
        modules: c?.modules || [],
        materials: c?.materials || [],
      });
    } catch (err) {
      setApiError(err.response?.data?.message || err.message || "Failed to load course preview.");
    }
  };

  const openFix = (r) => {
    setFixing(r);
    setText(r.feedback);
    setError("");
  };

  const sendFeedback = async (e) => {
    e.preventDefault();
    if (text.trim().length < 10) {
      return setError("Please write at least 10 characters so the instructor knows what to fix.");
    }
    try {
      await api.patch(`/superadmin/courses/${fixing.id}/request-changes`, { reviewNote: text.trim() });
      setFixing(null);
      await loadCourses();
      onCourseUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to send feedback.");
    }
  };

  return (
    <div className="review">
      <h2>Content Review</h2>
      <p className="sub">Check course modules &amp; materials in PostgreSQL and send feedback to instructors.</p>

      {apiError && (
        <div className="card" role="alert" style={{ color: "#b91c1c", background: "#fef2f2" }}>
          {apiError}
        </div>
      )}

      <div className="card summary">
        <b>{reviewed} of {rows.length} reviewed</b>
        <progress value={reviewed} max={Math.max(1, rows.length)} aria-label="Review progress" />
        <span>Approved: {count("PUBLISHED")}</span>
        <span>Needs changes: {count("CHANGES_REQUESTED")}</span>
        <span>Pending: {count("PENDING")}</span>
      </div>

      <div className="card filters">
        <input aria-label="Search resources" placeholder="Search by instructor, course or resource..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Review status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {loading && !rows.length ? (
        <p style={{ color: "#64748b" }}>Loading course content...</p>
      ) : (
        <div className="cards">
          {shown.map((r) => (
            <article className="card res" key={r.id}>
              <div className="tags">
                <span className={`badge ${STATUS_CLASS[r.status] || "Pending"}`}>{STATUS[r.status] || r.status}</span>
                <span className={`badge ${r.quality === "Good" ? "Good" : "Empty"}`}>Content: {r.quality}</span>
              </div>
              <h3>{r.course} <span className="badge type">{r.type}</span></h3>
              <div className="meta">
                <span>Instructor: <b>{r.instructor}</b></span>
                <span>Summary: <b>{r.title}</b></span>
              </div>
              {r.feedback && <p className="note"><b>Feedback sent:</b> {r.feedback}</p>}
              <button className="preview" onClick={() => openPreview(r)}>Preview Course Content</button>
              <div className="acts">
                <button
                  className="ok"
                  disabled={r.status === "PUBLISHED"}
                  onClick={() => approve(r)}
                >
                  {r.status === "PUBLISHED" ? "Approved ✓" : "Approve"}
                </button>
                <button className="fix" onClick={() => openFix(r)}>Needs Changes</button>
              </div>
            </article>
          ))}
        </div>
      )}
      {!loading && !shown.length && <div className="card">No courses match your filters.</div>}

      {preview && (
        <Modal label="Resource preview" onClose={() => setPreview(null)}>
          <h3>{preview.course}</h3>
          <div className="meta"><span>{preview.type} · {preview.instructor}</span></div>
          <div className="stage" style={{ textAlign: "left", padding: 16 }}>
            <p><b>Modules ({preview.modules.length}):</b></p>
            {preview.modules.length ? (
              <ul>
                {preview.modules.map((m) => (
                  <li key={m.id}>{m.title} ({m.lessons?.length || 0} lessons)</li>
                ))}
              </ul>
            ) : (
              <p>No modules uploaded yet.</p>
            )}
            <p style={{ marginTop: 10 }}><b>Materials ({preview.materials.length}):</b></p>
            {preview.materials.length ? (
              <ul>
                {preview.materials.map((mt) => (
                  <li key={mt.id}>{mt.name} ({mt.fileType})</li>
                ))}
              </ul>
            ) : (
              <p>No materials uploaded yet.</p>
            )}
          </div>
          <div className="mfoot"><button onClick={() => setPreview(null)}>Close</button></div>
        </Modal>
      )}

      {fixing && (
        <Modal label="Request changes" onClose={() => setFixing(null)}>
          <form onSubmit={sendFeedback}>
            <h3>Request changes</h3>
            <div className="meta"><span>{fixing.course} · {fixing.instructor}</span></div>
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
