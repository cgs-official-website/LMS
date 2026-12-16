import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Paperclip,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { useSupport } from "../../context/SupportContext";
import { REPORT_CATEGORIES, REPORT_PRIORITIES } from "../../data/supportData";

const MAX_INLINE_BYTES = 512 * 1024;

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const niceDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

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
        if (file.type.startsWith("text/") || /\.(txt|csv|json|log|md)$/i.test(file.name)) {
          const textReader = new FileReader();
          textReader.onload = () =>
            resolve({
              ...base,
              dataUrl: result,
              sampleText: typeof textReader.result === "string" ? textReader.result : "",
            });
          textReader.onerror = () => resolve({ ...base, dataUrl: result });
          textReader.readAsText(file);
        } else {
          resolve({ ...base, dataUrl: result });
        }
      };
      reader.onerror = () => resolve(base);
      reader.readAsDataURL(file);
    } else {
      resolve({ ...base, objectUrl: URL.createObjectURL(file) });
    }
  });
}

export default function InstitutionSupport() {
  const { reports, institutionAdmins, submitReport } = useSupport();

  const [selectedInst, setSelectedInst] = useState(institutionAdmins[0].institution);
  const activeProfile = useMemo(
    () => institutionAdmins.find((a) => a.institution === selectedInst) || institutionAdmins[0],
    [institutionAdmins, selectedInst]
  );

  const [adminName, setAdminName] = useState(activeProfile.adminName);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);

  const onInstitutionChange = (e) => {
    const inst = e.target.value;
    setSelectedInst(inst);
    const found = institutionAdmins.find((a) => a.institution === inst);
    if (found) setAdminName(found.adminName);
  };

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

  const handleSubmit = (e) => {
    e.preventDefault();
    const f = {};
    if (!adminName.trim()) f.adminName = "Enter the Institution Admin name";
    if (subject.trim().length < 5) f.subject = "Enter a report title (at least 5 characters)";
    if (!category) f.category = "Select a report category";
    if (description.trim().length < 15) f.description = "Enter a detailed description (at least 15 characters)";
    setErrors(f);
    if (Object.keys(f).length) return;

    const created = submitReport({
      institution: selectedInst,
      adminName: adminName.trim(),
      adminEmail: activeProfile.adminEmail,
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
    setToast(`Report ${created.id} submitted to Super Admin.`);
    setTimeout(() => setToast(""), 5000);
  };

  const myReports = useMemo(
    () => reports.filter((r) => r.institution === selectedInst),
    [reports, selectedInst]
  );

  return (
    <div className="sp">
      <div className="sp-top">
        <div>
          <h1>Submit Report to Super Admin</h1>
          <p className="sp-sub">
            Report technical issues, billing queries, course approvals, or compliance requests with supporting files.
          </p>
        </div>
        <Link to="/superadmin/support" className="sp-link-btn">
          View in Super Admin Support →
        </Link>
      </div>

      {toast && (
        <div className="sp-toast" role="status">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}

      <div className="sp-inst-grid">
        <form className="sp-card sp-form-card" onSubmit={handleSubmit} noValidate>
          <div className="sp-card-head">
            <div>
              <h2>New Support Report</h2>
              <p>Submitted reports immediately appear in the Super Admin Received Reports queue.</p>
            </div>
          </div>

          <div className="sp-form-grid">
            <label htmlFor="sp-inst">
              Institution Name *
              <select id="sp-inst" value={selectedInst} onChange={onInstitutionChange}>
                {institutionAdmins.map((a) => (
                  <option key={a.institution} value={a.institution}>
                    {a.institution}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="sp-admin">
              Admin Name *
              <input
                id="sp-admin"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Institution admin full name"
              />
              {errors.adminName && <span className="sp-err">{errors.adminName}</span>}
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
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {errors.category && <span className="sp-err">{errors.category}</span>}
            </label>

            <label htmlFor="sp-prio">
              Priority *
              <select id="sp-prio" value={priority} onChange={(e) => setPriority(e.target.value)}>
                {REPORT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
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
                <span>
                  <b>Click to attach files</b> (screenshots, PDFs, CSVs, logs)
                </span>
                <input
                  id="sp-files"
                  type="file"
                  multiple
                  onChange={handleFiles}
                />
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
                      <button
                        type="button"
                        className="sp-icon-btn"
                        aria-label={`Remove ${att.name}`}
                        onClick={() => removeAttachment(att.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="sp-form-foot">
            <button type="submit" className="sp-primary">
              <Send size={15} /> Submit Report to Super Admin
            </button>
          </div>
        </form>

        <div className="sp-card sp-table-card">
          <div className="sp-card-head">
            <div>
              <h2>Submitted Reports ({selectedInst})</h2>
              <p>Track status and Super Admin review notes for your submissions.</p>
            </div>
            <span className="sp-tag">{myReports.length} reports</span>
          </div>

          <div className="sp-scroll">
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
                  <tr
                    key={r.id}
                    className="sp-row-click"
                    onClick={() => setSelectedReport(r)}
                  >
                    <td className="sp-nowrap">
                      <b>{r.id}</b>
                    </td>
                    <td>
                      <b>{r.subject}</b>
                      <small>{r.category}</small>
                    </td>
                    <td>
                      <span className={`sp-prio ${r.priority}`}>{r.priority}</span>
                    </td>
                    <td className="sp-nowrap">
                      <span className="sp-att-count">
                        <Paperclip size={13} /> {r.attachments.length}
                      </span>
                    </td>
                    <td className="sp-nowrap">{niceDate(r.date)}</td>
                    <td>
                      <span className={`sp-badge ${r.status.replace(/\s+/g, "-")}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {!myReports.length && (
                  <tr>
                    <td colSpan={6} className="sp-empty-cell">
                      No reports submitted yet for {selectedInst}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {selectedReport && (
            <div className="sp-inline-detail">
              <div className="sp-inline-detail-head">
                <strong>
                  <AlertCircle size={15} /> {selectedReport.id} — {selectedReport.subject}
                </strong>
                <button type="button" onClick={() => setSelectedReport(null)}>
                  Close
                </button>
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
