import { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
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
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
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

        if (
          file.type.startsWith("text/") ||
          /\.(txt|csv|json|log|md)$/i.test(file.name)
        ) {
          const textReader = new FileReader();

          textReader.onload = () =>
            resolve({
              ...base,
              dataUrl: result,
              sampleText:
                typeof textReader.result === "string"
                  ? textReader.result
                  : "",
            });

          textReader.onerror = () =>
            resolve({ ...base, dataUrl: result });

          textReader.readAsText(file);
        } else {
          resolve({ ...base, dataUrl: result });
        }
      };

      reader.onerror = () => resolve(base);
      reader.readAsDataURL(file);
    } else {
      resolve({
        ...base,
        objectUrl: URL.createObjectURL(file),
      });
    }
  });
}

export default function InstitutionSupport() {
  const { user } = useAuth();

  const {
    reports = [],
    submitReport,
  } = useSupport();

  // Get the logged-in admin's information.
  const adminName =
    user?.name ||
    `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

  const adminEmail = user?.email || "";

  // Institution details should come from the authenticated user profile.
  const institutionName =
    user?.institutionAdminProfile?.institution?.name ||
    user?.institution?.name ||
    user?.institutionName ||
    "";

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState([]);

  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");
  const [toastType, setToastType] = useState("success");

  const [selectedReport, setSelectedReport] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [submitting, setSubmitting] = useState(false);

  // Only show reports belonging to the logged-in institution.
  const myReports = useMemo(() => {
    if (!institutionName) return [];

    return reports.filter(
      (report) => report.institution === institutionName
    );
  }, [reports, institutionName]);

  // Summary cards.
  const summary = useMemo(() => ({
    total: myReports.length,

    open: myReports.filter(
      (r) => String(r.status).toLowerCase() === "open"
    ).length,

    inProgress: myReports.filter((r) =>
      ["in progress", "in review"].includes(
        String(r.status).toLowerCase()
      )
    ).length,

    resolved: myReports.filter((r) =>
      ["resolved", "closed"].includes(
        String(r.status).toLowerCase()
      )
    ).length,
  }), [myReports]);

  // Search and filter.
  const filteredReports = useMemo(() => {
    return myReports.filter((report) => {
      const searchText = [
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

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);

    if (!files.length) return;

    const parsed = await Promise.all(files.map(readAttachment));

    setAttachments((previous) => [...previous, ...parsed]);

    e.target.value = "";
  };

  const removeAttachment = (id) => {
    setAttachments((previous) =>
      previous.filter((attachment) => attachment.id !== id)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const validationErrors = {};

    if (!institutionName) {
      validationErrors.institution =
        "Institution details are not available. Please refresh your profile.";
    }

    if (!adminName) {
      validationErrors.adminName =
        "Admin details are not available.";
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

      const created = submitReport({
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
        `Report ${created.id} submitted successfully.`
      );
    } catch (error) {
      showMessage(
        error.message || "Something went wrong.",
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

  return (
    <div className="institution-support">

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

      {/* MESSAGE */}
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

              {/* INSTITUTION */}
              <label className="is-field">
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

              {/* ADMIN NAME */}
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
                  onChange={(e) => setSubject(e.target.value)}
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
                  onChange={(e) => setCategory(e.target.value)}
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
                  onChange={(e) => setPriority(e.target.value)}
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
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue, affected users, courses and steps to reproduce..."
                />

                <div className="is-textarea-footer">
                  {errors.description && (
                    <small className="is-error">
                      {errors.description}
                    </small>
                  )}

                  <small>{description.length} characters</small>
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
                disabled={submitting || !institutionName}
              >
                <Send size={16} />
                {submitting ? "Submitting..." : "Submit Report"}
              </button>
            </div>

          </form>
        </section>

        {/* REPORT HISTORY */}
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

          {/* SEARCH */}
          <div className="is-report-toolbar">

            <div className="is-search-box">
              <Search size={17} />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reports..."
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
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

            {filteredReports.map((report) => (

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
                    <span>{report.id}</span>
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
                      {report.attachments?.length || 0} files
                    </span>
                  </div>

                </div>
              </button>

            ))}

            {!filteredReports.length && (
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

      {/* REPORT DETAILS */}
      {selectedReport && (
        <div
          className="is-modal-overlay"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="is-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="is-modal-header">
              <div>
                <span>REPORT DETAILS</span>
                <h2>{selectedReport.subject}</h2>
                <small>{selectedReport.id}</small>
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