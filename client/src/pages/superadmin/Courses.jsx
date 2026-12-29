import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Film,
  GraduationCap,
  HelpCircle,
  ImagePlus,
  PlayCircle,
  Plus,
  Trash2,
  Upload,
  UserCheck,
} from "lucide-react";
import { useCourses } from "../../context/CourseContext";

const COLORS = ["#5b21b6", "#4f46e5", "#0f766e", "#6d28d9", "#334155", "#0369a1", "#7c3aed"];
const rupees = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const where = (c) => c.institution || "Public LMS";
const niceDate = (d) =>
  d
    ? new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "–";
const lessonCount = (c) =>
  c.modules?.length ? c.modules.reduce((n, m) => n + (m.lessons?.length || 0), 0) : c.moduleCount || 0;
const hoursText = (h) => `${Math.floor(h)}h${Math.round((h % 1) * 60) ? ` ${Math.round((h % 1) * 60)}m` : ""}`;
const unique = (list, key) => [...new Set(list.map(key))].sort();

const VIDEO_EXT_RE = /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i;
const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|svg)(\?|#|$)/i;
const PDF_EXT_RE = /\.pdf(\?|#|$)/i;

function isVideoResource(item) {
  const type = String(item.fileType || "").toLowerCase();
  const url = String(item.fileUrl || "").toLowerCase();
  return (
    type.includes("video") ||
    type === "mp4" ||
    type === "webm" ||
    VIDEO_EXT_RE.test(url) ||
    url.includes("youtube.com") ||
    url.includes("youtu.be") ||
    url.includes("vimeo.com")
  );
}

function getEmbedVideoUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith("/embed/")) return url;
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.replace("/", "");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

function formatRole(role) {
  if (role === "INSTRUCTOR") return "Instructor";
  if (role === "TEACHER") return "Teacher / Instructor";
  return role || "Instructor";
}

function Thumb({ c, big, categories }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [c?.thumbnailUrl]);

  const idx = Math.max(0, categories.indexOf(c.category));
  const color = COLORS[idx % COLORS.length];
  const initials = String(c.title || "C")
    .split(/\s+/)
    .filter((w) => /[A-Za-z]/.test(w[0]))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  if (c.thumbnailUrl && !imgFailed) {
    return (
      <span className={`cm-thumb has-img ${big ? "big" : ""}`}>
        <img
          src={c.thumbnailUrl}
          alt={c.title}
          className="cm-thumb-img"
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className={`cm-thumb ${big ? "big" : ""}`}
      style={{ background: `linear-gradient(135deg, ${color}, #210f45)` }}
      aria-hidden="true"
    >
      {initials || "C"}
    </span>
  );
}

function Modal({ title, wide, small, onClose, children }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="cm-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className={`cm-modal ${small ? "sm" : ""} ${wide ? "cm-modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="cm-head">
          <h2>{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function MediaPreview({ item }) {
  if (!item) return null;
  const url = item.fileUrl || "";
  const type = String(item.fileType || "").toLowerCase();

  if (!url) {
    return (
      <div className="cm-preview-box">
        <div className="cm-preview-bar">
          <b>Preview: {item.name}</b>
          <small>{item.fileType || item.kind}</small>
        </div>
        <p className="cm-sub" style={{ padding: 14 }}>No preview URL is attached to this resource.</p>
      </div>
    );
  }

  const embedUrl = item.kind === "video" || isVideoResource(item) ? getEmbedVideoUrl(url) : null;
  const isImage = type.startsWith("image/") || IMAGE_EXT_RE.test(url) || url.startsWith("data:image/");
  const isPdf = type === "application/pdf" || type.includes("pdf") || PDF_EXT_RE.test(url) || url.startsWith("data:application/pdf");
  const isDirectVideo = item.kind === "video" || isVideoResource(item);

  return (
    <div className="cm-preview-box">
      <div className="cm-preview-bar">
        <div>
          <b>Preview: {item.name}</b>
          <small>{item.subtitle || item.fileType || item.kind}</small>
        </div>
        <a href={url} target="_blank" rel="noreferrer" className="cm-ext-link">
          <ExternalLink size={14} /> Open
        </a>
      </div>

      {embedUrl ? (
        <iframe title={item.name} src={embedUrl} className="cm-preview-frame" allowFullScreen />
      ) : isDirectVideo ? (
        <video controls preload="metadata" src={url} className="cm-preview-video" />
      ) : isImage ? (
        <img src={url} alt={item.name} className="cm-preview-img" />
      ) : isPdf || url.startsWith("http") || url.startsWith("/") || url.startsWith("data:") ? (
        <iframe title={item.name} src={url} className="cm-preview-frame" />
      ) : (
        <p className="cm-sub" style={{ padding: 14 }}>
          Use the Open button above to inspect {item.name}.
        </p>
      )}
    </div>
  );
}

function CourseReviewModal({ courseSummary, getCourseDetails, categories, onClose, onApprove, onReject, onRequestChanges }) {
  const [c, setC] = useState(courseSummary);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [previewItem, setPreviewItem] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoadingDetails(true);
    getCourseDetails(courseSummary.id)
      .then((full) => {
        if (!mounted || !full) return;
        setC(full);
      })
      .catch((ex) => {
        if (mounted) setErr(ex.response?.data?.message || ex.message || "Failed to load complete course details.");
      })
      .finally(() => {
        if (mounted) setLoadingDetails(false);
      });
    return () => {
      mounted = false;
    };
  }, [courseSummary.id, getCourseDetails]);

  const modTitle = (id) => c.modules.find((m) => m.id === id)?.title || "General";

  const { videos, documents } = useMemo(() => {
    const vids = [];
    const docs = [];

    (c.modules || []).forEach((m, mIdx) => {
      (m.lessons || []).forEach((l, lIdx) => {
        if (l.videoUrl) {
          vids.push({
            id: `lesson-${l.id}`,
            name: l.title,
            subtitle: `Module ${mIdx + 1}: ${m.title} · Lesson ${lIdx + 1}${l.durationMinutes ? ` · ${l.durationMinutes} min` : ""}`,
            fileType: "Lesson Video",
            fileUrl: l.videoUrl,
            kind: "video",
          });
        }
      });
    });

    (c.materials || []).forEach((mat) => {
      const entry = {
        id: `mat-${mat.id}`,
        name: mat.name,
        subtitle: `${modTitle(mat.moduleId)} · ${mat.fileType || "Material"}`,
        fileType: mat.fileType || "Document",
        fileUrl: mat.fileUrl || "",
        kind: isVideoResource(mat) ? "video" : "document",
      };
      if (entry.kind === "video") vids.push(entry);
      else docs.push(entry);
    });

    return { videos: vids, documents: docs };
  }, [c.modules, c.materials]);

  useEffect(() => {
    if (previewItem) return;
    if (videos.length) setPreviewItem(videos[0]);
    else if (documents.length) setPreviewItem(documents[0]);
  }, [videos, documents, previewItem]);

  const inst = c.instructorDetails;
  const facts = [
    ["Course Type", c.type],
    ["Category", c.category],
    ["Language", c.language || "English"],
    ["Duration", hoursText(c.hours)],
    ["Pricing", c.price ? rupees(c.price) : "Free"],
    ["Visibility Scope", where(c)],
    ["Submitted Date", niceDate(c.createdAt)],
  ];

  const handleApprove = async () => {
    setErr("");
    setBusy(true);
    try {
      await onApprove(c);
    } catch (ex) {
      setErr(ex.response?.data?.message || ex.message || "Failed to approve course.");
      setBusy(false);
    }
  };

  const handleDecision = async (fn, label) => {
    if (feedback.trim().length < 10) {
      return setErr(`Enter at least 10 characters of feedback before choosing ${label}.`);
    }
    setErr("");
    setBusy(true);
    try {
      await fn(c, feedback.trim());
    } catch (ex) {
      setErr(ex.response?.data?.message || ex.message || `Failed to ${label.toLowerCase()} course.`);
      setBusy(false);
    }
  };

  return (
    <Modal title={`Course Review — ${c.title}`} wide onClose={onClose}>
      <div className="cm-body">
        <Thumb c={c} big categories={categories} />

        <div className="cm-review-badges">
          <span className={`cm-badge ${c.status}`}>{c.status}</span>
          <span className={`cm-badge ${c.type}`}>{c.type}</span>
          <span className="cm-pill">{c.category}</span>
          {loadingDetails && <small className="cm-sub">Loading full modules and materials...</small>}
        </div>

        <div className="cm-section-block">
          <h3>Course Name &amp; Description</h3>
          <p className="cm-course-title-lg">{c.title}</p>
          <p className="cm-desc-text">{c.description}</p>
          {c.learn.length > 0 && (
            <>
              <h4 className="cm-subheading">What Students Will Learn</h4>
              <ol>{c.learn.map((x) => <li key={x}>{x}</li>)}</ol>
            </>
          )}
        </div>

        <div className="cm-facts">
          {facts.map(([k, v]) => (
            <div key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>

        <div className="cm-instructor-card">
          <div className="cm-inst-head">
            <UserCheck size={18} />
            <h3>Instructor Details</h3>
          </div>
          <div className="cm-facts" style={{ margin: "10px 0 0" }}>
            <div>
              <span>Name</span>
              <b>{inst?.name || c.instructor}</b>
            </div>
            <div>
              <span>Role</span>
              <b>{formatRole(inst?.role)}</b>
            </div>
            <div>
              <span>Email</span>
              <b>{inst?.email || "Not provided"}</b>
            </div>
            <div>
              <span>Phone</span>
              <b>{inst?.phone || "Not provided"}</b>
            </div>
            {inst?.qualification && (
              <div>
                <span>Qualification</span>
                <b>{inst.qualification}</b>
              </div>
            )}
            {inst?.specialization && (
              <div>
                <span>Specialization</span>
                <b>{inst.specialization}</b>
              </div>
            )}
            {inst?.experienceYears > 0 && (
              <div>
                <span>Experience</span>
                <b>{inst.experienceYears} years</b>
              </div>
            )}
            {inst?.institutionName && (
              <div>
                <span>Institution</span>
                <b>{inst.institutionName}</b>
              </div>
            )}
          </div>
          {inst?.bio && <p className="cm-sub" style={{ marginTop: 10 }}>{inst.bio}</p>}
        </div>

        <div className="cm-section-block">
          <h3>Videos &amp; Documents / PDFs ({videos.length + documents.length})</h3>
          <div className="cm-media-grid">
            <div className="cm-media-col">
              <h4 className="cm-subheading"><Film size={15} /> Videos ({videos.length})</h4>
              {videos.length ? (
                <ul className="cm-media-list">
                  {videos.map((v) => (
                    <li key={v.id} className={previewItem?.id === v.id ? "active" : ""}>
                      <div>
                        <b>{v.name}</b>
                        <small>{v.subtitle}</small>
                      </div>
                      <button type="button" onClick={() => setPreviewItem(v)}>
                        <PlayCircle size={14} /> Preview
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="cm-sub">No video lessons or video materials uploaded.</p>
              )}
            </div>

            <div className="cm-media-col">
              <h4 className="cm-subheading"><FileText size={15} /> Documents &amp; PDFs ({documents.length})</h4>
              {documents.length ? (
                <ul className="cm-media-list">
                  {documents.map((doc) => (
                    <li key={doc.id} className={previewItem?.id === doc.id ? "active" : ""}>
                      <div>
                        <b>{doc.name}</b>
                        <small>{doc.subtitle}</small>
                      </div>
                      <button type="button" onClick={() => setPreviewItem(doc)}>
                        <Eye size={14} /> Preview
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="cm-sub">No documents or PDFs uploaded.</p>
              )}
            </div>
          </div>

          {previewItem && <MediaPreview item={previewItem} />}
        </div>

        <div className="cm-section-block">
          <h3>
            Modules, Lessons &amp; Learning Materials ({c.modules.length} modules · {lessonCount(c)} lessons)
          </h3>
          {c.modules.length ? (
            c.modules.map((m, i) => (
              <details className="cm-module" key={m.id} open>
                <summary>
                  Module {i + 1}: {m.title} <small>({m.lessons.length} lessons)</small>
                </summary>
                {m.lessons.length ? (
                  <ul className="cm-lesson-list">
                    {m.lessons.map((l, lIdx) => (
                      <li key={l.id}>
                        <div className="cm-lesson-row">
                          <div>
                            <b>{lIdx + 1}. {l.title}</b>
                            {l.durationMinutes > 0 && (
                              <span className="cm-lesson-meta">
                                <Clock size={12} /> {l.durationMinutes} min
                              </span>
                            )}
                            {l.content && <p className="cm-lesson-desc">{l.content}</p>}
                          </div>
                          {l.videoUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewItem({
                                  id: `lesson-${l.id}`,
                                  name: l.title,
                                  subtitle: `Module ${i + 1}: ${m.title}`,
                                  fileType: "Lesson Video",
                                  fileUrl: l.videoUrl,
                                  kind: "video",
                                })
                              }
                            >
                              <PlayCircle size={14} /> Preview Video
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="cm-sub">No lessons added in this module.</p>
                )}
              </details>
            ))
          ) : (
            <p className="cm-sub">No modules uploaded yet.</p>
          )}

          {c.materials.length > 0 && (
            <>
              <h4 className="cm-subheading" style={{ marginTop: 14 }}>
                Learning Materials ({c.materials.length})
              </h4>
              <ul className="cm-media-list">
                {c.materials.map((mat) => (
                  <li key={mat.id}>
                    <div>
                      <b>{mat.name}</b>
                      <small>{modTitle(mat.moduleId)} · {mat.fileType || "File"}</small>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewItem({
                          id: `mat-${mat.id}`,
                          name: mat.name,
                          subtitle: `${modTitle(mat.moduleId)} · ${mat.fileType || "Material"}`,
                          fileType: mat.fileType || "Document",
                          fileUrl: mat.fileUrl || "",
                          kind: isVideoResource(mat) ? "video" : "document",
                        })
                      }
                    >
                      <Eye size={14} /> Preview
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {(c.assignments || []).length > 0 && (
            <div style={{ marginTop: 18 }}>
              <h4 className="cm-subheading">
                <ClipboardList size={15} /> Assignments ({c.assignments.length})
              </h4>
              <ul className="cm-media-list">
                {c.assignments.map((a) => (
                  <li key={a.id}>
                    <div>
                      <b>{a.title}</b>
                      <small>
                        {modTitle(a.moduleId)} · {a.points ?? 20} pts
                        {a.dueDate ? ` · Due ${niceDate(a.dueDate)}` : ""}
                      </small>
                      {a.description && <p className="cm-lesson-desc">{a.description}</p>}
                    </div>
                    {a.attachmentUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewItem({
                            id: `assign-${a.id}`,
                            name: `${a.title} (Brief)`,
                            subtitle: `${modTitle(a.moduleId)} · Assignment Attachment`,
                            fileType: "Document",
                            fileUrl: a.attachmentUrl,
                            kind: "document",
                          })
                        }
                      >
                        <Eye size={14} /> Preview File
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(c.quizzes || []).length > 0 && (
            <div style={{ marginTop: 18 }}>
              <h4 className="cm-subheading">
                <HelpCircle size={15} /> Tests &amp; Test Questions ({c.quizzes.length})
              </h4>
              <div className="cm-quiz-review-list">
                {c.quizzes.map((q, qIdx) => (
                  <details className="cm-module" key={q.id} open={qIdx === 0}>
                    <summary>
                      {q.title}{" "}
                      <small>
                        ({modTitle(q.moduleId)} · {q.questions?.length ?? q.questionCount ?? 0} questions ·{" "}
                        {q.totalMarks ?? 0} marks)
                      </small>
                    </summary>
                    {q.questions?.length ? (
                      <ol className="cm-question-review-list">
                        {q.questions.map((qq, idx) => (
                          <li key={qq.id || idx}>
                            <div className="cm-qrev-head">
                              <b>{qq.question}</b>
                              <span className="cm-pill">
                                {qq.type} · {qq.marks ?? 1} mark{(qq.marks ?? 1) === 1 ? "" : "s"}
                              </span>
                            </div>
                            {qq.options?.length > 0 && (
                              <div className="cm-qrev-opts">
                                {qq.options.map((opt, optIdx) => (
                                  <span
                                    key={`${opt}-${optIdx}`}
                                    className={`cm-qrev-opt ${
                                      qq.correctAnswer && opt === qq.correctAnswer ? "correct" : ""
                                    }`}
                                  >
                                    {opt}
                                  </span>
                                ))}
                              </div>
                            )}
                            {qq.correctAnswer && (
                              <small className="cm-sub" style={{ display: "block", marginTop: 4 }}>
                                Correct Answer: <b>{qq.correctAnswer}</b>
                              </small>
                            )}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="cm-sub">No individual test questions stored for this quiz.</p>
                    )}
                  </details>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="cm-section-block">
          <label htmlFor="cm-review-note">
            Review Feedback (optional for approval, required to Reject or Request Changes)
            <textarea
              id="cm-review-note"
              rows="3"
              value={feedback}
              onChange={(e) => {
                setFeedback(e.target.value);
                setErr("");
              }}
              placeholder="Write instructions or rejection reason if changes are needed..."
            />
          </label>
          {err && <p className="cm-err" role="alert">{err}</p>}
        </div>
      </div>

      <div className="cm-mfoot">
        <button type="button" onClick={onClose}>Close</button>
        <button type="button" disabled={busy} onClick={() => handleDecision(onRequestChanges, "Request Changes")}>
          Request Changes
        </button>
        <button type="button" className="cm-red" disabled={busy} onClick={() => handleDecision(onReject, "Reject")}>
          Reject
        </button>
        <button type="button" className="cm-green" disabled={busy} onClick={handleApprove}>
          <CheckCircle2 size={15} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
          {busy ? "Approving..." : "Approve Course"}
        </button>
      </div>
    </Modal>
  );
}

function Confirm({ title, message, label, danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose} small>
      <div className="cm-body"><p>{message}</p></div>
      <div className="cm-mfoot">
        <button type="button" onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={danger ? "cm-red" : "cm-green"}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try { await onConfirm(); } finally { setBusy(false); }
          }}
        >
          {busy ? "Please wait..." : label}
        </button>
      </div>
    </Modal>
  );
}

let key = 0;
const nextKey = () => ++key;
const newLesson = () => ({ key: nextKey(), title: "", durationMinutes: "", content: "", videoUrl: "", uploadedName: "" });
const newModule = () => ({ key: nextKey(), title: "", lessons: [newLesson()] });
const newMaterial = () => ({ key: nextKey(), name: "", fileType: "PDF", fileUrl: "", moduleIndex: "", uploadedName: "" });
const newAssignment = () => ({
  key: nextKey(),
  title: "",
  description: "",
  points: "20",
  dueDate: "",
  moduleIndex: "",
  attachmentUrl: "",
  uploadedName: "",
});
const newQuestion = () => ({
  key: nextKey(),
  question: "",
  type: "MCQ",
  options: ["", "", "", ""],
  correctAnswer: "",
  marks: "1",
});
const newQuiz = () => ({
  key: nextKey(),
  title: "",
  moduleIndex: "",
  totalMarks: "100",
  questions: [newQuestion()],
});

function detectMaterialType(fileName, mimeType) {
  const lower = String(fileName || "").toLowerCase();
  const mime = String(mimeType || "").toLowerCase();
  if (mime.includes("video") || VIDEO_EXT_RE.test(lower)) return "VIDEO";
  if (mime.includes("pdf") || lower.endsWith(".pdf")) return "PDF";
  if (lower.endsWith(".ppt") || lower.endsWith(".pptx")) return "SLIDES";
  return "DOC";
}

function useEligibleInstructors(institutionId, getEligibleInstructors) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getEligibleInstructors(institutionId || "")
      .then((list) => {
        if (!cancelled) setItems(Array.isArray(list) ? list : []);
      })
      .catch((ex) => {
        if (!cancelled) {
          setItems([]);
          setError(
            ex.response?.data?.message || ex.message || "Failed to load eligible instructors."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [institutionId, getEligibleInstructors]);

  return { items, loading, error };
}

function InstitutionSelect({ id, value, institutions, onChange }) {
  return (
    <label htmlFor={id}>
      Institution
      <select id={id} value={value} onChange={onChange}>
        <option value="">Public (no institution)</option>
        {institutions.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function AssignInstructorSelect({
  id,
  value,
  institutionId,
  institutions,
  eligibleInstructors,
  loading,
  fetchError,
  validationError,
  onChange,
}) {
  const selectedInstitutionName =
    institutions.find((i) => i.id === institutionId)?.name || "";

  const placeholder = loading
    ? institutionId
      ? "Loading institution teachers..."
      : "Loading approved public instructors..."
    : eligibleInstructors.length === 0
    ? institutionId
      ? `No active teachers found in ${selectedInstitutionName || "this institution"}`
      : "No approved public instructors available"
    : institutionId
    ? "Select institution teacher"
    : "Select approved public instructor";

  return (
    <label className="wide" htmlFor={id}>
      Assign Instructor *
      <select id={id} value={value} onChange={onChange} disabled={loading}>
        <option value="">{placeholder}</option>
        {eligibleInstructors.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name} ({i.email})
          </option>
        ))}
      </select>
      <small className="cm-sub" style={{ display: "block", marginTop: 4 }}>
        {institutionId
          ? `Showing only teachers belonging to ${selectedInstitutionName || "the selected institution"}.`
          : "Showing only approved public instructors (no institution teachers)."}
      </small>
      {fetchError && <span className="cm-err" role="alert">{fetchError}</span>}
      {validationError}
    </label>
  );
}

function AddCourse({
  getEligibleInstructors,
  categories,
  institutions,
  onUploadFile,
  onClose,
  onSave,
}) {
  const [d, setD] = useState({
    title: "",
    description: "",
    category: "",
    type: "Paid",
    price: "",
    hours: "",
    language: "English",
    thumbnailUrl: "",
    thumbnailName: "",
    institutionId: "",
    instructorId: "",
    modules: [newModule()],
    materials: [],
    assignments: [],
    quizzes: [],
  });
  const [err, setErr] = useState({});
  const [uploadingKeys, setUploadingKeys] = useState({});
  const [saving, setSaving] = useState(false);

  const {
    items: eligibleInstructors,
    loading: loadingInstructors,
    error: instructorsError,
  } = useEligibleInstructors(d.institutionId, getEligibleInstructors);

  useEffect(() => {
    if (!d.instructorId || loadingInstructors) return;
    if (!eligibleInstructors.some((i) => i.id === d.instructorId)) {
      setD((prev) => ({ ...prev, instructorId: "" }));
    }
  }, [d.instructorId, eligibleInstructors, loadingInstructors]);

  const isUploading = Object.keys(uploadingKeys).length > 0;
  const set = (k) => (e) => setD((prev) => ({ ...prev, [k]: e.target.value }));
  const handleInstitutionChange = (e) => {
    const nextInstId = e.target.value;
    setD((prev) => ({ ...prev, institutionId: nextInstId, instructorId: "" }));
    setErr((prev) => ({ ...prev, instructorId: "" }));
  };

  const runUpload = async (tag, file, kind, onDone) => {
    if (!file) return;
    setUploadingKeys((prev) => ({ ...prev, [tag]: true }));
    setErr((prev) => ({ ...prev, upload: "" }));
    try {
      const uploaded = await onUploadFile(file, kind);
      onDone(uploaded);
    } catch (ex) {
      setErr((prev) => ({
        ...prev,
        upload: ex.response?.data?.message || ex.message || `Failed to upload ${file.name}.`,
      }));
    } finally {
      setUploadingKeys((prev) => {
        const next = { ...prev };
        delete next[tag];
        return next;
      });
    }
  };

  // Module & Lesson helpers
  const setModuleTitle = (mIdx, title) =>
    setD((prev) => ({
      ...prev,
      modules: prev.modules.map((m, i) => (i === mIdx ? { ...m, title } : m)),
    }));

  const addLesson = (mIdx) =>
    setD((prev) => ({
      ...prev,
      modules: prev.modules.map((m, i) =>
        i === mIdx ? { ...m, lessons: [...m.lessons, newLesson()] } : m
      ),
    }));

  const removeLesson = (mIdx, lIdx) =>
    setD((prev) => ({
      ...prev,
      modules: prev.modules.map((m, i) =>
        i === mIdx ? { ...m, lessons: m.lessons.filter((_, j) => j !== lIdx) } : m
      ),
    }));

  const updateLesson = (mIdx, lIdx, patch) =>
    setD((prev) => ({
      ...prev,
      modules: prev.modules.map((m, i) =>
        i === mIdx
          ? { ...m, lessons: m.lessons.map((l, j) => (j === lIdx ? { ...l, ...patch } : l)) }
          : m
      ),
    }));

  // Material helpers
  const updateMaterial = (idx, patch) =>
    setD((prev) => ({
      ...prev,
      materials: prev.materials.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));

  const handleBulkMaterials = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    for (const file of files) {
      const tag = `mat-bulk-${file.name}-${Date.now()}`;
      await runUpload(tag, file, "auto", (uploaded) => {
        setD((prev) => ({
          ...prev,
          materials: [
            ...prev.materials,
            {
              key: nextKey(),
              name: uploaded.fileName || file.name,
              fileType: detectMaterialType(uploaded.fileName || file.name, uploaded.mimeType),
              fileUrl: uploaded.fileUrl,
              moduleIndex: "",
              uploadedName: uploaded.fileName || file.name,
            },
          ],
        }));
      });
    }
  };

  // Assignment helpers
  const updateAssignment = (idx, patch) =>
    setD((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a, i) => (i === idx ? { ...a, ...patch } : a)),
    }));

  // Quiz & Question helpers
  const updateQuiz = (qIdx, patch) =>
    setD((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q, i) => (i === qIdx ? { ...q, ...patch } : q)),
    }));

  const addQuestion = (qIdx) =>
    setD((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q, i) =>
        i === qIdx ? { ...q, questions: [...q.questions, newQuestion()] } : q
      ),
    }));

  const removeQuestion = (qIdx, qqIdx) =>
    setD((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q, i) =>
        i === qIdx ? { ...q, questions: q.questions.filter((_, j) => j !== qqIdx) } : q
      ),
    }));

  const updateQuestion = (qIdx, qqIdx, patch) =>
    setD((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q, i) =>
        i === qIdx
          ? {
              ...q,
              questions: q.questions.map((qq, j) => (j === qqIdx ? { ...qq, ...patch } : qq)),
            }
          : q
      ),
    }));

  const updateOption = (qIdx, qqIdx, optIdx, val) =>
    setD((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q, i) => {
        if (i !== qIdx) return q;
        return {
          ...q,
          questions: q.questions.map((qq, j) => {
            if (j !== qqIdx) return qq;
            const nextOpts = qq.options.map((o, oi) => (oi === optIdx ? val : o));
            return { ...qq, options: nextOpts };
          }),
        };
      }),
    }));

  const submit = async (e) => {
    e.preventDefault();
    if (isUploading) {
      setErr({ form: "Please wait for all file uploads to finish before creating the course." });
      return;
    }

    const f = {};
    if (d.title.trim().length < 3) f.title = "Enter a course title (min 3 characters)";
    if (d.description.trim().length < 20) f.description = "Write at least 20 characters";
    if (!d.category.trim()) f.category = "Enter or pick a category";
    if (d.type === "Paid" && !(Number(d.price) > 0)) f.price = "Enter a price greater than 0";
    if (!(Number(d.hours) > 0) || Number(d.hours) > 1000) f.hours = "Enter the duration in hours";
    if (!d.instructorId) f.instructorId = "Assign an instructor";

    const modules = d.modules.map((m) => ({
      title: m.title.trim(),
      lessons: m.lessons
        .map((l) => ({
          title: l.title.trim(),
          durationMinutes: Number(l.durationMinutes) || 0,
          content: l.content.trim() || null,
          videoUrl: l.videoUrl.trim() || null,
        }))
        .filter((l) => l.title),
    }));
    if (modules.some((m) => !m.title || !m.lessons.length)) {
      f.modules = "Every module needs a title and at least one lesson title.";
    }

    const materials = d.materials
      .filter((m) => m.name.trim() || m.fileUrl.trim())
      .map((m) => ({
        name: m.name.trim() || m.uploadedName || "Course Material",
        fileType: m.fileType || "DOCUMENT",
        fileUrl: m.fileUrl.trim() || null,
        moduleIndex: m.moduleIndex === "" ? null : Number(m.moduleIndex),
      }));

    const assignments = d.assignments
      .filter((a) => a.title.trim() || a.description.trim() || a.attachmentUrl.trim())
      .map((a) => ({
        title: a.title.trim(),
        description: a.description.trim() || null,
        points: Number(a.points) > 0 ? Number(a.points) : 20,
        dueDate: a.dueDate || null,
        moduleIndex: a.moduleIndex === "" ? null : Number(a.moduleIndex),
        attachmentUrl: a.attachmentUrl.trim() || null,
      }));
    if (assignments.some((a) => !a.title)) {
      f.assignments = "Every added assignment must have a title.";
    }

    const quizzes = d.quizzes
      .filter((q) => q.title.trim() || q.questions.some((qq) => qq.question.trim()))
      .map((q) => ({
        title: q.title.trim(),
        moduleIndex: q.moduleIndex === "" ? null : Number(q.moduleIndex),
        totalMarks: Number(q.totalMarks) > 0 ? Number(q.totalMarks) : 100,
        questions: q.questions
          .filter((qq) => qq.question.trim())
          .map((qq) => ({
            question: qq.question.trim(),
            type: qq.type || "MCQ",
            options:
              qq.type === "TRUE_FALSE"
                ? ["True", "False"]
                : (qq.options || []).map((o) => o.trim()).filter(Boolean),
            correctAnswer: qq.correctAnswer?.trim() || null,
            marks: Number(qq.marks) > 0 ? Number(qq.marks) : 1,
          })),
      }));
    if (quizzes.some((q) => !q.title)) {
      f.quizzes = "Every added test / quiz must have a title.";
    }

    setErr(f);
    const first = Object.keys(f)[0];
    if (first) return document.getElementById("cm-" + first)?.focus();

    setSaving(true);
    try {
      await onSave({
        ...d,
        title: d.title.trim(),
        description: d.description.trim(),
        category: d.category.trim(),
        language: d.language.trim() || "English",
        thumbnailUrl: d.thumbnailUrl.trim() || null,
        price: Number(d.price) || 0,
        hours: Number(d.hours),
        institutionId: d.institutionId || null,
        modules,
        materials,
        assignments,
        quizzes,
      });
    } catch (ex) {
      setErr({ form: ex.response?.data?.message || ex.message || "Failed to create course." });
      setSaving(false);
    }
  };

  const error = (k) => err[k] && <span className="cm-err" role="alert">{err[k]}</span>;

  return (
    <Modal title="Add Course & Content" wide onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="cm-body">
          {err.form && <p className="cm-err" role="alert" style={{ marginBottom: 12 }}>{err.form}</p>}
          {err.upload && <p className="cm-err" role="alert" style={{ marginBottom: 12 }}>{err.upload}</p>}

          <div className="cm-form">
            <label className="wide" htmlFor="cm-title">Course Title *<input id="cm-title" autoFocus value={d.title} onChange={set("title")} />{error("title")}</label>
            <label className="wide" htmlFor="cm-description">Description *<textarea id="cm-description" rows="3" value={d.description} onChange={set("description")} />{error("description")}</label>
            <label htmlFor="cm-category">Category *<input id="cm-category" list="cm-cats" value={d.category} onChange={set("category")} /><datalist id="cm-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>{error("category")}</label>
            <InstitutionSelect
              id="cm-institutionId"
              value={d.institutionId}
              institutions={institutions}
              onChange={handleInstitutionChange}
            />
            <label htmlFor="cm-type">Course Type *
              <select id="cm-type" value={d.type} onChange={(e) => setD((prev) => ({ ...prev, type: e.target.value, price: e.target.value === "Free" ? "" : prev.price }))}><option>Paid</option><option>Free</option></select>
            </label>
            <label htmlFor="cm-price">Price (₹){d.type === "Paid" && " *"}<input id="cm-price" type="number" min="1" disabled={d.type === "Free"} value={d.price} onChange={set("price")} />{error("price")}</label>
            <label htmlFor="cm-hours">Duration (hours) *<input id="cm-hours" type="number" min="0.5" step="0.5" value={d.hours} onChange={set("hours")} />{error("hours")}</label>
            <label htmlFor="cm-language">Language<input id="cm-language" value={d.language} onChange={set("language")} placeholder="English" /></label>
            <AssignInstructorSelect
              id="cm-instructorId"
              value={d.instructorId}
              institutionId={d.institutionId}
              institutions={institutions}
              eligibleInstructors={eligibleInstructors}
              loading={loadingInstructors}
              fetchError={instructorsError}
              validationError={error("instructorId")}
              onChange={set("instructorId")}
            />
          </div>

          {/* Course Thumbnail Image */}
          <div className="cm-section-block">
            <h3 style={{ marginTop: 0 }}><ImagePlus size={16} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />Course Cover Image</h3>
            <p className="cm-sub" style={{ marginBottom: 10 }}>Upload a course thumbnail (PNG, JPG, WEBP, max 5 MB) shown on the Home Page and Course Management.</p>
            <div className="cm-upload-box">
              {d.thumbnailUrl ? (
                <div className="cm-thumb-preview">
                  <img src={d.thumbnailUrl} alt="Course thumbnail preview" />
                  <div>
                    <b>{d.thumbnailName || "Course image attached"}</b>
                    <small>{d.thumbnailUrl}</small>
                  </div>
                  <button
                    type="button"
                    className="cm-danger"
                    onClick={() => setD((prev) => ({ ...prev, thumbnailUrl: "", thumbnailName: "" }))}
                  >
                    Remove
                  </button>
                </div>
              ) : null}
              <div className="cm-upload-controls">
                <label className="cm-file-btn">
                  <Upload size={14} />
                  {uploadingKeys.thumbnail ? "Uploading image..." : d.thumbnailUrl ? "Replace Image" : "Upload Course Image"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      runUpload("thumbnail", file, "image", (uploaded) =>
                        setD((prev) => ({
                          ...prev,
                          thumbnailUrl: uploaded.fileUrl,
                          thumbnailName: uploaded.fileName,
                        }))
                      );
                    }}
                  />
                </label>
                <input
                  type="url"
                  aria-label="Course image URL"
                  placeholder="Or paste course image URL (https://...)"
                  value={d.thumbnailUrl}
                  onChange={set("thumbnailUrl")}
                />
              </div>
            </div>
          </div>

          {/* Modules, Lessons & Lesson Videos */}
          <div className="cm-section-block">
            <h3 style={{ marginTop: 0 }}><Film size={16} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />Modules, Lessons &amp; Lesson Videos</h3>
            <p className="cm-sub" style={{ marginBottom: 12 }}>Build course modules, add lessons, and upload lesson videos (MP4/WEBM/MOV) or paste video links.</p>

            {d.modules.map((m, mIdx) => (
              <div className="cm-card-block" key={m.key}>
                <div className="cm-card-block-head">
                  <label style={{ flex: 1 }}>
                    Module {mIdx + 1} Title *
                    <input
                      value={m.title}
                      placeholder="e.g. Getting Started & Setup"
                      onChange={(e) => setModuleTitle(mIdx, e.target.value)}
                    />
                  </label>
                  {d.modules.length > 1 && (
                    <button
                      type="button"
                      className="cm-danger"
                      onClick={() => setD((prev) => ({ ...prev, modules: prev.modules.filter((_, j) => j !== mIdx) }))}
                    >
                      <Trash2 size={14} /> Remove Module
                    </button>
                  )}
                </div>

                <div className="cm-lessons-wrap">
                  {m.lessons.map((l, lIdx) => {
                    const uploadTag = `lesson-vid-${m.key}-${l.key}`;
                    return (
                      <div className="cm-lesson-editor" key={l.key}>
                        <div className="cm-lesson-editor-grid">
                          <label>
                            Lesson {lIdx + 1} Title *
                            <input
                              value={l.title}
                              placeholder="e.g. Introduction Overview"
                              onChange={(e) => updateLesson(mIdx, lIdx, { title: e.target.value })}
                            />
                          </label>
                          <label>
                            Duration (mins)
                            <input
                              type="number"
                              min="0"
                              value={l.durationMinutes}
                              placeholder="15"
                              onChange={(e) => updateLesson(mIdx, lIdx, { durationMinutes: e.target.value })}
                            />
                          </label>
                          <label className="wide">
                            Lesson Notes / Summary
                            <input
                              value={l.content}
                              placeholder="Optional short notes covered in this lesson"
                              onChange={(e) => updateLesson(mIdx, lIdx, { content: e.target.value })}
                            />
                          </label>
                          <div className="wide cm-video-row">
                            <label className="cm-file-btn">
                              <Upload size={14} />
                              {uploadingKeys[uploadTag]
                                ? "Uploading video..."
                                : l.uploadedName
                                ? `Video: ${l.uploadedName}`
                                : "Upload Video"}
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/ogg"
                                hidden
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  runUpload(uploadTag, file, "video", (uploaded) =>
                                    updateLesson(mIdx, lIdx, {
                                      videoUrl: uploaded.fileUrl,
                                      uploadedName: uploaded.fileName,
                                    })
                                  );
                                }}
                              />
                            </label>
                            <input
                              type="url"
                              aria-label="Lesson video URL"
                              placeholder="Or paste MP4 / YouTube / Vimeo URL"
                              value={l.videoUrl}
                              onChange={(e) => updateLesson(mIdx, lIdx, { videoUrl: e.target.value })}
                            />
                            {m.lessons.length > 1 && (
                              <button
                                type="button"
                                className="cm-danger"
                                onClick={() => removeLesson(mIdx, lIdx)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <button type="button" onClick={() => addLesson(mIdx)}>
                    <Plus size={14} style={{ verticalAlign: "text-bottom", marginRight: 4 }} /> Add Lesson
                  </button>
                </div>
              </div>
            ))}
            <p id="cm-modules" tabIndex={-1}>{error("modules")}</p>
            <button type="button" onClick={() => setD((prev) => ({ ...prev, modules: [...prev.modules, newModule()] }))}>
              <Plus size={14} style={{ verticalAlign: "text-bottom", marginRight: 4 }} /> Add Module
            </button>
          </div>

          {/* PDFs, Docs & Extra Videos */}
          <div className="cm-section-block">
            <div className="cm-sec-head-row">
              <div>
                <h3 style={{ margin: 0 }}><FileText size={16} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />PDFs, Docs &amp; Videos ({d.materials.length})</h3>
                <p className="cm-sub">Upload PDF notes, Word/PPT docs, spreadsheets, or standalone course videos.</p>
              </div>
              <div className="cm-top-actions">
                <label className="cm-file-btn">
                  <Upload size={14} />
                  Upload PDF / Doc / Video
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.csv,.xls,.xlsx,.mp4,.webm,.mov,.m4v,.ogg"
                    hidden
                    onChange={handleBulkMaterials}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setD((prev) => ({ ...prev, materials: [...prev.materials, newMaterial()] }))}
                >
                  + Add Link / Row
                </button>
              </div>
            </div>

            {d.materials.map((mat, idx) => {
              const matTag = `mat-row-${mat.key}`;
              return (
                <div className="cm-card-block" key={mat.key}>
                  <div className="cm-form">
                    <label>
                      Material Title *
                      <input
                        value={mat.name}
                        placeholder="e.g. Week 1 Notes PDF"
                        onChange={(e) => updateMaterial(idx, { name: e.target.value })}
                      />
                    </label>
                    <label>
                      Type
                      <select
                        value={mat.fileType}
                        onChange={(e) => updateMaterial(idx, { fileType: e.target.value })}
                      >
                        <option value="PDF">PDF</option>
                        <option value="DOC">Word / Document</option>
                        <option value="SLIDES">Presentation / Slides</option>
                        <option value="VIDEO">Video</option>
                      </select>
                    </label>
                    <label>
                      Link to Module
                      <select
                        value={mat.moduleIndex}
                        onChange={(e) => updateMaterial(idx, { moduleIndex: e.target.value })}
                      >
                        <option value="">General (Whole Course)</option>
                        {d.modules.map((m, mIdx) => (
                          <option key={m.key} value={mIdx}>
                            Module {mIdx + 1}: {m.title || `Module ${mIdx + 1}`}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="cm-video-row" style={{ alignSelf: "end" }}>
                      <label className="cm-file-btn">
                        <Upload size={14} />
                        {uploadingKeys[matTag] ? "Uploading..." : mat.uploadedName ? "Replace File" : "Choose File"}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.csv,.xls,.xlsx,.mp4,.webm,.mov,.m4v,.ogg"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            runUpload(matTag, file, "auto", (uploaded) =>
                              updateMaterial(idx, {
                                name: mat.name || uploaded.fileName,
                                fileType: detectMaterialType(uploaded.fileName, uploaded.mimeType),
                                fileUrl: uploaded.fileUrl,
                                uploadedName: uploaded.fileName,
                              })
                            );
                          }}
                        />
                      </label>
                      <input
                        type="url"
                        aria-label="Material file URL"
                        placeholder="File URL"
                        value={mat.fileUrl}
                        onChange={(e) => updateMaterial(idx, { fileUrl: e.target.value })}
                      />
                      <button
                        type="button"
                        className="cm-danger"
                        onClick={() => setD((prev) => ({ ...prev, materials: prev.materials.filter((_, j) => j !== idx) }))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Assignments */}
          <div className="cm-section-block">
            <div className="cm-sec-head-row">
              <div>
                <h3 style={{ margin: 0 }}><ClipboardList size={16} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />Assignments ({d.assignments.length})</h3>
                <p className="cm-sub">Add graded assignments with instructions, points, due dates, and optional PDF/Doc briefs.</p>
              </div>
              <button
                type="button"
                onClick={() => setD((prev) => ({ ...prev, assignments: [...prev.assignments, newAssignment()] }))}
              >
                + Add Assignment
              </button>
            </div>
            <p id="cm-assignments" tabIndex={-1}>{error("assignments")}</p>

            {d.assignments.map((a, idx) => {
              const assignTag = `assign-doc-${a.key}`;
              return (
                <div className="cm-card-block" key={a.key}>
                  <div className="cm-form">
                    <label>
                      Assignment Title *
                      <input
                        value={a.title}
                        placeholder="e.g. Build a REST API Project"
                        onChange={(e) => updateAssignment(idx, { title: e.target.value })}
                      />
                    </label>
                    <label>
                      Module
                      <select
                        value={a.moduleIndex}
                        onChange={(e) => updateAssignment(idx, { moduleIndex: e.target.value })}
                      >
                        <option value="">General (Whole Course)</option>
                        {d.modules.map((m, mIdx) => (
                          <option key={m.key} value={mIdx}>
                            Module {mIdx + 1}: {m.title || `Module ${mIdx + 1}`}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Points
                      <input
                        type="number"
                        min="1"
                        value={a.points}
                        onChange={(e) => updateAssignment(idx, { points: e.target.value })}
                      />
                    </label>
                    <label>
                      Due Date
                      <input
                        type="date"
                        value={a.dueDate}
                        onChange={(e) => updateAssignment(idx, { dueDate: e.target.value })}
                      />
                    </label>
                    <label className="wide">
                      Instructions / Description
                      <textarea
                        rows="2"
                        value={a.description}
                        placeholder="Explain deliverables and evaluation criteria..."
                        onChange={(e) => updateAssignment(idx, { description: e.target.value })}
                      />
                    </label>
                    <div className="wide cm-video-row">
                      <label className="cm-file-btn">
                        <Upload size={14} />
                        {uploadingKeys[assignTag]
                          ? "Uploading..."
                          : a.uploadedName
                          ? `Brief: ${a.uploadedName}`
                          : "Attach Assignment PDF/Doc"}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            runUpload(assignTag, file, "document", (uploaded) =>
                              updateAssignment(idx, {
                                attachmentUrl: uploaded.fileUrl,
                                uploadedName: uploaded.fileName,
                              })
                            );
                          }}
                        />
                      </label>
                      <input
                        type="url"
                        aria-label="Assignment attachment URL"
                        placeholder="Or paste brief URL"
                        value={a.attachmentUrl}
                        onChange={(e) => updateAssignment(idx, { attachmentUrl: e.target.value })}
                      />
                      <button
                        type="button"
                        className="cm-danger"
                        onClick={() => setD((prev) => ({ ...prev, assignments: prev.assignments.filter((_, j) => j !== idx) }))}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tests / Quizzes & Test Questions */}
          <div className="cm-section-block">
            <div className="cm-sec-head-row">
              <div>
                <h3 style={{ margin: 0 }}><HelpCircle size={16} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />Tests / Quizzes &amp; Test Questions ({d.quizzes.length})</h3>
                <p className="cm-sub">Create tests with MCQ, True/False, or Descriptive questions and answer keys.</p>
              </div>
              <button
                type="button"
                onClick={() => setD((prev) => ({ ...prev, quizzes: [...prev.quizzes, newQuiz()] }))}
              >
                + Add Test / Quiz
              </button>
            </div>
            <p id="cm-quizzes" tabIndex={-1}>{error("quizzes")}</p>

            {d.quizzes.map((q, qIdx) => (
              <div className="cm-card-block" key={q.key}>
                <div className="cm-form" style={{ marginBottom: 12 }}>
                  <label>
                    Test / Quiz Title *
                    <input
                      value={q.title}
                      placeholder="e.g. Module 1 Assessment Test"
                      onChange={(e) => updateQuiz(qIdx, { title: e.target.value })}
                    />
                  </label>
                  <label>
                    Module
                    <select
                      value={q.moduleIndex}
                      onChange={(e) => updateQuiz(qIdx, { moduleIndex: e.target.value })}
                    >
                      <option value="">General (Whole Course)</option>
                      {d.modules.map((m, mIdx) => (
                        <option key={m.key} value={mIdx}>
                          Module {mIdx + 1}: {m.title || `Module ${mIdx + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="cm-lessons-wrap">
                  {q.questions.map((qq, qqIdx) => (
                    <div className="cm-question-card" key={qq.key}>
                      <div className="cm-card-block-head" style={{ marginBottom: 8 }}>
                        <b>Question {qqIdx + 1}</b>
                        <div className="cm-top-actions">
                          <select
                            aria-label="Question type"
                            value={qq.type}
                            onChange={(e) =>
                              updateQuestion(qIdx, qqIdx, {
                                type: e.target.value,
                                correctAnswer: e.target.value === "TRUE_FALSE" ? "True" : "",
                              })
                            }
                            style={{ marginTop: 0, width: "auto" }}
                          >
                            <option value="MCQ">MCQ</option>
                            <option value="TRUE_FALSE">True / False</option>
                            <option value="DESCRIPTIVE">Descriptive</option>
                          </select>
                          <input
                            type="number"
                            min="1"
                            aria-label="Marks"
                            value={qq.marks}
                            onChange={(e) => updateQuestion(qIdx, qqIdx, { marks: e.target.value })}
                            style={{ marginTop: 0, width: 78 }}
                            placeholder="Marks"
                          />
                          {q.questions.length > 1 && (
                            <button
                              type="button"
                              className="cm-danger"
                              onClick={() => removeQuestion(qIdx, qqIdx)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        value={qq.question}
                        placeholder="Enter test question..."
                        onChange={(e) => updateQuestion(qIdx, qqIdx, { question: e.target.value })}
                      />

                      {qq.type === "MCQ" && (
                        <>
                          <div className="cm-options-grid">
                            {qq.options.map((opt, optIdx) => (
                              <input
                                key={optIdx}
                                value={opt}
                                placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                                onChange={(e) => updateOption(qIdx, qqIdx, optIdx, e.target.value)}
                              />
                            ))}
                          </div>
                          <label style={{ marginTop: 8 }}>
                            Correct Answer
                            <select
                              value={qq.correctAnswer}
                              onChange={(e) => updateQuestion(qIdx, qqIdx, { correctAnswer: e.target.value })}
                            >
                              <option value="">Select correct option</option>
                              {qq.options
                                .map((o) => o.trim())
                                .filter(Boolean)
                                .map((o, oi) => (
                                  <option key={`${o}-${oi}`} value={o}>
                                    {o}
                                  </option>
                                ))}
                            </select>
                          </label>
                        </>
                      )}

                      {qq.type === "TRUE_FALSE" && (
                        <label style={{ marginTop: 8 }}>
                          Correct Answer
                          <select
                            value={qq.correctAnswer || "True"}
                            onChange={(e) => updateQuestion(qIdx, qqIdx, { correctAnswer: e.target.value })}
                          >
                            <option value="True">True</option>
                            <option value="False">False</option>
                          </select>
                        </label>
                      )}

                      {qq.type === "DESCRIPTIVE" && (
                        <label style={{ marginTop: 8 }}>
                          Reference / Expected Answer (optional)
                          <input
                            value={qq.correctAnswer}
                            placeholder="Key points expected in answer..."
                            onChange={(e) => updateQuestion(qIdx, qqIdx, { correctAnswer: e.target.value })}
                          />
                        </label>
                      )}
                    </div>
                  ))}
                  <div className="cm-top-actions" style={{ justifyContent: "space-between" }}>
                    <button type="button" onClick={() => addQuestion(qIdx)}>
                      + Add Test Question
                    </button>
                    <button
                      type="button"
                      className="cm-danger"
                      onClick={() => setD((prev) => ({ ...prev, quizzes: prev.quizzes.filter((_, j) => j !== qIdx) }))}
                    >
                      Remove Test
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="cm-mfoot">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="cm-primary" disabled={saving || isUploading}>
            {isUploading ? "Uploading files..." : saving ? "Creating..." : "Create & Publish Course"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EditCourse({
  course,
  getEligibleInstructors,
  categories,
  institutions,
  onUploadFile,
  onClose,
  onSave,
}) {
  const [d, setD] = useState({
    title: course.title || "",
    description: course.description || "",
    category: course.category || "",
    type: course.type === "Free" ? "Free" : "Paid",
    price: course.type === "Free" ? "" : String(course.price || ""),
    hours: String(course.hours || ""),
    language: course.language || "English",
    thumbnailUrl: course.thumbnailUrl || "",
    institutionId: course.institutionId || "",
    instructorId: course.instructorId || "",
  });
  const [err, setErr] = useState({});
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    items: eligibleInstructors,
    loading: loadingInstructors,
    error: instructorsError,
  } = useEligibleInstructors(d.institutionId, getEligibleInstructors);

  useEffect(() => {
    if (!d.instructorId || loadingInstructors) return;
    if (!eligibleInstructors.some((i) => i.id === d.instructorId)) {
      setD((prev) => ({ ...prev, instructorId: "" }));
    }
  }, [d.instructorId, eligibleInstructors, loadingInstructors]);

  const set = (k) => (e) => setD((prev) => ({ ...prev, [k]: e.target.value }));
  const handleInstitutionChange = (e) => {
    const nextInstId = e.target.value;
    setD((prev) => ({ ...prev, institutionId: nextInstId, instructorId: "" }));
    setErr((prev) => ({ ...prev, instructorId: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (uploading) return;
    const f = {};
    if (d.title.trim().length < 3) f.title = "Enter a course title (min 3 characters)";
    if (d.description.trim().length < 15) f.description = "Write at least 15 characters";
    if (!d.category.trim()) f.category = "Enter or pick a category";
    if (d.type === "Paid" && !(Number(d.price) > 0)) f.price = "Enter a price greater than 0";
    if (!(Number(d.hours) > 0) || Number(d.hours) > 1000) f.hours = "Enter the duration in hours";
    if (!d.instructorId) f.instructorId = "Assign an instructor";

    setErr(f);
    if (Object.keys(f).length) return;

    setSaving(true);
    try {
      await onSave(course.id, {
        ...d,
        title: d.title.trim(),
        description: d.description.trim(),
        category: d.category.trim(),
        language: d.language.trim() || "English",
        thumbnailUrl: d.thumbnailUrl.trim() || null,
        price: d.type === "Free" ? 0 : Number(d.price),
        hours: Number(d.hours),
        institutionId: d.institutionId || null,
      });
    } catch (ex) {
      setErr({ form: ex.response?.data?.message || ex.message || "Failed to update course." });
      setSaving(false);
    }
  };

  const error = (k) => err[k] && <span className="cm-err" role="alert">{err[k]}</span>;

  return (
    <Modal title={`Edit Course — ${course.title}`} wide onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="cm-body">
          {err.form && <p className="cm-err" role="alert" style={{ marginBottom: 12 }}>{err.form}</p>}
          <div className="cm-form">
            <label className="wide" htmlFor="cm-edit-title">Course Title *<input id="cm-edit-title" value={d.title} onChange={set("title")} />{error("title")}</label>
            <label className="wide" htmlFor="cm-edit-description">Description *<textarea id="cm-edit-description" rows="3" value={d.description} onChange={set("description")} />{error("description")}</label>
            <label htmlFor="cm-edit-category">Category *<input id="cm-edit-category" list="cm-edit-cats" value={d.category} onChange={set("category")} /><datalist id="cm-edit-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>{error("category")}</label>
            <InstitutionSelect
              id="cm-edit-institutionId"
              value={d.institutionId}
              institutions={institutions}
              onChange={handleInstitutionChange}
            />
            <label htmlFor="cm-edit-type">Course Type *
              <select id="cm-edit-type" value={d.type} onChange={(e) => setD((prev) => ({ ...prev, type: e.target.value, price: e.target.value === "Free" ? "" : prev.price }))}><option>Paid</option><option>Free</option></select>
            </label>
            <label htmlFor="cm-edit-price">Price (₹){d.type === "Paid" && " *"}<input id="cm-edit-price" type="number" min="1" disabled={d.type === "Free"} value={d.price} onChange={set("price")} />{error("price")}</label>
            <label htmlFor="cm-edit-hours">Duration (hours) *<input id="cm-edit-hours" type="number" min="0.5" step="0.5" value={d.hours} onChange={set("hours")} />{error("hours")}</label>
            <label htmlFor="cm-edit-language">Language<input id="cm-edit-language" value={d.language} onChange={set("language")} /></label>
            <AssignInstructorSelect
              id="cm-edit-instructorId"
              value={d.instructorId}
              institutionId={d.institutionId}
              institutions={institutions}
              eligibleInstructors={eligibleInstructors}
              loading={loadingInstructors}
              fetchError={instructorsError}
              validationError={error("instructorId")}
              onChange={set("instructorId")}
            />
            <label className="wide" htmlFor="cm-edit-thumb">Course Cover Image URL
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input id="cm-edit-thumb" value={d.thumbnailUrl} onChange={set("thumbnailUrl")} style={{ flex: 1 }} />
                <label className="cm-file-btn" style={{ margin: 0 }}>
                  <Upload size={14} /> {uploading ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    hidden
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      setUploading(true);
                      try {
                        const uploaded = await onUploadFile(file, "image");
                        setD((prev) => ({ ...prev, thumbnailUrl: uploaded.fileUrl || "" }));
                      } catch (ex) {
                        setErr((prev) => ({ ...prev, form: ex.response?.data?.message || "Upload failed." }));
                      } finally {
                        setUploading(false);
                      }
                    }}
                  />
                </label>
              </div>
            </label>
          </div>
        </div>
        <div className="cm-mfoot">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="cm-primary" disabled={saving || uploading}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Courses() {
  const {
    courses,
    pendingCourses,
    institutions: instList,
    loading,
    error,
    getCourseDetails,
    getEligibleInstructors,
    uploadCourseFile,
    addCourse,
    updateCourse,
    deleteCourse,
    approveCourse,
    setStatus,
  } = useCourses();

  const [selectedId, setSelectedId] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [actionError, setActionError] = useState("");

  const categories = useMemo(
    () => unique([...courses, ...pendingCourses], (x) => x.category),
    [courses, pendingCourses]
  );

  const say = (t) => {
    setToast(t);
    setTimeout(() => setToast(""), 5000);
  };

  const open = (kind, course) => {
    if (course?.id) setSelectedId(course.id);
    setModal({ kind, course });
  };
  const close = () => setModal(null);

  const runAction = async (fn, msg) => {
    setActionError("");
    try {
      await fn();
      say(msg);
      close();
    } catch (err) {
      setActionError(err.response?.data?.message || err.message || "Operation failed.");
      close();
    }
  };

  const run = {
    approve: (c) =>
      runAction(
        () => approveCourse(c.id),
        `${c.title} has been approved, published on the LMS platform, and ${c.instructor} has been notified.`
      ),
    reject: (c, reason) =>
      runAction(
        () => setStatus(c.id, "REJECTED", reason),
        `${c.title} was rejected and feedback was saved for ${c.instructor}.`
      ),
    requestChanges: (c, reason) =>
      runAction(
        () => setStatus(c.id, "CHANGES_REQUESTED", reason),
        `Modifications were requested from ${c.instructor} for ${c.title}.`
      ),
    delete: (c) => runAction(() => deleteCourse(c.id), `${c.title} was deleted.`),
  };

  const create = async (data) => {
    const course = await addCourse(data);
    say(`${course.title} was created, published on the Home Page, and assigned to ${course.instructor}.`);
    close();
  };

  const saveEdit = async (id, data) => {
    const updated = await updateCourse(id, data);
    say(`${updated.title} was updated and assigned to ${updated.instructor}.`);
    close();
  };

  const handleTopApprove = () => {
    if (!pendingCourses.length) {
      setActionError("");
      say("No instructor courses are currently awaiting approval.");
      return;
    }
    const target = pendingCourses.find((x) => x.id === selectedId) || pendingCourses[0];
    open("review", target);
  };

  const c =
    modal?.course &&
    (pendingCourses.find((x) => x.id === modal.course.id) ||
      courses.find((x) => x.id === modal.course.id) ||
      modal.course);

  const publishedCourses = courses.filter((x) => x.status === "Published");

  return (
    <div className="cm">
      <div className="cm-top">
        <div>
          <h1>Course Management</h1>
          <p className="cm-sub">
            Review courses submitted by Instructors and approve them to publish on the public LMS platform.
          </p>
        </div>
        <div className="cm-top-actions">
          <button type="button" className="cm-primary" onClick={() => open("add")}>
            + Add Course
          </button>
          <button type="button" className="cm-green" onClick={handleTopApprove}>
            <CheckCircle2 size={16} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
            Approve Course
          </button>
        </div>
      </div>

      {toast && <p className="cm-toast" role="status">{toast}</p>}
      {(error || actionError) && (
        <p className="cm-toast" role="alert" style={{ background: "#fef2f2", color: "#b91c1c" }}>
          {error || actionError}
        </p>
      )}

      <div className="cm-cards">
        <div className="cm-card">
          <span>Awaiting Approval</span>
          <b>{pendingCourses.length}</b>
          <small>Submitted by instructors</small>
        </div>
        <div className="cm-card">
          <span>Published on LMS</span>
          <b>{publishedCourses.length}</b>
          <small>Publicly visible courses</small>
        </div>
        <div className="cm-card">
          <span>Total Catalog Courses</span>
          <b>{courses.length}</b>
          <small>Across all statuses</small>
        </div>
      </div>

      <div className="cm-panel">
        <div className="cm-panel-head">
          <div>
            <h2>Instructor Submissions Awaiting Approval</h2>
            <p className="cm-sub">Open any submitted course to review complete content, videos, documents, and approve.</p>
          </div>
        </div>
        <div className="cm-scroll">
          {loading && !pendingCourses.length ? (
            <div className="cm-empty">Loading instructor courses awaiting approval...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  {[
                    "Thumbnail",
                    "Course Name",
                    "Instructor",
                    "Category",
                    "Type",
                    "Duration",
                    "Pricing",
                    "Submitted",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pendingCourses.map((x) => (
                  <tr
                    key={x.id}
                    className={selectedId === x.id ? "cm-row-selected" : ""}
                    onClick={() => setSelectedId(x.id)}
                  >
                    <td><Thumb c={x} categories={categories} /></td>
                    <td>
                      <button
                        type="button"
                        className="cm-title-link"
                        onClick={(e) => {
                          e.stopPropagation();
                          open("review", x);
                        }}
                      >
                        {x.title}
                      </button>
                      <small>{x.moduleCount ?? x.modules.length} modules · {x.counts?.materials ?? 0} materials</small>
                    </td>
                    <td>
                      <b>{x.instructor}</b>
                      {x.instructorDetails?.email && <small>{x.instructorDetails.email}</small>}
                    </td>
                    <td>{x.category}</td>
                    <td><span className={`cm-badge ${x.type}`}>{x.type}</span></td>
                    <td>{hoursText(x.hours)}</td>
                    <td>{x.price ? rupees(x.price) : "Free"}</td>
                    <td>{niceDate(x.createdAt)}</td>
                    <td><span className={`cm-badge ${x.status}`}>{x.status}</span></td>
                    <td className="cm-acts" onClick={(e) => e.stopPropagation()}>
                      <button type="button" className="cm-green" onClick={() => open("review", x)}>
                        <Eye size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
                        Review Course
                      </button>
                      <button type="button" onClick={() => open("edit", x)}>
                        <Edit3 size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
                        Edit
                      </button>
                      <button type="button" className="cm-danger" onClick={() => open("delete", x)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && !pendingCourses.length && (
            <div className="cm-empty">
              <GraduationCap size={24} style={{ marginBottom: 6 }} />
              <div>No instructor courses are currently awaiting approval.</div>
            </div>
          )}
        </div>
        <div className="cm-foot">
          Showing {pendingCourses.length} instructor course{pendingCourses.length === 1 ? "" : "s"} awaiting approval
        </div>
      </div>

      <div className="cm-panel" style={{ marginTop: 22 }}>
        <div className="cm-panel-head">
          <div>
            <h2>Published Courses on Home Page</h2>
            <p className="cm-sub">
              Courses created by Super Admin or approved from Instructors that are live on the public LMS home page.
            </p>
          </div>
        </div>
        <div className="cm-scroll">
          {loading && !publishedCourses.length ? (
            <div className="cm-empty">Loading published courses...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  {[
                    "Thumbnail",
                    "Course Name",
                    "Instructor",
                    "Category",
                    "Language",
                    "Type",
                    "Duration",
                    "Pricing",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {publishedCourses.map((x) => (
                  <tr key={x.id}>
                    <td><Thumb c={x} categories={categories} /></td>
                    <td>
                      <button
                        type="button"
                        className="cm-title-link"
                        onClick={() => open("review", x)}
                      >
                        {x.title}
                      </button>
                      <small>{x.moduleCount ?? x.modules.length} modules · {x.counts?.materials ?? 0} materials</small>
                    </td>
                    <td>
                      <b>{x.instructor}</b>
                      {x.instructorDetails?.email && <small>{x.instructorDetails.email}</small>}
                    </td>
                    <td>{x.category}</td>
                    <td>{x.language || "English"}</td>
                    <td><span className={`cm-badge ${x.type}`}>{x.type}</span></td>
                    <td>{hoursText(x.hours)}</td>
                    <td>{x.price ? rupees(x.price) : "Free"}</td>
                    <td><span className={`cm-badge ${x.status}`}>{x.status}</span></td>
                    <td className="cm-acts">
                      <button type="button" onClick={() => open("review", x)}>
                        <Eye size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
                        View
                      </button>
                      <button type="button" onClick={() => open("edit", x)}>
                        <Edit3 size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
                        Edit
                      </button>
                      <button type="button" className="cm-danger" onClick={() => open("delete", x)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && !publishedCourses.length && (
            <div className="cm-empty">
              <GraduationCap size={24} style={{ marginBottom: 6 }} />
              <div>No courses are currently published on the Home Page.</div>
            </div>
          )}
        </div>
        <div className="cm-foot">
          Showing {publishedCourses.length} published course{publishedCourses.length === 1 ? "" : "s"} visible on the Home Page
        </div>
      </div>

      {modal?.kind === "add" && (
        <AddCourse
          getEligibleInstructors={getEligibleInstructors}
          categories={categories}
          institutions={instList}
          onUploadFile={uploadCourseFile}
          onClose={close}
          onSave={create}
        />
      )}
      {c && modal?.kind === "edit" && (
        <EditCourse
          course={c}
          getEligibleInstructors={getEligibleInstructors}
          categories={categories}
          institutions={instList}
          onUploadFile={uploadCourseFile}
          onClose={close}
          onSave={saveEdit}
        />
      )}
      {c && modal?.kind === "review" && (
        <CourseReviewModal
          courseSummary={c}
          getCourseDetails={getCourseDetails}
          categories={categories}
          onClose={close}
          onApprove={(course) => run.approve(course)}
          onReject={(course, reason) => run.reject(course, reason)}
          onRequestChanges={(course, reason) => run.requestChanges(course, reason)}
        />
      )}
      {c && modal?.kind === "delete" && (
        <Confirm
          danger
          title="Delete course?"
          message={`This permanently deletes ${c.title}. This cannot be undone.`}
          label="Delete"
          onConfirm={() => run.delete(c)}
          onClose={close}
        />
      )}
    </div>
  );
}
