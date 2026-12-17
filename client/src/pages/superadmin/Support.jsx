import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Inbox,
  Paperclip,
  RotateCcw,
  Send,
} from "lucide-react";
import { useSupport } from "../../context/SupportContext";
import {
  REPORT_CATEGORIES,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
} from "../../data/supportData";

const niceDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

function downloadAttachment(att) {
  const a = document.createElement("a");
  let revoke = false;

  if (att.dataUrl) {
    a.href = att.dataUrl;
  } else if (att.objectUrl) {
    a.href = att.objectUrl;
  } else {
    const content = att.sampleText || `Sample attachment for ${att.name}`;
    a.href = URL.createObjectURL(new Blob([content], { type: att.type || "text/plain" }));
    revoke = true;
  }

  a.download = att.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (revoke) URL.revokeObjectURL(a.href);
}

function ReviewReportModal({ report, onClose, onSaveReview }) {
  const [status, setStatus] = useState(report.status);
  const [replyText, setReplyText] = useState("");
  const [previewAtt, setPreviewAtt] = useState(
    report.attachments.length ? report.attachments[0] : null
  );

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const submit = (e) => {
    e.preventDefault();
    onSaveReview(report.id, { status, replyText });
    onClose();
  };

  return (
    <div className="sp-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sp-modal" role="dialog" aria-modal="true" aria-label={`Review ${report.id}`}>
        <div className="sp-head">
          <div>
            <div className="sp-modal-badges">
              <span className="sp-id-pill">{report.id}</span>
              <span className={`sp-prio ${report.priority}`}>{report.priority} Priority</span>
              <span className={`sp-badge ${report.status.replace(/\s+/g, "-")}`}>
                {report.status}
              </span>
            </div>
            <h2>{report.subject}</h2>
          </div>
          <button type="button" className="sp-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="sp-body">
            {/* Complete Report Metadata */}
            <div className="sp-facts">
              <div>
                <span>Institution Name</span>
                <b>{report.institution}</b>
              </div>
              <div>
                <span>Admin Name</span>
                <b>{report.adminName}</b>
                {report.adminEmail && <small>{report.adminEmail}</small>}
              </div>
              <div>
                <span>Category</span>
                <b>{report.category}</b>
              </div>
              <div>
                <span>Submitted Date</span>
                <b>{niceDate(report.date)}</b>
              </div>
            </div>

            <div className="sp-section">
              <h3>Report Description</h3>
              <p className="sp-desc-box">{report.description}</p>
            </div>

            {/* Attachments & Preview */}
            <div className="sp-section">
              <h3>
                Attachments ({report.attachments.length})
              </h3>
              {report.attachments.length ? (
                <>
                  <ul className="sp-att-list">
                    {report.attachments.map((att) => (
                      <li
                        key={att.id}
                        className={previewAtt?.id === att.id ? "active" : ""}
                      >
                        <span className="sp-att-info">
                          <FileText size={15} />
                          <b>{att.name}</b>
                          <small>
                            {att.type || "file"} · {formatBytes(att.size)}
                          </small>
                        </span>
                        <span className="sp-att-actions">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewAtt(previewAtt?.id === att.id ? null : att)
                            }
                          >
                            <Eye size={14} />{" "}
                            {previewAtt?.id === att.id ? "Hide" : "Preview"}
                          </button>
                          <button type="button" onClick={() => downloadAttachment(att)}>
                            <Download size={14} /> Download
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>

                  {previewAtt && (
                    <div className="sp-preview-box">
                      <div className="sp-preview-bar">
                        <span>Preview: {previewAtt.name}</span>
                        <small>{previewAtt.type || "Attachment"}</small>
                      </div>
                      {previewAtt.type?.startsWith("image/") &&
                      (previewAtt.dataUrl || previewAtt.objectUrl) ? (
                        <img
                          src={previewAtt.dataUrl || previewAtt.objectUrl}
                          alt={previewAtt.name}
                          className="sp-preview-img"
                        />
                      ) : previewAtt.type === "application/pdf" &&
                        (previewAtt.dataUrl || previewAtt.objectUrl) ? (
                        <iframe
                          title={previewAtt.name}
                          src={previewAtt.dataUrl || previewAtt.objectUrl}
                          className="sp-preview-frame"
                        />
                      ) : previewAtt.sampleText ? (
                        <pre className="sp-preview-text">{previewAtt.sampleText}</pre>
                      ) : (
                        <p className="sp-muted-note">
                          Inline preview is unavailable for this binary file type. Use Download to inspect {previewAtt.name}.
                        </p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p className="sp-muted-note">No files were attached to this report.</p>
              )}
            </div>

            {/* Review History */}
            {report.replies.length > 0 && (
              <div className="sp-section">
                <h3>Review History ({report.replies.length})</h3>
                <div className="sp-replies">
                  {report.replies.map((m) => (
                    <div key={m.id} className="sp-reply">
                      <b>{m.author}</b> <small>· {niceDate(m.date)}</small>
                      <p>{m.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Status & Reply Controls */}
            <div className="sp-section sp-review-controls">
              <label htmlFor="sp-review-status">
                Update Report Status
                <select
                  id="sp-review-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {REPORT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="sp-review-reply">
                Review Note / Response to Institution Admin
                <textarea
                  id="sp-review-reply"
                  rows="3"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write resolution details or follow-up instructions for the Institution Admin..."
                />
              </label>
            </div>
          </div>

          <div className="sp-mfoot">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="sp-primary">
              <Send size={15} /> Save Review
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const EMPTY_FILTERS = { q: "", category: "", priority: "", status: "" };

export default function Support() {
  const { reports, updateReportReview } = useSupport();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [activeId, setActiveId] = useState(null);
  const [toast, setToast] = useState("");

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return reports.filter(
      (r) =>
        (!q ||
          `${r.id} ${r.institution} ${r.adminName} ${r.category} ${r.subject}`
            .toLowerCase()
            .includes(q)) &&
        (!filters.category || r.category === filters.category) &&
        (!filters.priority || r.priority === filters.priority) &&
        (!filters.status || r.status === filters.status)
    );
  }, [reports, filters]);

  const activeReport = useMemo(
    () => reports.find((r) => r.id === activeId) || null,
    [reports, activeId]
  );

  const countStatus = (s) => reports.filter((r) => r.status === s).length;

  const handleSaveReview = (id, payload) => {
    updateReportReview(id, payload);
    setToast(`Updated review for ${id} (${payload.status}).`);
    setTimeout(() => setToast(""), 4500);
  };

  return (
    <div className="sp">
      <div className="sp-top">
        <div>
          <h1>Support &amp; Received Reports</h1>
          <p className="sp-sub">
            Review reports, technical issues, and attachments submitted by Institution Admins.
          </p>
        </div>
        <Link to="/institution-admin/support" className="sp-link-btn">
          Institution Admin Submit Form →
        </Link>
      </div>

      {toast && (
        <div className="sp-toast" role="status">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="sp-kpis">
        <div className="sp-kpi">
          <span>Total Received</span>
          <b>{reports.length}</b>
          <small>All institution submissions</small>
        </div>
        <div className="sp-kpi">
          <span>Open Reports</span>
          <b>{countStatus("Open")}</b>
          <small>Awaiting Super Admin review</small>
        </div>
        <div className="sp-kpi">
          <span>In Review</span>
          <b>{countStatus("In Review")}</b>
          <small>Currently being investigated</small>
        </div>
        <div className="sp-kpi">
          <span>Resolved / Closed</span>
          <b>{countStatus("Resolved") + countStatus("Closed")}</b>
          <small>Completed tickets</small>
        </div>
      </div>

      {/* Received Reports Table Card */}
      <div className="sp-card sp-table-card">
        <div className="sp-filters">
          <label className="sp-search">
            Search
            <input
              placeholder="Report ID, institution, admin, or subject..."
              value={filters.q}
              onChange={setFilter("q")}
            />
          </label>
          <label>
            Category
            <select value={filters.category} onChange={setFilter("category")}>
              <option value="">All</option>
              {REPORT_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select value={filters.priority} onChange={setFilter("priority")}>
              <option value="">All</option>
              {REPORT_PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select value={filters.status} onChange={setFilter("status")}>
              <option value="">All</option>
              {REPORT_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => setFilters(EMPTY_FILTERS)}>
            <RotateCcw size={14} /> Clear
          </button>
        </div>

        <div className="sp-scroll">
          <table>
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Institution Name</th>
                <th>Admin Name</th>
                <th>Category</th>
                <th>Subject</th>
                <th>Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="sp-nowrap">
                    <b>{r.id}</b>
                  </td>
                  <td>{r.institution}</td>
                  <td>
                    <b>{r.adminName}</b>
                    {r.adminEmail && <small>{r.adminEmail}</small>}
                  </td>
                  <td>
                    <span className="sp-cat-pill">{r.category}</span>
                  </td>
                  <td>
                    <b>{r.subject}</b>
                    <small className="sp-subj-meta">
                      <span className={`sp-prio ${r.priority}`}>{r.priority}</span>
                      {r.attachments.length > 0 && (
                        <span className="sp-att-count">
                          <Paperclip size={12} /> {r.attachments.length}{" "}
                          {r.attachments.length === 1 ? "file" : "files"}
                        </span>
                      )}
                    </small>
                  </td>
                  <td className="sp-nowrap">{niceDate(r.date)}</td>
                  <td>
                    <span className={`sp-badge ${r.status.replace(/\s+/g, "-")}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="sp-nowrap">
                    <button
                      type="button"
                      className="sp-review-btn"
                      onClick={() => setActiveId(r.id)}
                    >
                      <Eye size={14} /> Review
                    </button>
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td colSpan={8} className="sp-empty-cell">
                    <Inbox size={20} /> No received reports match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="sp-foot">
          Showing {filtered.length} of {reports.length} received reports
        </div>
      </div>

      {activeReport && (
        <ReviewReportModal
          key={activeReport.id}
          report={activeReport}
          onClose={() => setActiveId(null)}
          onSaveReview={handleSaveReview}
        />
      )}
    </div>
  );
}
