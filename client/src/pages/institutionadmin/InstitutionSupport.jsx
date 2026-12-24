import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Lock,
  Paperclip,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { useSupport } from "../../context/SupportContext";
import { PANEL_MODULES } from "../../data/subscriptionCatalog";
import { REPORT_CATEGORIES, REPORT_PRIORITIES } from "../../data/supportData";

const MAX_INLINE_BYTES = 512 * 1024;

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const niceDate = (d) =>
  d
    ? new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "–";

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
        const result = typeof reader.result === "string" ? reader.result : "";
        resolve({ ...base, dataUrl: result });
      };
      reader.onerror = () => resolve(base);
      reader.readAsDataURL(file);
    } else {
      resolve(base);
    }
  });
}

export default function InstitutionSupport() {
  const outlet = useOutletContext() || {};
  const { subscriptionCtx, isModuleEnabled } = outlet;
  const { reports, institutionAdmins, loading, error, refreshReports, submitReport } = useSupport();

  const [selectedInstId, setSelectedInstId] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    refreshReports("institution");
  }, [refreshReports]);

  useEffect(() => {
    if (!selectedInstId && institutionAdmins.length) {
      setSelectedInstId(institutionAdmins[0].institutionId);
    }
  }, [institutionAdmins, selectedInstId]);

  const activeProfile = useMemo(
    () => institutionAdmins.find((a) => a.institutionId === selectedInstId) || institutionAdmins[0] || null,
    [institutionAdmins, selectedInstId]
  );

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const parsed = await Promise.all(files.map(readAttachment));
    setAttachments((prev) => [...prev, ...parsed]);
    e.target.value = "";
  };

  const removeAttachment = (id) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const f = {};
    if (!selectedInstId) f.institutionId = "Select an institution";
    if (subject.trim().length < 5) f.subject = "Enter a report title (at least 5 characters)";
    if (!category) f.category = "Select a report category";
    if (description.trim().length < 15) f.description = "Enter a detailed description (at least 15 characters)";
    setErrors(f);
    if (Object.keys(f).length) return;

    setSubmitting(true);
    try {
      const created = await submitReport({
        institutionId: selectedInstId,
        category,
        subject: subject.trim(),
        description: description.trim(),
        priority,
        attachments,
      });

      setSubject("");
      setCategory("");
      setPriority("Medium");
      setDescription("");
      setAttachments([]);
      setErrors({});
      setToast(`Report ${created.reportCode || created.id} saved to PostgreSQL and sent to Super Admin.`);
      setTimeout(() => setToast(""), 5000);
    } catch (ex) {
      setErrors({ form: ex.response?.data?.message || ex.message || "Failed to submit report." });
    } finally {
      setSubmitting(false);
    }
  };

  const myReports = useMemo(
    () => (selectedInstId ? reports.filter((r) => r.institutionId === selectedInstId) : reports),
    [reports, selectedInstId]
  );

  const hasPlanRecord = subscriptionCtx && subscriptionCtx.status !== "NONE";
  const supportRestricted =
    hasPlanRecord &&
    (!subscriptionCtx.hasActiveSubscription ||
      (subscriptionCtx.enabledModules?.length > 0 &&
        typeof isModuleEnabled === "function" &&
        !isModuleEnabled(subscriptionCtx.enabledModules, "Institution Admin Panel: Help & Support")));

  return (
    <div className="sp">
      <div className="sp-top">
        <div>
          <h1>Institution Workspace &amp; Support</h1>
          <p className="sp-sub">
            View active subscription limits, enabled panel modules, and submit reports to Super Admin.
          </p>
        </div>
        <Link to="/superadmin/support" className="sp-link-btn">
          View in Super Admin Support →
        </Link>
      </div>

      {hasPlanRecord && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>
                Active Plan: {subscriptionCtx.planName} ({subscriptionCtx.status})
              </h2>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                {subscriptionCtx.billingDuration} · {subscriptionCtx.daysRemaining ?? 0} days remaining
                {subscriptionCtx.expiryDate ? ` (Expires ${String(subscriptionCtx.expiryDate).slice(0, 10)})` : ""}
              </p>
            </div>
            <span className="sp-tag">
              ₹{Number(subscriptionCtx.price || 0).toLocaleString("en-IN")}
            </span>
          </div>

          <div className="sa-usage-grid">
            <div className="sa-usage-tile">
              <span>Students Capacity</span>
              <b>{subscriptionCtx.usage?.students ?? 0} / {subscriptionCtx.limits?.students ?? 0}</b>
              <small>{subscriptionCtx.remaining?.students ?? 0} remaining</small>
            </div>
            <div className="sa-usage-tile">
              <span>Teachers Capacity</span>
              <b>{subscriptionCtx.usage?.teachers ?? 0} / {subscriptionCtx.limits?.teachers ?? 0}</b>
              <small>{subscriptionCtx.remaining?.teachers ?? 0} remaining</small>
            </div>
            <div className="sa-usage-tile">
              <span>Courses Capacity</span>
              <b>{subscriptionCtx.usage?.courses ?? 0} / {subscriptionCtx.limits?.courses ?? 0}</b>
              <small>{subscriptionCtx.remaining?.courses ?? 0} remaining</small>
            </div>
            <div className="sa-usage-tile">
              <span>Storage Used</span>
              <b>{subscriptionCtx.usage?.storageGb ?? 0} / {subscriptionCtx.limits?.storageGb ?? 0} GB</b>
              <small>{subscriptionCtx.remaining?.storageGb ?? 0} GB remaining</small>
            </div>
          </div>

          <details style={{ marginTop: 14 }}>
            <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 13.5 }}>
              View Enabled vs Restricted Panel Modules
            </summary>
            <div className="sa-panel-groups" style={{ marginTop: 12 }}>
              {Object.entries(PANEL_MODULES).map(([panel, items]) => (
                <div className="sa-panel-group" key={panel}>
                  <div className="sa-panel-group-head">
                    <strong>{panel}</strong>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                    {items.map((item) => {
                      const scoped = `${panel}: ${item}`;
                      const enabled = isModuleEnabled?.(subscriptionCtx.enabledModules, scoped);
                      return (
                        <span
                          key={scoped}
                          style={{
                            fontSize: 12,
                            padding: "3px 9px",
                            borderRadius: 99,
                            background: enabled ? "#dcfce7" : "#f1f5f9",
                            color: enabled ? "#166534" : "#64748b",
                            fontWeight: 600,
                          }}
                        >
                          {enabled ? "✓" : "🔒"} {item}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </details>
        </div>
      )}

      {supportRestricted && (
        <div className="sp-toast" role="alert" style={{ background: "#fffbeb", borderColor: "#fde68a", color: "#92400e" }}>
          <Lock size={16} />
          Help &amp; Support module is restricted under your current subscription plan ({subscriptionCtx.planName} · {subscriptionCtx.status}).
        </div>
      )}

      {toast && (
        <div className="sp-toast" role="status">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}
      {(error || errors.form) && (
        <div className="sp-toast" role="alert" style={{ background: "#fef2f2", borderColor: "#fecaca", color: "#b91c1c" }}>
          {error || errors.form}
        </div>
      )}

      <div className="sp-inst-grid">
        <form className="sp-card sp-form-card" onSubmit={handleSubmit} noValidate>
          <div className="sp-card-head">
            <div>
              <h2>New Support Report</h2>
              <p>Submitted reports are stored in PostgreSQL and appear immediately in Super Admin Support.</p>
            </div>
          </div>

          <div className="sp-form-grid">
            <label htmlFor="sp-inst">
              Institution Name *
              <select id="sp-inst" value={selectedInstId} onChange={(e) => setSelectedInstId(e.target.value)}>
                {!institutionAdmins.length && <option value="">No institutions found in database</option>}
                {institutionAdmins.map((a) => (
                  <option key={a.institutionId} value={a.institutionId}>
                    {a.institution}
                  </option>
                ))}
              </select>
              {errors.institutionId && <span className="sp-err">{errors.institutionId}</span>}
            </label>

            <label htmlFor="sp-admin">
              Admin Name
              <input id="sp-admin" value={activeProfile?.adminName || ""} readOnly />
            </label>

            <label className="wide" htmlFor="sp-title">
              Report Title / Subject *
              <input
                id="sp-title"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Bulk student CSV import failing for Fall batch"
              />
              {errors.subject && <span className="sp-err">{errors.subject}</span>}
            </label>

            <label htmlFor="sp-cat">
              Category *
              <select id="sp-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Select category</option>
                {REPORT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {errors.category && <span className="sp-err">{errors.category}</span>}
            </label>

            <label htmlFor="sp-prio">
              Priority *
              <select id="sp-prio" value={priority} onChange={(e) => setPriority(e.target.value)}>
                {REPORT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>

            <label className="wide" htmlFor="sp-desc">
              Description *
              <textarea
                id="sp-desc"
                rows="5"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue, affected cohorts/courses, and steps to reproduce..."
              />
              {errors.description && <span className="sp-err">{errors.description}</span>}
            </label>

            <div className="wide">
              <span className="sp-lbl">File Attachments</span>
              <label className="sp-dropzone" htmlFor="sp-files">
                <Upload size={18} />
                <span><b>Click to attach files</b> (screenshots, PDFs, CSVs, logs)</span>
                <input id="sp-files" type="file" multiple onChange={handleFiles} />
              </label>

              {attachments.length > 0 && (
                <ul className="sp-att-list">
                  {attachments.map((att) => (
                    <li key={att.id}>
                      <span className="sp-att-info">
                        <FileText size={15} />
                        <b>{att.name}</b>
                        <small>{formatBytes(att.size)}</small>
                      </span>
                      <button type="button" className="sp-icon-btn" aria-label={`Remove ${att.name}`} onClick={() => removeAttachment(att.id)}>
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="sp-form-foot">
            <button type="submit" className="sp-primary" disabled={submitting}>
              <Send size={15} /> {submitting ? "Submitting..." : "Submit Report to Super Admin"}
            </button>
          </div>
        </form>

        <div className="sp-card sp-table-card">
          <div className="sp-card-head">
            <div>
              <h2>Submitted Reports</h2>
              <p>Track status and Super Admin review notes from PostgreSQL.</p>
            </div>
            <span className="sp-tag">{myReports.length} reports</span>
          </div>

          <div className="sp-scroll">
            {loading && !reports.length ? (
              <div className="sp-empty-cell">Loading submitted reports...</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Report ID</th>
                    <th>Subject</th>
                    <th>Priority</th>
                    <th>Files</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myReports.map((r) => (
                    <tr key={r.id} className="sp-row-click" onClick={() => setSelectedReport(r)}>
                      <td className="sp-nowrap"><b>{r.reportCode || r.id}</b></td>
                      <td>
                        <b>{r.subject}</b>
                        <small>{r.category}</small>
                      </td>
                      <td><span className={`sp-prio ${r.priority}`}>{r.priority}</span></td>
                      <td className="sp-nowrap">
                        <span className="sp-att-count"><Paperclip size={13} /> {r.attachmentCount}</span>
                      </td>
                      <td className="sp-nowrap">{niceDate(r.date)}</td>
                      <td><span className={`sp-badge ${r.status.replace(/\s+/g, "-")}`}>{r.status}</span></td>
                    </tr>
                  ))}
                  {!myReports.length && (
                    <tr>
                      <td colSpan={6} className="sp-empty-cell">No reports submitted yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {selectedReport && (
            <div className="sp-inline-detail">
              <div className="sp-inline-detail-head">
                <strong><AlertCircle size={15} /> {selectedReport.reportCode} — {selectedReport.subject}</strong>
                <button type="button" onClick={() => setSelectedReport(null)}>Close</button>
              </div>
              <p>{selectedReport.description}</p>
              {selectedReport.replies.length > 0 ? (
                <div className="sp-replies">
                  {selectedReport.replies.map((m) => (
                    <div key={m.id} className="sp-reply">
                      <b>{m.author}</b> <small>· {niceDate(m.date)}</small>
                      <p>{m.text}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="sp-muted-note">Waiting for Super Admin review.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
