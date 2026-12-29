import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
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

const getStatusClass = (status) =>
  String(status || "open")
    .toLowerCase()
    .replace(/\s+/g, "-");

const getInstitutionId = (user) =>
  user?.institutionAdminProfile?.institutionId ||
  user?.institutionAdminProfile?.institution?.id ||
  user?.institutionId ||
  user?.institution?.id ||
  "";

const getInstitutionName = (user) =>
  user?.institutionAdminProfile?.institution?.name ||
  user?.institution?.name ||
  user?.institutionName ||
  "";

const getAdminName = (user) =>
  user?.name ||
  `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

function readAttachment(file) {
  return new Promise((resolve) => {
    const base = {
      id: `att-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}`,
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
    };

    if (file.size > MAX_INLINE_BYTES) {
      resolve(base);
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const dataUrl =
        typeof reader.result === "string" ? reader.result : "";

      if (
        file.type.startsWith("text/") ||
        /\.(txt|csv|json|log|md)$/i.test(file.name)
      ) {
        const textReader = new FileReader();

        textReader.onload = () => {
          resolve({
            ...base,
            dataUrl,
            sampleText:
              typeof textReader.result === "string"
                ? textReader.result
                : "",
          });
        };

        textReader.onerror = () => {
          resolve({ ...base, dataUrl });
        };

        textReader.readAsText(file);
      } else {
        resolve({ ...base, dataUrl });
      }
    };

    reader.onerror = () => resolve(base);

    reader.readAsDataURL(file);
  });
}

export function InstitutionReports({ initialSection = "CREATE" }) {
  const { user } = useAuth();

  const {
    reports = [],
    loading = false,
    error,
    refreshReports,
    submitReport,
  } = useSupport();

  const institutionId = getInstitutionId(user);
  const institutionName = getInstitutionName(user);
  const adminName = getAdminName(user);
  const adminEmail = user?.email || "";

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

  // Load institution support reports from the backend.
  useEffect(() => {
    if (typeof refreshReports === "function") {
      refreshReports("institution");
    }
  }, [refreshReports]);

  // Display only the logged-in institution's reports.
  const myReports = useMemo(() => {
    if (!institutionId && !institutionName) return [];

    return reports.filter((report) => {
      if (
        report.institutionId &&
        institutionId
      ) {
        return report.institutionId === institutionId;
      }

      return (
        report.institution === institutionName ||
        report.institutionName === institutionName
      );
    });
  }, [reports, institutionId, institutionName]);

  // Report summary.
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

  // Search and status filtering.
  const filteredReports = useMemo(() => {
    return myReports.filter((report) => {
      const searchText = [
        report.id,
        report.reportCode,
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
        "Institution ID is unavailable. Please refresh your profile.";
    }

    if (!institutionName) {
      validationErrors.institutionName =
        "Institution details are unavailable.";
    }

    if (!adminName) {
      validationErrors.adminName =
        "Admin details are unavailable.";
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
        institution: institutionName,
        adminName,
        adminEmail,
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

      if (typeof refreshReports === "function") {
        await refreshReports("institution");
      }
    } catch (submitError) {
      showMessage(
        submitError.response?.data?.message ||
          submitError.message ||
          "Something went wrong while submitting your report.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="institution-support ia-report-subview">

      {/* HEADER */}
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

      {/* TOAST */}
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
        <div className="is-toast error">
          <AlertCircle size={18} />
          <span>
            {typeof error === "string"
              ? error
              : errors.form || "Unable to load support reports."}
          </span>
        </div>
      )}

      {/* SUMMARY */}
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

      {/* MAIN CONTENT */}
      <div className="is-content-grid">

        {/* REPORT FORM */}
        {initialSection === "CREATE" && <section className="is-card is-form-card">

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

              {/* INSTITUTION */}
              <label className="is-field">
                <span>Institution Name *</span>

                <input
                  value={institutionName}
                  readOnly
                  placeholder="Institution details unavailable"
                />

                {errors.institution && (
                  <small className="is-error">
                    {errors.institution}
                  </small>
                )}

                {errors.institutionName && (
                  <small className="is-error">
                    {errors.institutionName}
                  </small>
                )}
              </label>

              {/* ADMIN */}
              <label className="is-field">
                <span>Admin Name *</span>

                <input
                  value={adminName}
                  readOnly
                  placeholder="Admin details unavailable"
                />

                {errors.adminName && (
                  <small className="is-error">
                    {errors.adminName}
                  </small>
                )}
              </label>

              {/* SUBJECT */}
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

              {/* CATEGORY */}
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

              {/* PRIORITY */}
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

              {/* DESCRIPTION */}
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

              {/* ATTACHMENTS */}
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

                {submitting
                  ? "Submitting..."
                  : "Submit Report"}
              </button>
            </div>

          </form>
        </section>}

        {/* REPORT HISTORY */}
        {initialSection === "REPORTS" && <section className="is-card is-history-card">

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

          {/* SEARCH AND FILTER */}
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

          {/* REPORT LIST */}
          <div className="is-report-list">

            {loading && !myReports.length ? (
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

                      <span>{niceDate(report.date || report.createdAt)}</span>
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

        </section>}

      </div>

      {/* REPORT DETAILS MODAL */}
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
                  <strong>
                    {niceDate(
                      selectedReport.date ||
                        selectedReport.createdAt
                    )}
                  </strong>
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

                      <small>
                        {niceDate(reply.date || reply.createdAt)}
                      </small>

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
