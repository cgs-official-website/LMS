import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Code2,
  Eye,
  History,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import api from "../../services/api";

const VARIABLES = [
  "{{name}}",
  "{{email}}",
  "{{role}}",
  "{{collegeName}}",
  "{{loginDate}}",
  "{{loginTime}}",
];

const ROLE_OPTIONS = [
  { value: "", label: "Default (All Roles Fallback)" },
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "INSTITUTION_ADMIN", label: "Institution Admin" },
  { value: "INSTRUCTOR", label: "Instructor" },
  { value: "TEACHER", label: "Teacher" },
  { value: "STUDENT", label: "Student" },
  { value: "INDIVIDUAL_LEARNER", label: "Individual Learner" },
  { value: "SUPPORT_ADMIN", label: "Support Admin" },
];

const ROLE_LABELS = Object.fromEntries(ROLE_OPTIONS.map((r) => [r.value, r.label]));

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
      })
    : "–";

const formatDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "–";

function TemplateModal({ template, onClose, onSave }) {
  const isNew = !template?.id;
  const [name, setName] = useState(template?.name || "");
  const [targetRole, setTargetRole] = useState(template?.targetRole || "");
  const [status, setStatus] = useState(template?.status || "ACTIVE");
  const [subject, setSubject] = useState(template?.subject || "");
  const [htmlContent, setHtmlContent] = useState(
    template?.htmlContent ||
      `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;">\n  <h2>Hello {{name}},</h2>\n  <p>You signed into <strong>{{collegeName}}</strong> as <strong>{{role}}</strong> ({{email}}) on {{loginDate}} at {{loginTime}}.</p>\n</div>`
  );
  const [viewMode, setViewMode] = useState("code");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const insertVar = (token) => {
    setHtmlContent((prev) => `${prev}${prev && !prev.endsWith(" ") && !prev.endsWith("\n") ? " " : ""}${token}`);
  };

  const previewHtml = useMemo(() => {
    const sample = {
      "{{name}}": "Aarav Sharma",
      "{{email}}": "aarav@unifiedlms.edu",
      "{{role}}": ROLE_LABELS[targetRole] || "Student",
      "{{collegeName}}": "Green Valley College",
      "{{loginDate}}": "21 Dec 2026",
      "{{loginTime}}": "10:15:30 AM",
    };
    let out = htmlContent;
    for (const [k, v] of Object.entries(sample)) out = out.replaceAll(k, v);
    return out;
  }, [htmlContent, targetRole]);

  const submit = async (e) => {
    e.preventDefault();
    const f = {};
    if (name.trim().length < 2) f.name = "Template name must be at least 2 characters.";
    if (subject.trim().length < 3) f.subject = "Subject must be at least 3 characters.";
    if (htmlContent.trim().length < 10) f.htmlContent = "HTML content must be at least 10 characters.";
    setErrors(f);
    if (Object.keys(f).length) return;

    setSaving(true);
    try {
      await onSave({
        id: template?.id,
        name: name.trim(),
        targetRole: targetRole || null,
        status,
        subject: subject.trim(),
        htmlContent: htmlContent.trim(),
      });
    } catch (err) {
      setErrors({ form: err.response?.data?.message || err.message || "Failed to save email template." });
      setSaving(false);
    }
  };

  return (
    <div className="et-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="et-modal" role="dialog" aria-modal="true" aria-label={isNew ? "Add Template" : "Edit Template"}>
        <div className="et-head">
          <h2>{isNew ? "Add Email Template" : `Edit Template`}</h2>
          <button type="button" className="et-close" aria-label="Close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={submit} noValidate>
          <div className="et-body">
            {errors.form && (
              <p className="et-err" role="alert" style={{ marginBottom: 12 }}>
                {errors.form}
              </p>
            )}

            <div className="et-form-grid">
              <label htmlFor="et-name">
                Template Name *
                <input
                  id="et-name"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Student Login Notification"
                />
                {errors.name && <span className="et-err">{errors.name}</span>}
              </label>

              <label htmlFor="et-status">
                Status *
                <select id="et-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </label>

              <label htmlFor="et-role">
                Target User Role (for login notifications)
                <select id="et-role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)}>
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value || "default"} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="et-subject">
                Subject *
                <input
                  id="et-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Welcome to {{collegeName}} – {{loginDate}}"
                />
                {errors.subject && <span className="et-err">{errors.subject}</span>}
              </label>
            </div>

            <div className="et-vars-bar">
              <span>Dynamic variables (click to insert):</span>
              <div className="et-vars-list">
                {VARIABLES.map((v) => (
                  <button key={v} type="button" className="et-var-chip" onClick={() => insertVar(v)}>
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="et-editor-head">
              <label htmlFor="et-html">HTML Content *</label>
              <div className="et-view-switch">
                <button
                  type="button"
                  className={viewMode === "code" ? "active" : ""}
                  onClick={() => setViewMode("code")}
                >
                  <Code2 size={14} /> HTML
                </button>
                <button
                  type="button"
                  className={viewMode === "preview" ? "active" : ""}
                  onClick={() => setViewMode("preview")}
                >
                  <Eye size={14} /> Preview
                </button>
              </div>
            </div>

            {viewMode === "code" ? (
              <textarea
                id="et-html"
                rows="10"
                className="et-code-area"
                value={htmlContent}
                onChange={(e) => setHtmlContent(e.target.value)}
              />
            ) : (
              <div className="et-preview-box" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            )}
            {errors.htmlContent && <span className="et-err">{errors.htmlContent}</span>}
          </div>

          <div className="et-mfoot">
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit" className="et-primary" disabled={saving}>
              {saving ? "Saving..." : isNew ? "Save Template" : "Update Template"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EmailTemplates() {
  const [view, setView] = useState("templates");
  const [templates, setTemplates] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [q, setQ] = useState("");
  const [modalTemplate, setModalTemplate] = useState(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [tplRes, logRes] = await Promise.all([
        api.get("/superadmin/email-templates", { params: { limit: 100 } }),
        api.get("/superadmin/email-templates/logs", { params: { limit: 50 } }),
      ]);
      setTemplates(tplRes.data?.data || []);
      setLogs(logRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load email templates.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTemplates = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return templates;
    return templates.filter((t) =>
      `${t.name} ${t.subject} ${t.targetRole || ""}`.toLowerCase().includes(query)
    );
  }, [templates, q]);

  const filteredLogs = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return logs;
    return logs.filter((l) =>
      `${l.recipientEmail} ${l.subject} ${l.template?.name || ""}`.toLowerCase().includes(query)
    );
  }, [logs, q]);

  const saveTemplate = async (payload) => {
    if (payload.id) {
      await api.put(`/superadmin/email-templates/${payload.id}`, payload);
      notify(`Updated template "${payload.name}".`);
    } else {
      await api.post("/superadmin/email-templates", payload);
      notify(`Created template "${payload.name}".`);
    }
    setModalTemplate(null);
    await loadData();
  };

  const handleDelete = async (tpl) => {
    if (!window.confirm(`Delete email template "${tpl.name}"?`)) return;
    setError("");
    try {
      await api.delete(`/superadmin/email-templates/${tpl.id}`);
      notify(`Deleted template "${tpl.name}".`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to delete template.");
    }
  };

  return (
    <div className="et">
      <div className="et-top">
        <div>
          <h1>Email Templates</h1>
          <p className="et-sub">Manage global email templates across the system.</p>
        </div>
        <div className="et-top-actions">
          <button
            type="button"
            className={`et-ghost${view === "logs" ? " active" : ""}`}
            onClick={() => setView(view === "templates" ? "logs" : "templates")}
          >
            <History size={16} />
            {view === "templates" ? `Delivery Logs (${logs.length})` : "Back to Templates"}
          </button>
          <button type="button" className="et-primary" onClick={() => setModalTemplate({})}>
            <Plus size={16} /> Add Template
          </button>
        </div>
      </div>

      {toast && (
        <div className="et-toast" role="status">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}
      {error && (
        <div className="et-toast" role="alert" style={{ background: "#fef2f2", borderColor: "#fecaca", color: "#b91c1c" }}>
          {error}
        </div>
      )}

      <div className="et-panel">
        <div className="et-search-bar">
          <div className="et-search-input">
            <Search size={16} className="et-search-ico" />
            <input
              type="search"
              aria-label={view === "templates" ? "Search templates" : "Search email logs"}
              placeholder={view === "templates" ? "Search templates..." : "Search delivery logs..."}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>

        <div className="et-scroll">
          {loading && !templates.length ? (
            <div className="et-empty">Loading from PostgreSQL...</div>
          ) : view === "templates" ? (
            <table>
              <thead>
                <tr>
                  <th>Template Name</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Last Modified</th>
                  <th className="et-th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTemplates.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div className="et-name-cell">
                        <span className="et-mail-badge" aria-hidden="true">
                          <Mail size={16} />
                        </span>
                        <div>
                          <b>{t.name}</b>
                          {t.targetRole && (
                            <small>{ROLE_LABELS[t.targetRole] || t.targetRole}</small>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="et-subj" title={t.subject}>
                        {t.subject}
                      </div>
                    </td>
                    <td>
                      <span className={`et-badge ${t.status}`}>
                        {t.status === "ACTIVE" ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="et-nowrap et-date">{formatDate(t.updatedAt)}</td>
                    <td className="et-acts">
                      <button
                        type="button"
                        className="et-act-ico"
                        aria-label={`Edit ${t.name}`}
                        title="Edit template"
                        onClick={() => setModalTemplate(t)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="et-act-ico del"
                        aria-label={`Delete ${t.name}`}
                        title="Delete template"
                        onClick={() => handleDelete(t)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {!filteredTemplates.length && (
                  <tr>
                    <td colSpan={5} className="et-empty-cell">
                      No email templates match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Role</th>
                  <th>Template</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Sent At</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <b>{l.recipientEmail}</b>
                      {l.errorMessage && <small style={{ color: "#dc2626" }}>{l.errorMessage}</small>}
                    </td>
                    <td>{l.recipientRole || "–"}</td>
                    <td>{l.template?.name || "–"}</td>
                    <td>
                      <div className="et-subj" title={l.subject}>{l.subject}</div>
                    </td>
                    <td>
                      <span className={`et-badge ${l.status}`}>
                        {l.status === "SENT" ? "Sent" : "Failed"}
                      </span>
                    </td>
                    <td className="et-nowrap et-date">{formatDateTime(l.sentAt)}</td>
                  </tr>
                ))}
                {!filteredLogs.length && (
                  <tr>
                    <td colSpan={6} className="et-empty-cell">
                      No login email logs recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modalTemplate && (
        <TemplateModal
          key={modalTemplate.id || "new"}
          template={modalTemplate}
          onClose={() => setModalTemplate(null)}
          onSave={saveTemplate}
        />
      )}
    </div>
  );
}
