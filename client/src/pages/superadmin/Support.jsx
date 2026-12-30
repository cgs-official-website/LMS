import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Inbox,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Send,
} from "lucide-react";
import CourseResourcePreview from "../../components/common/CourseResourcePreview";
import { resolveAssetUrl } from "../../services/api";
import { useSupport } from "../../context/SupportContext";
import {
  REPORT_CATEGORIES,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
} from "../../data/supportData";

const niceDateTime = (d) => {
  if (!d) return "–";
  const parsed = new Date(String(d).length === 10 ? `${d}T00:00:00` : d);
  if (Number.isNaN(parsed.getTime())) return String(d);
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

function downloadAttachment(att) {
  const raw = att.dataUrl || att.fileUrl || "";
  if (!raw) return;
  const resolved = raw.startsWith("data:") ? raw : resolveAssetUrl(raw);
  const href = resolved.includes("/support-files/")
    ? `${resolved}${resolved.includes("?") ? "&" : "?"}download=1&name=${encodeURIComponent(att.name || "attachment")}`
    : resolved;
  const a = document.createElement("a");
  a.href = href;
  a.download = att.name || "attachment";
  a.rel = "noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function ReviewReportModal({ reportSummary, fetchReportDetails, onClose, onSaveReview }) {
  const [report, setReport] = useState(reportSummary);
  const [status, setStatus] = useState(reportSummary.status);
  const [replyText, setReplyText] = useState("");
  const [previewAtt, setPreviewAtt] = useState(
    reportSummary.attachments.length ? reportSummary.attachments[0] : null
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let mounted = true;
    fetchReportDetails(reportSummary.id)
      .then((full) => {
        if (!mounted || !full) return;
        setReport(full);
        setStatus(full.status);
        if (full.attachments.length) setPreviewAtt(full.attachments[0]);
      })
      .catch((ex) => {
        if (mounted) setErr(ex.response?.data?.message || ex.message || "Failed to load report details.");
      });
    return () => {
      mounted = false;
    };
  }, [reportSummary.id, fetchReportDetails]);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setSaving(true);
    try {
      await onSaveReview(report.id, { status, replyText });
      onClose();
    } catch (ex) {
      setErr(ex.response?.data?.message || ex.message || "Failed to save review.");
      setSaving(false);
    }
  };

  return (
    <div className="sp-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sp-modal" role="dialog" aria-modal="true" aria-label={`Review ${report.reportCode || report.id}`}>
        <div className="sp-head">
          <div>
            <div className="sp-modal-badges">
              <span className="sp-id-pill">{report.reportCode || report.id}</span>
              <span className={`sp-prio ${report.priority}`}>{report.priority} Priority</span>
              <span className={`sp-badge ${report.status.replace(/\s+/g, "-")}`}>{report.status}</span>
            </div>
            <h2>{report.subject}</h2>
          </div>
          <button type="button" className="sp-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="sp-body">
            {err && <p className="sp-err" role="alert" style={{ marginBottom: 12 }}>{err}</p>}
            <div className="sp-facts">
              <div>
                <span>Institution Name</span>
                <b>{report.institution}</b>
              </div>
              <div>
                <span>Submitted By</span>
                <b>{report.adminName}</b>
                {(report.submittedRoleLabel || report.adminEmail) && (
                  <small>{[report.submittedRoleLabel, report.adminEmail].filter(Boolean).join(" · ")}</small>
                )}
              </div>
              <div>
                <span>Category</span>
                <b>{report.category}</b>
              </div>
              <div>
                <span>Submitted Date &amp; Time</span>
                <b>{niceDateTime(report.createdAt || report.date)}</b>
              </div>
            </div>

            <div className="sp-section">
              <h3>Report Description</h3>
              <p className="sp-desc-box">{report.description}</p>
            </div>

            <div className="sp-section">
              <h3>Attachments ({report.attachments.length})</h3>
              {report.attachments.length ? (
                <>
                  <ul className="sp-att-list">
                    {report.attachments.map((att) => (
                      <li key={att.id} className={previewAtt?.id === att.id ? "active" : ""}>
                        <span className="sp-att-info">
                          <FileText size={15} />
                          <b>{att.name}</b>
                          <small>{att.type || "file"} · {formatBytes(att.size)}</small>
                        </span>
                        <span className="sp-att-actions">
                          <button type="button" onClick={() => setPreviewAtt(previewAtt?.id === att.id ? null : att)}>
                            <Eye size={14} /> {previewAtt?.id === att.id ? "Hide" : "Preview"}
                          </button>
                          <button type="button" onClick={() => downloadAttachment(att)}>
                            <Download size={14} /> Download
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>

                  {previewAtt && (
                    <CourseResourcePreview
                      item={{
                        name: previewAtt.name,
                        subtitle: `${previewAtt.type || "Attachment"} · ${formatBytes(previewAtt.size)}`,
                        fileType: previewAtt.type,
                        fileUrl: previewAtt.dataUrl || previewAtt.fileUrl,
                        kind: previewAtt.type?.startsWith("video/") ? "video" : "document",
                      }}
                      theme="superadmin"
                    />
                  )}
                </>
              ) : (
                <p className="sp-muted-note">No files were attached to this report.</p>
              )}
            </div>

            {report.replies.length > 0 && (
              <div className="sp-section">
                <h3>Review History ({report.replies.length})</h3>
                <div className="sp-replies">
                  {report.replies.map((m) => (
                    <div key={m.id} className="sp-reply">
                      <b>{m.author}</b> <small>· {niceDateTime(m.createdAt || m.date)}</small>
                      <p>{m.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="sp-section sp-review-controls">
              <label htmlFor="sp-review-status">
                Update Report Status
                <select id="sp-review-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {REPORT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>

              <label htmlFor="sp-review-reply">
                Review Note / Response
                <textarea
                  id="sp-review-reply"
                  rows="3"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write resolution details or follow-up instructions for the submitter..."
                />
              </label>
            </div>
          </div>

          <div className="sp-mfoot">
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit" className="sp-primary" disabled={saving}>
              <Send size={15} /> {saving ? "Saving..." : "Save Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const EMPTY_FILTERS = { q: "", role: "", category: "", priority: "", status: "" };

export default function Support() {
  const { reports, loading, error, refreshReports, fetchReportDetails, updateReportReview } = useSupport();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [activeId, setActiveId] = useState(null);
  const [toast, setToast] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    refreshReports("superadmin");
  }, [refreshReports]);

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return reports.filter((r) => {
      const roleOk =
        !filters.role ||
        (filters.role === "INSTITUTION_ADMIN" && r.submittedRole === "INSTITUTION_ADMIN") ||
        (filters.role === "INSTRUCTOR" && ["INSTRUCTOR", "TEACHER"].includes(r.submittedRole));
      return (
        roleOk &&
        (!q ||
          `${r.reportCode} ${r.institution} ${r.adminName} ${r.adminEmail} ${r.submittedRoleLabel || ""} ${r.category} ${r.subject}`
            .toLowerCase()
            .includes(q)) &&
        (!filters.category || r.category === filters.category) &&
        (!filters.priority || r.priority === filters.priority) &&
        (!filters.status || r.status === filters.status)
      );
    });
  }, [reports, filters]);

  const activeReport = useMemo(() => reports.find((r) => r.id === activeId) || null, [reports, activeId]);
  const countStatus = (s) => reports.filter((r) => r.status === s).length;
  const instCount = reports.filter((r) => r.submittedRole === "INSTITUTION_ADMIN").length;
  const instrCount = reports.filter((r) => ["INSTRUCTOR", "TEACHER"].includes(r.submittedRole)).length;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshReports("superadmin");
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveReview = async (id, payload) => {
    const updated = await updateReportReview(id, payload);
    setToast(`Updated review for ${updated?.reportCode || id} (${payload.status}).`);
    setTimeout(() => setToast(""), 4500);
  };

  return (
    <div className="sp">
      <div className="sp-top">
        <div>
          <h1>Support &amp; Received Reports</h1>
          <p className="sp-sub">Review reports, technical issues, and attachments submitted by Institution Admins and Instructors.</p>
        </div>
        <button type="button" onClick={handleRefresh} disabled={refreshing}>
          <RefreshCw size={14} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {toast && (
        <div className="sp-toast" role="status">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}
      {error && (
        <div className="sp-toast sa-alert-err" role="alert">
          {error}
        </div>
      )}

      <div className="sp-kpis">
        <div className="sp-kpi"><span>Total Received</span><b>{reports.length}</b><small>{instCount} Institution Admin · {instrCount} Instructor</small></div>
        <div className="sp-kpi"><span>Open Reports</span><b>{countStatus("Open")}</b><small>Awaiting Super Admin review</small></div>
        <div className="sp-kpi"><span>In Review</span><b>{countStatus("In Review")}</b><small>Currently being investigated</small></div>
        <div className="sp-kpi"><span>Resolved / Closed</span><b>{countStatus("Resolved") + countStatus("Closed")}</b><small>Completed tickets</small></div>
      </div>

      <div className="sp-card sp-table-card">
        <div className="sp-filters">
          <label className="sp-search">
            Search
            <input placeholder="Report ID, institution, name, email, or subject..." value={filters.q} onChange={setFilter("q")} />
          </label>
          <label>
            Submitter Role
            <select value={filters.role} onChange={setFilter("role")}>
              <option value="">All ({reports.length})</option>
              <option value="INSTITUTION_ADMIN">Institution Admin ({instCount})</option>
              <option value="INSTRUCTOR">Instructor ({instrCount})</option>
            </select>
          </label>
          <label>
            Category
            <select value={filters.category} onChange={setFilter("category")}>
              <option value="">All</option>
              {REPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>
            Priority
            <select value={filters.priority} onChange={setFilter("priority")}>
              <option value="">All</option>
              {REPORT_PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>
            Status
            <select value={filters.status} onChange={setFilter("status")}>
              <option value="">All</option>
              {REPORT_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <button type="button" onClick={() => setFilters(EMPTY_FILTERS)}>
            <RotateCcw size={14} /> Clear
          </button>
        </div>

        <div className="sp-scroll">
          {loading && !reports.length ? (
            <div className="sp-empty-cell">Loading support reports...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Report ID</th>
                  <th>Institution / Scope</th>
                  <th>Submitted By</th>
                  <th>Category</th>
                  <th>Subject</th>
                  <th>Date &amp; Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="sp-nowrap"><b>{r.reportCode || r.id}</b></td>
                    <td>{r.institution}</td>
                    <td>
                      <b>{r.adminName}</b>
                      {(r.submittedRoleLabel || r.adminEmail) && (
                        <small>{[r.submittedRoleLabel, r.adminEmail].filter(Boolean).join(" · ")}</small>
                      )}
                    </td>
                    <td><span className="sp-cat-pill">{r.category}</span></td>
                    <td>
                      <b>{r.subject}</b>
                      <small className="sp-subj-meta">
                        <span className={`sp-prio ${r.priority}`}>{r.priority}</span>
                        {r.attachmentCount > 0 && (
                          <span className="sp-att-count">
                            <Paperclip size={12} /> {r.attachmentCount} {r.attachmentCount === 1 ? "file" : "files"}
                          </span>
                        )}
                      </small>
                    </td>
                    <td className="sp-nowrap">{niceDateTime(r.createdAt || r.date)}</td>
                    <td><span className={`sp-badge ${r.status.replace(/\s+/g, "-")}`}>{r.status}</span></td>
                    <td className="sp-nowrap">
                      <button type="button" className="sp-review-btn" onClick={() => setActiveId(r.id)}>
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
          )}
        </div>

        <div className="sp-foot">Showing {filtered.length} of {reports.length} received reports</div>
      </div>

      {activeReport && (
        <ReviewReportModal
          key={activeReport.id}
          reportSummary={activeReport}
          fetchReportDetails={fetchReportDetails}
          onClose={() => setActiveId(null)}
          onSaveReview={handleSaveReview}
        />
      )}
    </div>
  );
}
