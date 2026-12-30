import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Inbox,
  LifeBuoy,
  MessageSquareText,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Upload,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { resolveAssetUrl } from "../../services/api";
import { instructorApi } from "../../services/instructorApi";
import { REPORT_CATEGORIES, REPORT_PRIORITIES } from "../../data/supportData";
import CourseResourcePreview from "../../components/common/CourseResourcePreview";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  StatCard,
} from "../../components/dashboard/DashboardShared";

const STATUS_LABELS = {
  OPEN: "Open",
  IN_REVIEW: "In Review",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const PRIORITY_LABELS = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function buildDownloadUrl(att) {
  if (!att?.fileUrl) return "";
  if (att.fileUrl.startsWith("data:")) return att.fileUrl;
  const resolved = resolveAssetUrl(att.fileUrl);
  if (resolved.includes("/support-files/")) {
    const sep = resolved.includes("?") ? "&" : "?";
    return `${resolved}${sep}download=1&name=${encodeURIComponent(att.fileName || att.name || "attachment")}`;
  }
  return resolved;
}

function StatusPill({ status }) {
  const label = STATUS_LABELS[status] || status || "Open";
  const toneMap = {
    OPEN: { bg: "#FEF3C7", color: "#92400E" },
    IN_REVIEW: { bg: "#DBEAFE", color: "#1E40AF" },
    RESOLVED: { bg: "#DCFCE7", color: "#166534" },
    CLOSED: { bg: "#E2E8F0", color: "#334155" },
  };
  const palette = toneMap[status] || { bg: "#E2E8F0", color: "#334155" };
  return (
    <span
      className="dash-pill"
      style={{ background: palette.bg, color: palette.color, fontWeight: 700 }}
    >
      {label}
    </span>
  );
}

function PriorityPill({ priority }) {
  const label = PRIORITY_LABELS[priority] || priority || "Medium";
  const toneMap = {
    LOW: { bg: "#F1F5F9", color: "#475569" },
    MEDIUM: { bg: "#EFF6FF", color: "#1D4ED8" },
    HIGH: { bg: "#FFEDD5", color: "#C2410C" },
    CRITICAL: { bg: "#FEE2E2", color: "#B91C1C" },
  };
  const palette = toneMap[priority] || { bg: "#EFF6FF", color: "#1D4ED8" };
  return (
    <span
      className="dash-pill"
      style={{ background: palette.bg, color: palette.color, fontWeight: 700 }}
    >
      {label}
    </span>
  );
}

export default function InstructorSupport() {
  const { user } = useAuth();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Form state
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Technical Issue");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [submitError, setSubmitError] = useState("");

  // Filters & detail modal
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedReport, setSelectedReport] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState(null);

  const loadReports = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError("");
    try {
      const data = await instructorApi.listSupportReports();
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your submitted support reports.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    const handleLive = () => {
      loadReports({ silent: true });
      if (selectedReport?.id) {
        instructorApi
          .getSupportReport(selectedReport.id)
          .then((full) => {
            if (full) setSelectedReport(full);
          })
          .catch(() => {});
      }
    };
    window.addEventListener("instructor:live-refresh", handleLive);
    return () => window.removeEventListener("instructor:live-refresh", handleLive);
  }, [loadReports, selectedReport?.id]);

  const summary = useMemo(
    () => ({
      total: reports.length,
      open: reports.filter((r) => r.status === "OPEN").length,
      inReview: reports.filter((r) => r.status === "IN_REVIEW").length,
      resolved: reports.filter((r) => ["RESOLVED", "CLOSED"].includes(r.status)).length,
    }),
    [reports]
  );

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      const matchQ =
        !q ||
        `${r.reportCode || ""} ${r.subject || ""} ${r.category || ""} ${r.description || ""}`
          .toLowerCase()
          .includes(q);
      const matchStatus = statusFilter === "ALL" || r.status === statusFilter;
      return matchQ && matchStatus;
    });
  }, [reports, search, statusFilter]);

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    setUploadingFiles(true);
    setSubmitError("");
    try {
      const uploadedList = [];
      for (const file of files) {
        setUploadProgress({ label: `Uploading ${file.name}...`, percent: 0 });
        const uploaded = await instructorApi.uploadSupportFile(file, (pct) => {
          setUploadProgress({ label: `Uploading ${file.name}...`, percent: pct });
        });
        if (uploaded) {
          uploadedList.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            fileName: uploaded.fileName || file.name,
            mimeType: uploaded.mimeType || file.type || "application/octet-stream",
            sizeBytes: Number(uploaded.sizeBytes ?? file.size ?? 0),
            fileUrl: uploaded.fileUrl,
          });
        }
      }
      setAttachments((prev) => [...prev, ...uploadedList]);
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Failed to upload attachment.");
    } finally {
      setUploadingFiles(false);
      setUploadProgress(null);
    }
  };

  const handleRemoveAttachment = (id) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setConfirmation(null);
    setSubmitError("");

    const nextErrs = {};
    if (subject.trim().length < 5) {
      nextErrs.subject = "Report title / subject must be at least 5 characters.";
    }
    if (!category) {
      nextErrs.category = "Please select a category.";
    }
    if (description.trim().length < 15) {
      nextErrs.description = "Description must be at least 15 characters.";
    }
    setFormErrors(nextErrs);
    if (Object.keys(nextErrs).length) return;

    setSubmitting(true);
    try {
      const res = await instructorApi.submitSupportReport({
        subject: subject.trim(),
        category,
        priority: String(priority || "MEDIUM").toUpperCase(),
        description: description.trim(),
        attachments: attachments.map((a) => ({
          fileName: a.fileName,
          mimeType: a.mimeType,
          sizeBytes: a.sizeBytes,
          fileUrl: a.fileUrl,
        })),
      });

      const savedReport = res?.data;
      if (!savedReport?.id) {
        throw new Error("Report was not confirmed saved by the server.");
      }

      setReports((prev) => [savedReport, ...prev.filter((r) => r.id !== savedReport.id)]);
      setSubject("");
      setCategory("Technical Issue");
      setPriority("Medium");
      setDescription("");
      setAttachments([]);
      setFormErrors({});
      setConfirmation({
        reportCode: savedReport.reportCode,
        createdAt: savedReport.createdAt,
        subject: savedReport.subject,
      });
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || err.message || "Failed to save support report to database."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenReport = async (report) => {
    setSelectedReport(report);
    setPreviewAttachment(report.attachments?.[0] || null);
    setLoadingDetail(true);
    try {
      const full = await instructorApi.getSupportReport(report.id);
      if (full) {
        setSelectedReport(full);
        setPreviewAttachment(full.attachments?.[0] || null);
      }
    } catch {
      // Fall back to list item if detail fetch fails
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div>
      <section className="dash-hero-banner" style={{ marginBottom: 20 }}>
        <div>
          <span className="dash-hero-eyebrow">
            <LifeBuoy size={12} /> Super Admin Help Desk
          </span>
          <h1>Support &amp; Issue Reporting</h1>
          <p>
            Submit technical issues, course review queries, or billing reports directly to the Super Admin
            team and track responses in real time.
          </p>
        </div>
        <div className="dash-hero-actions">
          <button
            type="button"
            className="dash-btn dash-btn-ghost-light"
            onClick={() => loadReports({ silent: true })}
            disabled={refreshing}
          >
            <RefreshCw size={15} /> {refreshing ? "Refreshing..." : "Refresh Reports"}
          </button>
        </div>
      </section>

      <section className="dash-stats-grid">
        <StatCard
          icon={FileText}
          label="Total Submitted"
          value={summary.total}
          subtext="Saved in database"
          tone="navy"
        />
        <StatCard
          icon={Clock}
          label="Open Reports"
          value={summary.open}
          subtext="Awaiting Super Admin review"
          tone="amber"
        />
        <StatCard
          icon={AlertCircle}
          label="In Review"
          value={summary.inReview}
          subtext="Under investigation"
          tone="plum"
        />
        <StatCard
          icon={CheckCircle2}
          label="Resolved / Closed"
          value={summary.resolved}
          subtext="Completed by Super Admin"
          tone="emerald"
        />
      </section>

      {confirmation && (
        <div className="dash-alert success" style={{ marginBottom: 18 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Report {confirmation.reportCode} saved &amp; submitted to Super Admin.</strong>{" "}
            Your report "{confirmation.subject}" was recorded at {formatDateTime(confirmation.createdAt)} and
            is now visible in the Super Admin Support queue.
          </div>
        </div>
      )}

      {submitError && (
        <div className="dash-alert error" style={{ marginBottom: 18 }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <div>{submitError}</div>
        </div>
      )}

      <div className="dash-grid-main-side" style={{ alignItems: "start" }}>
        {/* SUBMIT REPORT FORM */}
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Submit New Support Report</h3>
              <p>All fields and uploaded files are stored securely for Super Admin review</p>
            </div>
          </div>

          <form onSubmit={handleSubmitReport} noValidate>
            <div className="dash-form-grid">
              <div className="dash-field">
                <label>Instructor Name</label>
                <input className="dash-input" value={user?.name || ""} readOnly disabled />
              </div>
              <div className="dash-field">
                <label>Instructor Email</label>
                <input className="dash-input" value={user?.email || ""} readOnly disabled />
              </div>

              <div className="dash-field full">
                <label>Report Title / Subject *</label>
                <input
                  className="dash-input"
                  placeholder="e.g., Unable to publish quiz inside Module 2"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setFormErrors((p) => ({ ...p, subject: "" }));
                  }}
                  required
                />
                {formErrors.subject && (
                  <small style={{ color: "#DC2626", display: "block", marginTop: 4 }}>{formErrors.subject}</small>
                )}
              </div>

              <div className="dash-field">
                <label>Category *</label>
                <select
                  className="dash-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {REPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {formErrors.category && (
                  <small style={{ color: "#DC2626", display: "block", marginTop: 4 }}>{formErrors.category}</small>
                )}
              </div>

              <div className="dash-field">
                <label>Priority *</label>
                <select
                  className="dash-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {REPORT_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field full">
                <label>Full Description *</label>
                <textarea
                  className="dash-textarea"
                  rows={5}
                  placeholder="Describe the issue clearly, steps to reproduce, or details for Super Admin..."
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setFormErrors((p) => ({ ...p, description: "" }));
                  }}
                  required
                />
                {formErrors.description && (
                  <small style={{ color: "#DC2626", display: "block", marginTop: 4 }}>
                    {formErrors.description}
                  </small>
                )}
              </div>

              <div className="dash-field full">
                <label>Attachments (Screenshots, PDFs, Logs, DOC/DOCX — optional)</label>
                <label className="inst-multi-drop">
                  <Upload size={18} />
                  <strong>
                    {uploadingFiles ? "Uploading attachment..." : "Click to upload screenshots, PDFs, logs, or docs"}
                  </strong>
                  <small>PNG, JPG, WEBP, PDF, DOC/DOCX, TXT, LOG, CSV, JSON, ZIP (max 25 MB per file)</small>
                  <input
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.doc,.docx,.txt,.log,.csv,.json,.zip,.mp4,.webm"
                    style={{ display: "none" }}
                    onChange={handleFileUpload}
                    disabled={uploadingFiles}
                  />
                </label>

                {uploadProgress && (
                  <div className="inst-upload-progress">
                    <div className="inst-upload-progress-top">
                      <span>{uploadProgress.label}</span>
                      <span>{uploadProgress.percent}%</span>
                    </div>
                    <div className="inst-upload-progress-track">
                      <div className="inst-upload-progress-fill" style={{ width: `${uploadProgress.percent}%` }} />
                    </div>
                  </div>
                )}

                {attachments.length > 0 && (
                  <div className="inst-item-stack">
                    {attachments.map((att) => (
                      <div className="inst-lesson-row" key={att.id}>
                        <div className="inst-lesson-left">
                          <div className="inst-lesson-type-icon">
                            <Paperclip size={15} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <strong>{att.fileName}</strong>
                            <small>{att.mimeType} · {formatBytes(att.sizeBytes)}</small>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            className="dash-btn dash-btn-outline dash-btn-sm"
                            onClick={() =>
                              setPreviewAttachment({
                                name: att.fileName,
                                fileType: att.mimeType,
                                fileUrl: att.fileUrl,
                                kind: att.mimeType?.startsWith("video/") ? "video" : "document",
                              })
                            }
                          >
                            <Eye size={13} /> Preview
                          </button>
                          <button
                            type="button"
                            className="dash-icon-btn danger"
                            onClick={() => handleRemoveAttachment(att.id)}
                            title="Remove attachment"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
              <button
                type="submit"
                className="dash-btn dash-btn-primary"
                disabled={submitting || uploadingFiles}
              >
                <Send size={15} /> {submitting ? "Saving & Submitting..." : "Submit Report to Super Admin"}
              </button>
            </div>
          </form>
        </div>

        {/* MY SUBMITTED REPORTS LIST */}
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>My Submitted Reports</h3>
              <p>Persisted records &amp; Super Admin replies</p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 160 }}>
              <Search
                size={14}
                style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }}
              />
              <input
                className="dash-input"
                style={{ paddingLeft: 32 }}
                placeholder="Search by ID or subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="dash-select"
              style={{ width: "auto", minWidth: 130 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>

          {loading ? (
            <LoadingState label="Loading your support reports..." />
          ) : error ? (
            <ErrorState message={error} onRetry={loadReports} />
          ) : filteredReports.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No support reports found"
              description={
                reports.length
                  ? "No reports match your current search or filter."
                  : "Submitted reports will appear here with status updates and Super Admin replies."
              }
            />
          ) : (
            <div className="inst-item-stack">
              {filteredReports.map((r) => (
                <div
                  key={r.id}
                  className="inst-lesson-row"
                  style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 4 }}>
                        <span className="dash-pill" style={{ fontWeight: 700 }}>{r.reportCode}</span>
                        <PriorityPill priority={r.priority} />
                        <StatusPill status={r.status} />
                      </div>
                      <strong style={{ display: "block", color: "#1D356D", fontSize: 14 }}>{r.subject}</strong>
                      <small style={{ color: "#64748B", display: "block", marginTop: 2 }}>
                        {r.category} · {formatDateTime(r.createdAt)}
                        {(r.attachments || []).length > 0 && ` · ${r.attachments.length} attachment(s)`}
                        {(r.replies || []).length > 0 && ` · ${r.replies.length} reply(s)`}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="dash-btn dash-btn-outline dash-btn-sm"
                      onClick={() => handleOpenReport(r)}
                    >
                      <Eye size={13} /> Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* REPORT DETAIL MODAL */}
      <Modal
        open={Boolean(selectedReport)}
        onClose={() => {
          setSelectedReport(null);
          setPreviewAttachment(null);
        }}
        title={selectedReport ? `${selectedReport.reportCode} — ${selectedReport.subject}` : "Report Details"}
        subtitle={
          selectedReport
            ? `Submitted ${formatDateTime(selectedReport.createdAt)} · ${selectedReport.category}`
            : ""
        }
        width={780}
      >
        {selectedReport && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <PriorityPill priority={selectedReport.priority} />
              <StatusPill status={selectedReport.status} />
              {loadingDetail && <small style={{ color: "#64748B" }}>Refreshing latest updates...</small>}
            </div>

            <div className="dash-form-grid" style={{ background: "#F8FAFC", padding: 12, borderRadius: 10 }}>
              <div>
                <small style={{ color: "#64748B", display: "block" }}>Instructor Name</small>
                <strong>{selectedReport.submittedBy?.name || user?.name}</strong>
              </div>
              <div>
                <small style={{ color: "#64748B", display: "block" }}>Instructor Email</small>
                <strong>{selectedReport.submittedBy?.email || user?.email}</strong>
              </div>
              <div>
                <small style={{ color: "#64748B", display: "block" }}>Category</small>
                <strong>{selectedReport.category}</strong>
              </div>
              <div>
                <small style={{ color: "#64748B", display: "block" }}>Submitted Date &amp; Time</small>
                <strong>{formatDateTime(selectedReport.createdAt)}</strong>
              </div>
            </div>

            <div>
              <h4 style={{ margin: "0 0 6px", fontSize: 13.5, color: "#1D356D" }}>Full Description</h4>
              <p
                style={{
                  margin: 0,
                  padding: 12,
                  borderRadius: 10,
                  border: "1px solid #E2E8F0",
                  background: "#FFFFFF",
                  whiteSpace: "pre-wrap",
                  fontSize: 13.5,
                  lineHeight: 1.6,
                }}
              >
                {selectedReport.description}
              </p>
            </div>

            <div>
              <h4 style={{ margin: "0 0 8px", fontSize: 13.5, color: "#1D356D" }}>
                Attachments ({(selectedReport.attachments || []).length})
              </h4>
              {(selectedReport.attachments || []).length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "#64748B" }}>No attachments uploaded.</p>
              ) : (
                <div className="inst-item-stack">
                  {selectedReport.attachments.map((att) => (
                    <div className="inst-lesson-row" key={att.id}>
                      <div className="inst-lesson-left">
                        <div className="inst-lesson-type-icon">
                          <FileText size={15} />
                        </div>
                        <div>
                          <strong>{att.fileName}</strong>
                          <small>{att.mimeType} · {formatBytes(att.sizeBytes)}</small>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="dash-btn dash-btn-outline dash-btn-sm"
                          onClick={() =>
                            setPreviewAttachment(
                              previewAttachment?.id === att.id
                                ? null
                                : {
                                    id: att.id,
                                    name: att.fileName,
                                    fileType: att.mimeType,
                                    fileUrl: att.fileUrl,
                                    kind: att.mimeType?.startsWith("video/") ? "video" : "document",
                                  }
                            )
                          }
                        >
                          <Eye size={13} /> {previewAttachment?.id === att.id ? "Hide" : "Preview"}
                        </button>
                        <a
                          href={buildDownloadUrl(att)}
                          download={att.fileName}
                          className="dash-btn dash-btn-outline dash-btn-sm"
                        >
                          <Download size={13} /> Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {previewAttachment && (
                <CourseResourcePreview item={previewAttachment} theme="instructor" />
              )}
            </div>

            <div>
              <h4 style={{ margin: "0 0 8px", fontSize: 13.5, color: "#1D356D" }}>
                <MessageSquareText size={14} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
                Super Admin Responses ({(selectedReport.replies || []).length})
              </h4>
              {(selectedReport.replies || []).length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "#64748B" }}>
                  No response from Super Admin yet. You will receive a notification once reviewed.
                </p>
              ) : (
                <div className="inst-item-stack">
                  {selectedReport.replies.map((rep) => (
                    <div
                      key={rep.id}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: "1px solid #DCE3F0",
                        background: "#F8FAFC",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <strong style={{ fontSize: 13, color: "#1D356D" }}>
                          {rep.author?.name || "Super Admin"}
                        </strong>
                        <small style={{ color: "#64748B" }}>{formatDateTime(rep.createdAt)}</small>
                      </div>
                      <p style={{ margin: 0, fontSize: 13.5, whiteSpace: "pre-wrap" }}>{rep.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* STANDALONE DRAFT ATTACHMENT PREVIEW MODAL */}
      <Modal
        open={Boolean(previewAttachment) && !selectedReport}
        onClose={() => setPreviewAttachment(null)}
        title={previewAttachment?.name || "Attachment Preview"}
        width={780}
      >
        <CourseResourcePreview item={previewAttachment} theme="instructor" />
      </Modal>
    </div>
  );
}
