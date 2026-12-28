
import { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  MessageSquareText,
  Paperclip,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { useSupport } from "../../context/SupportContext";
import { useAuth } from "../../context/AuthContext";
import { useOutletContext } from "react-router-dom";
import { PANEL_MODULES } from "../../data/subscriptionCatalog";
import {
  REPORT_CATEGORIES,
  REPORT_PRIORITIES,
} from "../../data/supportData";

import "../../styles/institution-support.css";

const MAX_INLINE_BYTES = 512 * 1024;

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const niceDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function readAttachment(file) {
  return new Promise((resolve) => {
    const base = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
    };

    if (file.size <= MAX_INLINE_BYTES) {
      const reader = new FileReader();

      reader.onload = () => {
        const result =
          typeof reader.result === "string" ? reader.result : "";

        resolve({
          ...base,
          dataUrl: result,
        });
      };

      reader.onerror = () => resolve(base);
      reader.readAsDataURL(file);
    } else {
      resolve(base);
    }
  });
}

export default function InstitutionSupport() {
  const { user } = useAuth();

  const outlet = useOutletContext() || {};
  const { subscriptionCtx, isModuleEnabled } = outlet;

  const {
    reports = [],
    institutionAdmins = [],
    loading,
    error,
    submitReport,
  } = useSupport();

  const profileInstitutionId =
    user?.institutionAdminProfile?.institutionId ||
    user?.institutionId ||
    user?.institution?.id ||
    "";

  const [selectedInstId, setSelectedInstId] = useState(
    profileInstitutionId
  );

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState([]);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [toastType, setToastType] = useState("success");

  const [selectedReport, setSelectedReport] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const activeProfile = useMemo(
    () =>
      institutionAdmins.find(
        (admin) => admin.institutionId === selectedInstId
      ) ||
      institutionAdmins.find(
        (admin) => admin.institutionId === profileInstitutionId
      ) ||
      institutionAdmins[0] ||
      null,
    [institutionAdmins, selectedInstId, profileInstitutionId]
  );

  const institutionId =
    selectedInstId ||
    activeProfile?.institutionId ||
    profileInstitutionId;

  const institutionName =
    activeProfile?.institution ||
    user?.institutionAdminProfile?.institution?.name ||
    user?.institution?.name ||
    user?.institutionName ||
    "";

  const adminName =
    activeProfile?.adminName ||
    user?.name ||
    `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

  const adminEmail =
    user?.email || activeProfile?.adminEmail || "";

  const myReports = useMemo(
    () =>
      reports.filter((report) => {
        if (institutionId) {
          return report.institutionId === institutionId;
        }

        return (
          report.institution === institutionName &&
          Boolean(institutionName)
        );
      }),
    [reports, institutionId, institutionName]
  );

  const summary = useMemo(
    () => ({
      total: myReports.length,

      open: myReports.filter(
        (report) =>
          String(report.status).toLowerCase() === "open"
      ).length,

      inProgress: myReports.filter((report) =>
        ["in progress", "in review"].includes(
          String(report.status).toLowerCase()
        )
      ).length,

      resolved: myReports.filter((report) =>
        ["resolved", "closed"].includes(
          String(report.status).toLowerCase()
        )
      ).length,
    }),
    [myReports]
  );

  const filteredReports = useMemo(() => {
    return myReports.filter((report) => {
      const searchText = [
        report.reportCode,
        report.id,
        report.subject,
        report.category,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        search.toLowerCase()
      );

      const matchesStatus =
        statusFilter === "All" ||
        String(report.status).toLowerCase() ===
          statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [myReports, search, statusFilter]);

  const showMessage = (message, type = "success") => {
    setToast(message);
    setToastType(type);

    setTimeout(() => {
      setToast("");
    }, 5000);
  };

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    const parsed = await Promise.all(
      files.map(readAttachment)
    );

    setAttachments((previous) => [
      ...previous,
      ...parsed,
    ]);

    event.target.value = "";
  };

  const removeAttachment = (id) => {
    setAttachments((previous) =>
      previous.filter((attachment) => attachment.id !== id)
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationErrors = {};

    if (!institutionId) {
      validationErrors.institution =
        "Institution details are not available. Please refresh your profile.";
    }

    if (subject.trim().length < 5) {
      validationErrors.subject =
        "Enter a report title with at least 5 characters.";
    }

    if (!category) {
      validationErrors.category =
        "Please select a report category.";
    }

    if (description.trim().length < 15) {
      validationErrors.description =
        "Enter a detailed description with at least 15 characters.";
    }

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length) return;

    try {
      setSubmitting(true);

      const created = await submitReport({
        institutionId,
        category,
        subject: subject.trim(),
        description: description.trim(),
        priority,
        attachments,
      });

      if (!created) {
        throw new Error("Unable to submit your report.");
      }

      setSubject("");
      setCategory("");
      setPriority("Medium");
      setDescription("");
      setAttachments([]);
      setErrors({});

      showMessage(
        `Report ${created.reportCode || created.id} submitted successfully.`
      );
    } catch (submitError) {
      showMessage(
        submitError.response?.data?.message ||
          submitError.message ||
          "Unable to submit your report.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusClass = (status) =>
    String(status || "open")
      .toLowerCase()
      .replace(/\s+/g, "-");

  const hasPlanRecord =
    subscriptionCtx && subscriptionCtx.status !== "NONE";

  const supportRestricted =
    hasPlanRecord &&
    (!subscriptionCtx.hasActiveSubscription ||
      (subscriptionCtx.enabledModules?.length > 0 &&
        typeof isModuleEnabled === "function" &&
        !isModuleEnabled(
          subscriptionCtx.enabledModules,
          "Institution Admin Panel: Help & Support"
        )));

  return (
    <div className="institution-support">
      <div className="is-page-header">
        <div>
          <span className="is-eyebrow">
            INSTITUTION ADMINISTRATION
          </span>

          <h1>Institution Support</h1>

          <p>
            Submit reports, raise institutional concerns and
            track your support requests.
          </p>
        </div>

        <div className="is-header-badge">
          <MessageSquareText size={20} />
          Support Centre
        </div>
      </div>

      {hasPlanRecord && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 14,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>
                Active Plan: {subscriptionCtx.planName} (
                {subscriptionCtx.status})
              </h2>

              <p
                style={{
                  margin: "4px 0 0",
                  color: "#64748b",
                  fontSize: 13,
                }}
              >
                {subscriptionCtx.billingDuration} ·{" "}
                {subscriptionCtx.daysRemaining ?? 0} days remaining
                {subscriptionCtx.expiryDate
                  ? ` (Expires ${String(
                      subscriptionCtx.expiryDate
                    ).slice(0, 10)})`
                  : ""}
              </p>
            </div>

            <span className="sp-tag">
              ₹
              {Number(
                subscriptionCtx.price || 0
              ).toLocaleString("en-IN")}
            </span>
          </div>

          <div className="sa-usage-grid">
            {[
              {
                label: "Students Capacity",
                used: subscriptionCtx.usage?.students,
                limit: subscriptionCtx.limits?.students,
                remaining: subscriptionCtx.remaining?.students,
              },
              {
                label: "Teachers Capacity",
                used: subscriptionCtx.usage?.teachers,
                limit: subscriptionCtx.limits?.teachers,
                remaining: subscriptionCtx.remaining?.teachers,
              },
              {
                label: "Courses Capacity",
                used: subscriptionCtx.usage?.courses,
                limit: subscriptionCtx.limits?.courses,
                remaining: subscriptionCtx.remaining?.courses,
              },
              {
                label: "Storage Used",
                used: subscriptionCtx.usage?.storageGb,
                limit: subscriptionCtx.limits?.storageGb,
                remaining: subscriptionCtx.remaining?.storageGb,
                storage: true,
              },
            ].map((item) => (
              <div className="sa-usage-tile" key={item.label}>
                <span>{item.label}</span>
                <b>
                  {item.used ?? 0} / {item.limit ?? 0}
                  {item.storage ? " GB" : ""}
                </b>
                <small>
                  {item.remaining ?? 0}
                  {item.storage ? " GB" : ""} remaining
                </small>
              </div>
            ))}
          </div>

          <details style={{ marginTop: 14 }}>
            <summary
              style={{
                cursor: "pointer",
                fontWeight: 700,
                fontSize: 13.5,
              }}
            >
              View Enabled vs Restricted Panel Modules
            </summary>

            <div
              className="sa-panel-groups"
              style={{ marginTop: 12 }}
            >
              {Object.entries(PANEL_MODULES).map(
                ([panel, items]) => (
                  <div className="sa-panel-group" key={panel}>
                    <div className="sa-panel-group-head">
                      <strong>{panel}</strong>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 6,
                        marginTop: 6,
                      }}
                    >
                      {items.map((item) => {
                        const scoped = `${panel}: ${item}`;

                        const enabled = isModuleEnabled?.(
                          subscriptionCtx.enabledModules,
                          scoped
                        );

                        return (
                          <span
                            key={scoped}
                            style={{
                              fontSize: 12,
                              padding: "3px 9px",
                              borderRadius: 99,
                              background: enabled
                                ? "#dcfce7"
                                : "#f1f5f9",
                              color: enabled
                                ? "#166534"
                                : "#64748b",
                              fontWeight: 600,
                            }}
                          >
                            {enabled ? "✓" : "🔒"} {item}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </div>
          </details>
        </div>
      )}

      {supportRestricted && (
        <div
          className="sp-toast"
          role="alert"
          style={{
            background: "#fffbeb",
            borderColor: "#fde68a",
            color: "#92400e",
          }}
        >
          <Lock size={16} />
          Help &amp; Support module is restricted under your
          current subscription plan ({subscriptionCtx.planName} ·{" "}
          {subscriptionCtx.status}).
        </div>
      )}

      {toast && (
        <div className={`is-toast ${toastType}`}>
          {toastType === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}

          <span>{toast}</span>

          <button
            type="button"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {(error || errors.form) && (
        <div
          className="sp-toast"
          role="alert"
          style={{
            background: "#fef2f2",
            borderColor: "#fecaca",
            color: "#b91c1c",
          }}
        >
          {error || errors.form}
        </div>
      )}

      <div className="is-summary-grid">
        <div className="is-summary-card">
          <div className="is-summary-icon purple">
            <FileText size={21} />
          </div>
          <div>
            <span>Total Reports</span>
            <h3>{summary.total}</h3>
            <small>Submitted reports</small>
          </div>
        </div>

        <div className="is-summary-card">
          <div className="is-summary-icon orange">
            <Clock size={21} />
          </div>
          <div>
            <span>Open</span>
            <h3>{summary.open}</h3>
            <small>Awaiting review</small>
          </div>
        </div>

        <div className="is-summary-card">
          <div className="is-summary-icon blue">
            <AlertCircle size={21} />
          </div>
          <div>
            <span>In Progress</span>
            <h3>{summary.inProgress}</h3>
            <small>Currently being reviewed</small>
          </div>
        </div>

        <div className="is-summary-card">
          <div className="is-summary-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Resolved</span>
            <h3>{summary.resolved}</h3>
            <small>Completed reports</small>
          </div>
        </div>
      </div>

      <div className="is-content-grid">
        <section className="is-card is-form-card">
          <div className="is-card-heading">
            <div className="is-heading-icon">
              <Send size={19} />
            </div>

            <div>
              <h2>New Support Report</h2>
              <p>
                Complete the form to submit a report to Super Admin.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="is-form-grid">
              <label className="is-field is-full">
                <span>Institution Name *</span>

                <div className="is-input-with-icon">
                  <Building2 size={17} />

                  <input
                    value={institutionName}
                    readOnly
                    placeholder="Institution details unavailable"
                  />
                </div>

                {errors.institution && (
                  <small className="is-error">
                    {errors.institution}
                  </small>
                )}
              </label>

              <label className="is-field is-full">
                <span>Admin Name</span>

                <input
                  value={adminName}
                  readOnly
                  placeholder="Admin details unavailable"
                />
              </label>

              <label className="is-field is-full">
                <span>Report Title / Subject *</span>

                <input
                  value={subject}
                  onChange={(event) =>
                    setSubject(event.target.value)
                  }
                  placeholder="Enter your report title"
                />

                {errors.subject && (
                  <small className="is-error">
                    {errors.subject}
                  </small>
                )}
              </label>

              <label className="is-field">
                <span>Category *</span>

                <select
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value)
                  }
                >
                  <option value="">Select category</option>

                  {REPORT_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                {errors.category && (
                  <small className="is-error">
                    {errors.category}
                  </small>
                )}
              </label>

              <label className="is-field">
                <span>Priority *</span>

                <select
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value)
                  }
                >
                  {REPORT_PRIORITIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="is-field is-full">
                <span>Description *</span>

                <textarea
                  rows="5"
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="Describe the issue, affected users, courses and steps to reproduce..."
                />

                <div className="is-textarea-footer">
                  {errors.description && (
                    <small className="is-error">
                      {errors.description}
                    </small>
                  )}

                  <small>
                    {description.length} characters
                  </small>
                </div>
              </label>

              <div className="is-field is-full">
                <span>File Attachments</span>

                <label
                  className="is-upload-box"
                  htmlFor="is-files"
                >
                  <div className="is-upload-icon">
                    <Upload size={22} />
                  </div>

                  <div>
                    <strong>Click to attach files</strong>
                    <p>
                      Screenshots, PDFs, CSVs and log files
                    </p>
                  </div>

                  <input
                    id="is-files"
                    type="file"
                    multiple
                    onChange={handleFiles}
                  />
                </label>

                {attachments.length > 0 && (
                  <div className="is-attachment-list">
                    {attachments.map((attachment) => (
                      <div
                        className="is-attachment"
                        key={attachment.id}
                      >
                        <FileText size={17} />

                        <div className="is-attachment-info">
                          <strong>{attachment.name}</strong>
                          <small>
                            {formatBytes(attachment.size)}
                          </small>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeAttachment(attachment.id)
                          }
                          aria-label={`Remove ${attachment.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="is-form-footer">
              <span>
                <AlertCircle size={15} />
                Fields marked * are required
              </span>

              <button
                type="submit"
                className="is-submit-btn"
                disabled={submitting || !institutionId}
              >
                <Send size={16} />
                {submitting ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        </section>

        <section className="is-card is-history-card">
          <div className="is-card-heading is-history-heading">
            <div>
              <h2>Submitted Reports</h2>
              <p>
                View your reports and Super Admin responses.
              </p>
            </div>

            <span className="is-report-count">
              {myReports.length} Reports
            </span>
          </div>

          <div className="is-report-toolbar">
            <div className="is-search-box">
              <Search size={17} />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search reports..."
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">All Status</option>
              <option value="Open">Open</option>
              <option value="In Review">In Review</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div className="is-report-list">
            {loading && !reports.length ? (
              <div className="is-empty-state">
                <p>Loading submitted reports...</p>
              </div>
            ) : (
              filteredReports.map((report) => (
                <button
                  type="button"
                  key={report.id}
                  className="is-report-item"
                  onClick={() => setSelectedReport(report)}
                >
                  <div className="is-report-icon">
                    <FileText size={19} />
                  </div>

                  <div className="is-report-main">
                    <div className="is-report-title-row">
                      <strong>{report.subject}</strong>

                      <span
                        className={`is-status ${getStatusClass(
                          report.status
                        )}`}
                      >
                        {report.status}
                      </span>
                    </div>

                    <div className="is-report-meta">
                      <span>
                        {report.reportCode || report.id}
                      </span>
                      <span>{report.category}</span>
                      <span>{niceDate(report.date)}</span>
                    </div>

                    <div className="is-report-bottom">
                      <span
                        className={`is-priority ${String(
                          report.priority
                        ).toLowerCase()}`}
                      >
                        {report.priority} Priority
                      </span>

                      <span className="is-file-count">
                        <Paperclip size={13} />
                        {report.attachmentCount ??
                          report.attachments?.length ??
                          0}{" "}
                        files
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}

            {!loading && !filteredReports.length && (
              <div className="is-empty-state">
                <div>
                  <FileText size={27} />
                </div>

                <h3>
                  {search || statusFilter !== "All"
                    ? "No matching reports"
                    : "No reports submitted yet"}
                </h3>

                <p>
                  {search || statusFilter !== "All"
                    ? "Try changing your search or status filter."
                    : "Your submitted reports will appear here once you submit a report."}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {selectedReport && (
        <div
          className="is-modal-overlay"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="is-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="is-modal-header">
              <div>
                <span>REPORT DETAILS</span>
                <h2>{selectedReport.subject}</h2>
                <small>
                  {selectedReport.reportCode || selectedReport.id}
                </small>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReport(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="is-modal-body">
              <div className="is-detail-grid">
                <div>
                  <span>Category</span>
                  <strong>{selectedReport.category}</strong>
                </div>

                <div>
                  <span>Priority</span>
                  <strong>{selectedReport.priority}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>{selectedReport.status}</strong>
                </div>

                <div>
                  <span>Submitted Date</span>
                  <strong>{niceDate(selectedReport.date)}</strong>
                </div>
              </div>

              <div className="is-detail-description">
                <h3>Description</h3>
                <p>{selectedReport.description}</p>
              </div>

              <div className="is-detail-replies">
                <h3>
                  <MessageSquareText size={17} />
                  Super Admin Responses
                </h3>

                {selectedReport.replies?.length > 0 ? (
                  selectedReport.replies.map((reply) => (
                    <div
                      className="is-reply-item"
                      key={reply.id}
                    >
                      <strong>{reply.author}</strong>
                      <small>{niceDate(reply.date)}</small>
                      <p>{reply.text}</p>
                    </div>
                  ))
                ) : (
                  <div className="is-waiting-note">
                    <Clock size={17} />
                    Waiting for Super Admin review and response.
                  </div>
                )}
              </div>
            </div>

            <div className="is-modal-footer">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
