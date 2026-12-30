import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";

const FIELDS = [
  ["name", "Full Name *"],
  ["email", "Email *", "email"],
  ["phone", "Phone Number *", "tel"],
  ["qualification", "Qualification *"],
  ["specialization", "Specialization *"],
  ["experience", "Experience (years) *", "number"],
];

const STATUS_LABEL = { ACTIVE: "Active", INACTIVE: "Inactive", SUSPENDED: "Suspended" };
const REQ_STATUS_LABEL = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" };

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

function mapInstructor(u) {
  const p = u.teacherProfile || {};
  return {
    id: u.id,
    role: u.role,
    institutionId: p.institutionId || null,
    name: u.name,
    email: u.email,
    phone: u.phone || p.phone || "",
    qualification: p.qualification || "",
    specialization: p.specialization || "",
    experience: p.experienceYears ?? 0,
    status: STATUS_LABEL[u.status] || (u.isActive ? "Active" : "Inactive"),
    activationPending: Boolean(!u.isActive && u.activationExpiresAt),
    applicationStatus: p.applicationStatus || "APPROVED",
    photo: u.photo || p.photo || "",
    courseIds: (u.instructedCourses || []).map((c) => c.id),
    courses: u.instructedCourses || [],
  };
}

const Avatar = ({ i }) => (i.photo ? <img className="av" src={i.photo} alt="" /> : <span className="av">{(i.name || "I")[0]}</span>);

function Modal({ label, title, onClose, children }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="overlay">
      <div className="imodal" role="dialog" aria-modal="true" aria-label={label}>
        <div className="head">
          <h3>{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function InstructorForm({ initial: start, allCourses, others, onClose, onSave }) {
  const isNew = !start.id;
  const [d, setD] = useState({ courseIds: [], ...start });
  const [err, setErr] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const toggle = (id) =>
    set("courseIds", d.courseIds.includes(id) ? d.courseIds.filter((x) => x !== id) : [...d.courseIds, id]);

  const photo = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > 2e6) return setErr({ ...err, photo: "Choose an image under 2 MB" });
    const r = new FileReader();
    r.onload = () => {
      set("photo", r.result);
      setErr((x) => ({ ...x, photo: "" }));
    };
    r.readAsDataURL(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    const f = {};
    FIELDS.forEach(([k]) => {
      if (!String(d[k] ?? "").trim()) f[k] = "Required";
    });
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) f.email = "Enter a valid email";
    else if (others.some((o) => o.email.toLowerCase() === d.email?.trim().toLowerCase())) f.email = "This email is already used";
    if (d.phone && !/^\d{10}$/.test(d.phone)) f.phone = "Enter exactly 10 digits";
    if (d.experience !== "" && d.experience !== undefined && !(Number(d.experience) >= 0 && Number(d.experience) <= 60)) {
      f.experience = "Enter 0 to 60";
    }
    setErr(f);
    const first = Object.keys(f)[0];
    if (first) return document.getElementById(first)?.focus();

    setSaving(true);
    try {
      await onSave({ ...d, name: d.name.trim(), email: d.email.trim(), experienceYears: Number(d.experience) });
    } catch (ex) {
      setErr({ form: ex.response?.data?.message || ex.message || "Failed to save instructor." });
      setSaving(false);
    }
  };

  return (
    <Modal label="Instructor form" title={isNew ? "Add Instructor" : "Edit Instructor"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="body">
          {err.form && <small role="alert" style={{ marginBottom: 10 }}>{err.form}</small>}
          <div className="grid">
            {FIELDS.map(([k, label, type = "text"]) => (
              <label key={k} htmlFor={k}>
                {label}
                <input id={k} type={type} autoFocus={k === "name"} value={d[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
                {err[k] && <small role="alert">{err[k]}</small>}
              </label>
            ))}
            <div className="photo">
              {d.photo ? <img src={d.photo} alt="Profile preview" /> : <span className="av">?</span>}
              <label>
                Profile Photo
                <input type="file" accept="image/*" onChange={photo} />
                {err.photo && <small>{err.photo}</small>}
              </label>
            </div>
          </div>
          <p><b>Assigned Courses</b></p>
          <div className="mods">
            {allCourses.map((c) => (
              <label key={c.id}>
                <input type="checkbox" checked={d.courseIds.includes(c.id)} onChange={() => toggle(c.id)} />
                {c.title}
              </label>
            ))}
            {!allCourses.length && <span style={{ color: "var(--sa-muted)" }}>No courses created yet.</span>}
          </div>
        </div>
        <div className="foot">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="green" disabled={saving}>{saving ? "Saving..." : isNew ? "Add Instructor" : "Save Changes"}</button>
        </div>
      </form>
    </Modal>
  );
}

function Details({ i, onClose }) {
  const courses = i.courses || [];
  return (
    <Modal label="Instructor details" title={i.name} onClose={onClose}>
      <div className="body">
        <p className="who">
          <Avatar i={i} />
          <span className={`badge ${i.status}`}>{i.status}</span>
          <span className="badge" style={{ marginLeft: 8 }}>{i.applicationStatus}</span>
        </p>
        <div className="facts">
          {[
            ["Email", i.email],
            ["Phone", i.phone || "–"],
            ["Qualification", i.qualification || "–"],
            ["Specialization", i.specialization || "–"],
            ["Experience", `${i.experience} years`],
          ].map(([k, v]) => (
            <span key={k}>
              {k}
              <b>{v}</b>
            </span>
          ))}
        </div>
        <h3>Assigned courses ({courses.length})</h3>
        {courses.map((c) => (
          <details key={c.id} open>
            <summary>{c.title} · {c.category?.name || "General"}</summary>
            <p>{c.description}</p>
            <b>Learning resources</b>
            {c.materials?.length ? (
              <ul>
                {c.materials.map((r) => (
                  <li key={r.id}>{r.name} ({r.fileType})</li>
                ))}
              </ul>
            ) : (
              <p>No resources uploaded yet.</p>
            )}
          </details>
        ))}
        {!courses.length && <p>No courses assigned.</p>}
      </div>
      <div className="foot">
        <button onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

function RequestDetailsModal({ reqItem, onClose, onApprove, onOpenReject, onDelete }) {
  const [docUrl, setDocUrl] = useState("");
  const [docError, setDocError] = useState("");
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (docUrl) URL.revokeObjectURL(docUrl);
    };
  }, [docUrl]);

  const loadDocument = async (downloadOnly = false) => {
    setDocError("");
    setLoadingDoc(true);
    try {
      const res = await api.get(`/superadmin/instructors/requests/${reqItem.id}/document`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: reqItem.documentType || "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      if (downloadOnly) {
        const a = document.createElement("a");
        a.href = url;
        a.download = reqItem.documentName || "document";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        if (docUrl) URL.revokeObjectURL(docUrl);
        setDocUrl(url);
      }
    } catch (ex) {
      setDocError(ex.response?.data?.message || ex.message || "Failed to load uploaded document.");
    } finally {
      setLoadingDoc(false);
    }
  };

  const isPdf = String(reqItem.documentType || "").toLowerCase().includes("pdf") || /\.pdf$/i.test(reqItem.documentName || "");
  const isImage = String(reqItem.documentType || "").toLowerCase().startsWith("image/") || /\.(png|jpe?g|gif|webp)$/i.test(reqItem.documentName || "");

  return (
    <Modal label="Instructor request details" title={reqItem.fullName} onClose={onClose}>
      <div className="body">
        <p style={{ marginTop: 0 }}>
          <span className={`badge ${REQ_STATUS_LABEL[reqItem.status] || reqItem.status}`}>
            {REQ_STATUS_LABEL[reqItem.status] || reqItem.status}
          </span>
        </p>

        <div className="facts">
          {[
            ["Full Name", reqItem.fullName],
            ["Email Address", reqItem.email],
            ["Phone Number", reqItem.phone],
            ["Professional Qualification", reqItem.qualification],
            ["Area of Expertise", reqItem.areaOfExpertise],
            ["Teaching Experience", `${reqItem.teachingExperience} years`],
            ["Current Organization", reqItem.currentOrganization],
            ["Submitted Date", reqItem.createdAt ? String(reqItem.createdAt).slice(0, 10) : "–"],
          ].map(([k, v]) => (
            <span key={k}>
              {k}
              <b>{v}</b>
            </span>
          ))}
        </div>

        <h3>Brief Professional Description</h3>
        <p style={{ color: "var(--sa-ink-soft)", lineHeight: 1.6 }}>{reqItem.description}</p>

        <h3>Uploaded Resume / Certificates</h3>
        {reqItem.documentName ? (
          <div className="req-doc-box">
            <div>
              <b>{reqItem.documentName}</b>
              <small style={{ color: "var(--sa-muted)", marginTop: 2 }}>
                {reqItem.documentType || "Document"} · {formatBytes(reqItem.documentSize)}
              </small>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" disabled={loadingDoc} onClick={() => loadDocument(false)}>
                {loadingDoc ? "Loading..." : docUrl ? "Reload Preview" : "Preview"}
              </button>
              <button type="button" disabled={loadingDoc} onClick={() => loadDocument(true)}>
                Download
              </button>
            </div>
          </div>
        ) : (
          <p style={{ color: "var(--sa-muted)" }}>No document uploaded.</p>
        )}

        {docError && <small role="alert">{docError}</small>}

        {docUrl && (
          <div className="req-preview">
            {isImage ? (
              <img src={docUrl} alt={reqItem.documentName} />
            ) : isPdf ? (
              <iframe title={reqItem.documentName} src={docUrl} />
            ) : (
              <p style={{ padding: 12, margin: 0, color: "var(--sa-muted)" }}>
                Use the Download button to open {reqItem.documentName}.
              </p>
            )}
          </div>
        )}

        {reqItem.reviewNote && (
          <div className="sa-alert-err" style={{ marginTop: 14, padding: 12, borderRadius: 12 }}>
            <b>Review Note:</b> {reqItem.reviewNote}
          </div>
        )}
      </div>

      <div className="foot">
        <button type="button" onClick={onClose}>Close</button>
        {reqItem.status === "PENDING" ? (
          <>
            <button type="button" className="danger" onClick={() => onOpenReject(reqItem)}>
              Reject
            </button>
            <button
              type="button"
              className="green"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onApprove(reqItem);
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Approving..." : "Approve"}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="danger"
            onClick={async () => {
              await onDelete(reqItem);
              onClose();
            }}
          >
            Delete Request
          </button>
        )}
      </div>
    </Modal>
  );
}

function RejectRequestModal({ reqItem, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (reason.trim().length < 5) {
      return setErr("Enter a rejection reason (at least 5 characters).");
    }
    setBusy(true);
    setErr("");
    try {
      await onConfirm(reqItem, reason.trim());
      onClose();
    } catch (ex) {
      setErr(ex.response?.data?.message || ex.message || "Failed to reject request.");
      setBusy(false);
    }
  };

  return (
    <Modal label="Reject instructor request" title={`Reject Request — ${reqItem.fullName}`} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="body">
          <p style={{ marginTop: 0, color: "var(--sa-ink-soft)" }}>
            Rejecting this request will update its status to <b>Rejected</b> and email <b>{reqItem.email}</b>.
          </p>
          <label htmlFor="req-reject-reason">
            Rejection Reason *
            <textarea
              id="req-reject-reason"
              rows="4"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setErr("");
              }}
              placeholder="Explain why the request was rejected..."
            />
            {err && <small role="alert">{err}</small>}
          </label>
        </div>
        <div className="foot">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="danger" disabled={busy}>
            {busy ? "Rejecting..." : "Confirm Reject"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Instructors() {
  const [rows, setRows] = useState([]);
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState(null);
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(null);
  const [requestModal, setRequestModal] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 5500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [instRes, reqRes, coursesRes] = await Promise.all([
        api.get("/superadmin/instructors", { params: { limit: 100 } }),
        api.get("/superadmin/instructors/requests"),
        api.get("/superadmin/courses", { params: { limit: 100, scope: "public" } }),
      ]);
      const publicOnly = (instRes.data?.data || [])
        .filter((u) => u.role === "INSTRUCTOR" && !u.teacherProfile?.institutionId)
        .map(mapInstructor);
      setRows(publicOnly);
      setStats(instRes.data?.stats || null);
      setRequests(reqRes.data?.data || []);
      setAllCourses((coursesRes.data?.data || []).filter((c) => !c.institutionId));
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load instructors.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pendingRequestsCount = requests.filter((r) => r.status === "PENDING").length;
  const totalPublicCount = stats?.totalPublicInstructors ?? rows.length;
  const activePublicCount =
    stats?.activePublicInstructors ?? rows.filter((r) => r.status === "Active").length;
  const awaitingSetupCount =
    stats?.pendingActivation ?? rows.filter((r) => r.activationPending).length;

  const approveRequest = async (reqItem) => {
    setError("");
    try {
      const res = await api.patch(`/superadmin/instructors/requests/${reqItem.id}/approve`);
      const createdInst = res.data?.data?.instructor;
      if (createdInst) {
        const mapped = mapInstructor(createdInst);
        setRows((prev) => [mapped, ...prev.filter((r) => r.id !== mapped.id)]);
      }
      if (status === "Active") setStatus("");
      await loadData();
      const result = res.data?.data;
      if (result && result.emailSent === false) {
        setError(
          `${res.data?.message || "Approved, but email delivery failed."}${
            result.emailError ? ` (${result.emailError})` : ""
          }`
        );
      } else {
        showToast(res.data?.message || `${reqItem.fullName} approved and activation email sent.`);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to approve instructor request.");
      throw err;
    }
  };

  const rejectRequest = async (reqItem, reason) => {
    setError("");
    const res = await api.patch(`/superadmin/instructors/requests/${reqItem.id}/reject`, { reason });
    await loadData();
    const result = res.data?.data;
    if (result && result.emailSent === false) {
      setError(
        `${res.data?.message || "Rejected, but email delivery failed."}${
          result.emailError ? ` (${result.emailError})` : ""
        }`
      );
    } else {
      showToast(res.data?.message || `Rejected request from ${reqItem.fullName}.`);
    }
  };

  const deleteRequest = async (reqItem) => {
    if (!window.confirm(`Delete instructor request from ${reqItem.fullName}?`)) return;
    setError("");
    try {
      await api.delete(`/superadmin/instructors/requests/${reqItem.id}`);
      await loadData();
      showToast(`Deleted request from ${reqItem.fullName}.`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to delete instructor request.");
    }
  };

  const downloadRequestDoc = async (reqItem) => {
    setError("");
    try {
      const res = await api.get(`/superadmin/instructors/requests/${reqItem.id}/document`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: reqItem.documentType || "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = reqItem.documentName || "document";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to download uploaded document.");
    }
  };

  const shown = rows.filter(
    (r) =>
      `${r.name} ${r.email} ${r.specialization}`.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!status || r.status === status)
  );

  const save = async (d) => {
    if (d.id) {
      await api.put(`/superadmin/instructors/${d.id}`, d);
    } else {
      await api.post("/superadmin/instructors", d);
    }
    setModal(null);
    await loadData();
  };

  const toggle = async (r) => {
    setError("");
    const nextStatus = r.status === "Active" ? "INACTIVE" : "ACTIVE";
    try {
      await api.patch(`/superadmin/instructors/${r.id}/status`, { status: nextStatus });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to update instructor status.");
    }
  };

  const reviewApp = async (r, appStatus) => {
    setError("");
    let reviewNote = "";
    if (appStatus === "REJECTED") {
      reviewNote = window.prompt(`Enter rejection reason for ${r.name}:`) || "";
      if (reviewNote.trim().length < 5) return;
    }
    try {
      const res = await api.patch(`/superadmin/instructors/${r.id}/application`, { status: appStatus, reviewNote });
      await loadData();
      if (res.data?.data?.emailSent === false) {
        setError(
          `${res.data?.message || "Application reviewed, but email failed."}${
            res.data?.data?.emailError ? ` (${res.data.data.emailError})` : ""
          }`
        );
      } else {
        showToast(res.data?.message || `Instructor application ${appStatus.toLowerCase()}.`);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to review instructor application.");
    }
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete ${r.name}?`)) return;
    setError("");
    try {
      await api.delete(`/superadmin/instructors/${r.id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to delete instructor.");
    }
  };

  const resendActivation = async (r) => {
    setError("");
    try {
      const res = await api.post(`/superadmin/instructors/${r.id}/resend-activation`);
      await loadData();
      if (res.data?.data?.emailSent === false) {
        setError(
          `${res.data?.message || "Failed to resend activation link."}${
            res.data?.data?.emailError ? ` (${res.data.data.emailError})` : ""
          }`
        );
      } else {
        showToast(res.data?.message || `New activation link sent to ${r.email}.`);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to resend activation link.");
    }
  };

  return (
    <div className="inst">
      <h1>Public Instructors</h1>
      <p className="sub">
        Manage public LMS instructors who registered for the public platform (institution teachers are managed in Organizations / Institution Admin).
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 12,
          marginBottom: 18,
        }}
      >
        <div className="card" style={{ margin: 0, padding: "14px 16px" }}>
          <small style={{ color: "var(--sa-muted)", fontWeight: 600 }}>Public Instructors</small>
          <div style={{ fontSize: 24, fontWeight: 800, color: "var(--sa-ink)", marginTop: 4 }}>
            {totalPublicCount}
          </div>
        </div>
        <div className="card" style={{ margin: 0, padding: "14px 16px" }}>
          <small style={{ color: "var(--sa-muted)", fontWeight: 600 }}>Active Accounts</small>
          <div style={{ fontSize: 24, fontWeight: 800, color: "var(--sa-ok-text)", marginTop: 4 }}>
            {activePublicCount}
          </div>
        </div>
        <div className="card" style={{ margin: 0, padding: "14px 16px" }}>
          <small style={{ color: "var(--sa-muted)", fontWeight: 600 }}>Awaiting Password Setup</small>
          <div style={{ fontSize: 24, fontWeight: 800, color: "var(--sa-violet)", marginTop: 4 }}>
            {awaitingSetupCount}
          </div>
        </div>
        <div className="card" style={{ margin: 0, padding: "14px 16px" }}>
          <small style={{ color: "var(--sa-muted)", fontWeight: 600 }}>Pending Requests</small>
          <div style={{ fontSize: 24, fontWeight: 800, color: "var(--sa-warn-text)", marginTop: 4 }}>
            {pendingRequestsCount}
          </div>
        </div>
      </div>

      {toast && (
        <div className="card sa-alert-ok" role="status">
          {toast}
        </div>
      )}

      {error && (
        <div className="card sa-alert-err" role="alert">
          {error}
        </div>
      )}

      <div className="top">
        <h2>Pending Requests ({pendingRequestsCount})</h2>
      </div>
      <div className="card">
        {loading && !requests.length ? (
          <p style={{ color: "var(--sa-muted)" }}>Loading instructor requests...</p>
        ) : (
          <table>
            <thead>
              <tr>
                {[
                  "Applicant",
                  "Qualification & Expertise",
                  "Organization & Exp.",
                  "Document",
                  "Status",
                  "Actions",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {requests.map((reqItem) => (
                <tr key={reqItem.id}>
                  <td>
                    <button
                      type="button"
                      className="link"
                      onClick={() => setRequestModal({ mode: "view", item: reqItem })}
                    >
                      {reqItem.fullName}
                    </button>
                    <small style={{ color: "var(--sa-muted)", marginTop: 2 }}>{reqItem.email} · {reqItem.phone}</small>
                  </td>
                  <td>
                    <b>{reqItem.qualification}</b>
                    <small style={{ color: "var(--sa-muted)", marginTop: 2 }}>{reqItem.areaOfExpertise}</small>
                  </td>
                  <td>
                    <b>{reqItem.currentOrganization}</b>
                    <small style={{ color: "var(--sa-muted)", marginTop: 2 }}>{reqItem.teachingExperience} years experience</small>
                  </td>
                  <td>
                    {reqItem.documentName ? (
                      <button type="button" onClick={() => downloadRequestDoc(reqItem)}>
                        {reqItem.documentName}
                      </button>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td>
                    <span className={`badge ${REQ_STATUS_LABEL[reqItem.status] || reqItem.status}`}>
                      {REQ_STATUS_LABEL[reqItem.status] || reqItem.status}
                    </span>
                  </td>
                  <td>
                    <button type="button" onClick={() => setRequestModal({ mode: "view", item: reqItem })}>
                      View
                    </button>
                    {reqItem.status === "PENDING" ? (
                      <>
                        <button
                          type="button"
                          className="req-approve-btn"
                          onClick={() => approveRequest(reqItem)}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => setRequestModal({ mode: "reject", item: reqItem })}
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <button type="button" className="danger" onClick={() => deleteRequest(reqItem)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!requests.length && (
                <tr>
                  <td colSpan="6">No instructor registration requests submitted yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="top">
        <h2>Public Instructor Management ({rows.length})</h2>
        <button className="green" onClick={() => setModal({ mode: "form", item: {} })}>
          Add Public Instructor
        </button>
      </div>
      <div className="card filters">
        <input aria-label="Search instructors" placeholder="Search by name, email or specialization..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading && !rows.length ? (
          <p style={{ color: "var(--sa-muted)" }}>Loading instructors...</p>
        ) : (
          <table>
            <thead>
              <tr>
                {["Name", "Email", "Specialization", "Courses", "Status", "Actions"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="who">
                      <Avatar i={r} />
                      <button className="link" onClick={() => setModal({ mode: "view", item: r })}>
                        {r.name}
                      </button>
                    </div>
                  </td>
                  <td>{r.email}</td>
                  <td>{r.specialization || "–"}</td>
                  <td>{r.courseIds.length}</td>
                  <td>
                    <span className={`badge ${r.status}`}>{r.status}</span>
                    {r.activationPending && (
                      <small style={{ display: "block", color: "var(--sa-violet)" }}>Awaiting Password Setup</small>
                    )}
                    {r.applicationStatus === "PENDING" && (
                      <small style={{ display: "block", color: "var(--sa-warn-text)" }}>Pending Approval</small>
                    )}
                  </td>
                  <td>
                    <button onClick={() => setModal({ mode: "view", item: r })}>View</button>
                    <button onClick={() => setModal({ mode: "form", item: r })}>Edit</button>
                    {r.applicationStatus === "PENDING" && (
                      <>
                        <button onClick={() => reviewApp(r, "APPROVED")}>Approve</button>
                        <button className="danger" onClick={() => reviewApp(r, "REJECTED")}>Reject</button>
                      </>
                    )}
                    {r.activationPending && (
                      <button type="button" onClick={() => resendActivation(r)}>Resend Link</button>
                    )}
                    <button onClick={() => toggle(r)}>{r.status === "Active" ? "Deactivate" : "Activate"}</button>
                    <button className="danger" onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan="6">No instructors found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {modal?.mode === "form" && (
        <InstructorForm
          initial={modal.item}
          allCourses={allCourses}
          others={rows.filter((r) => r.id !== modal.item.id)}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
      {modal?.mode === "view" && (
        <Details i={rows.find((r) => r.id === modal.item.id) || modal.item} onClose={() => setModal(null)} />
      )}
      {requestModal?.mode === "view" && (
        <RequestDetailsModal
          reqItem={requests.find((r) => r.id === requestModal.item.id) || requestModal.item}
          onClose={() => setRequestModal(null)}
          onApprove={approveRequest}
          onOpenReject={(item) => setRequestModal({ mode: "reject", item })}
          onDelete={deleteRequest}
        />
      )}
      {requestModal?.mode === "reject" && (
        <RejectRequestModal
          reqItem={requestModal.item}
          onClose={() => setRequestModal(null)}
          onConfirm={rejectRequest}
        />
      )}
    </div>
  );
}
