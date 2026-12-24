import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";

const paths = {
  building: "M4 21V4h10v17M14 10h6v11M2 21h20M8 8h2M8 12h2M8 16h2",
  mail: "M3 5h18v14H3zM3 7l9 6 9-6",
  phone: "M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4c0 1-1 2-2 2A17 17 0 0 1 3 5c0-1 1-2 2-2",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  hash: "M5 9h15M4 15h15M10 3L8 21M16 3l-2 18",
  pin: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11M12 8v4M10 10h4",
  user: "M4 21a8 8 0 0 1 16 0M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
};
const Icon = ({ name }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
);

const categories = ["Engineering", "Medical", "Arts & Science", "Management", "College", "University", "Other"];

const STATUS_LABEL = {
  ACTIVE: "Active",
  PENDING: "Pending",
  SUSPENDED: "Suspended",
  INACTIVE: "Inactive",
};

const sections = {
  "Institution Details": [
    ["name", "College Name *", "building", "e.g. Oxford University"],
    ["shortName", "Short / Abbreviated Name", "building", "e.g. OCS"],
    ["code", "Institution Code", "hash", "e.g. CLG-001"],
    ["email", "Official Email *", "mail", "contact@oxford.edu", "email"],
    ["phone", "Official Phone (10 Digits)", "phone", "9876543210", "tel"],
    ["category", "College Category", "building", "", categories],
    ["website", "Website URL", "pin", "https://college.edu", "url"],
  ],
  "Location & Address": [
    ["street", "Street Address", "pin", "Street address"],
    ["city", "City", "pin", "City"],
    ["state", "State", "pin", "State"],
    ["country", "Country", "pin", "Country"],
    ["pincode", "Postal Pincode", "pin", "600001"],
  ],
  "Primary Admin Account": [
    ["adminName", "Admin Full Name *", "user", "Full name"],
    ["adminEmail", "Admin Email *", "mail", "admin@college.edu", "email"],
    ["password", "Temporary Password *", "lock", "Minimum 8 characters", "password"],
  ],
};

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function validate(d, isNew) {
  const e = {};
  if (!d.name?.trim()) e.name = "This field is required";
  if (!d.email?.trim()) e.email = "This field is required";
  else if (!emailRe.test(d.email)) e.email = "Enter a valid email";
  if (d.phone && !/^\d{10}$/.test(d.phone)) e.phone = "Enter exactly 10 digits";
  if (d.website && !/^https?:\/\/\S+\.\S+$/.test(d.website)) e.website = "Start with http:// or https://";
  if (d.pincode && !/^\d{6}$/.test(d.pincode)) e.pincode = "Enter a 6-digit pincode";
  if (isNew) {
    if (!d.adminName?.trim()) e.adminName = "This field is required";
    if (!d.adminEmail?.trim()) e.adminEmail = "This field is required";
    else if (!emailRe.test(d.adminEmail)) e.adminEmail = "Enter a valid email";
    if ((d.password || "").length < 8) e.password = "Use at least 8 characters";
  }
  return e;
}

function mapInstitution(org) {
  const primaryAdmin = org.admins?.[0]?.user;
  return {
    id: org.id,
    code: org.code,
    name: org.name,
    shortName: org.shortName || "",
    email: org.email || "",
    phone: org.phone || "",
    category: org.type || "College",
    status: STATUS_LABEL[org.status] || org.status || "Active",
    rawStatus: org.status,
    joined: org.createdAt ? String(org.createdAt).slice(0, 10) : "",
    street: org.address || "",
    city: org.city || "",
    state: org.state || "",
    country: org.country || "India",
    pincode: org.pincode || "",
    website: org.website || "",
    adminName: primaryAdmin?.name || "",
    adminEmail: primaryAdmin?.email || "",
  };
}

function CollegeModal({ college, readOnly, onClose, onSave }) {
  const isNew = !college.id;
  const [data, setData] = useState(college);
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const set = (k, v) => setData((d) => ({ ...d, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(data, isNew);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(first)?.focus();
    setSaving(true);
    try {
      await onSave(data);
    } catch (err) {
      setErrors({ form: err.response?.data?.message || err.message || "Failed to save institution." });
      setSaving(false);
    }
  };

  return (
    <div className="overlay">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="head">
          <span className="ico"><Icon name="building" /></span>
          <h2 id="modal-title">{readOnly ? "College Details" : isNew ? "Onboard New College" : "Edit College"}</h2>
          <button type="button" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} noValidate>
          <div className="body">
            {errors.form && (
              <p role="alert" style={{ color: "#dc2626", marginBottom: 12, fontWeight: 600 }}>
                {errors.form}
              </p>
            )}
            {Object.entries(sections)
              .filter(([title]) => isNew || title !== "Primary Admin Account" || readOnly)
              .map(([title, fields]) => (
                <section key={title}>
                  <h4>{title}</h4>
                  <div className="grid">
                    {fields
                      .filter(([k]) => !((readOnly || !isNew) && k === "password"))
                      .map(([k, label, icon, hint, type = "text"]) => (
                        <label key={k} htmlFor={k}>
                          {label}
                          <span className="field">
                            <Icon name={icon} />
                            {Array.isArray(type) ? (
                              <select id={k} disabled={readOnly} value={data[k] || ""} onChange={(e) => set(k, e.target.value)}>
                                <option value="">Select category</option>
                                {type.map((o) => (
                                  <option key={o}>{o}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                id={k}
                                autoFocus={k === "name"}
                                disabled={readOnly}
                                placeholder={hint}
                                type={k === "password" && show ? "text" : type}
                                autoComplete={k === "password" ? "new-password" : "off"}
                                value={data[k] || ""}
                                onChange={(e) => set(k, e.target.value)}
                              />
                            )}
                            {k === "password" && (
                              <button type="button" onClick={() => setShow(!show)}>
                                {show ? "Hide" : "Show"}
                              </button>
                            )}
                          </span>
                          {errors[k] && <small>{errors[k]}</small>}
                        </label>
                      ))}
                  </div>
                </section>
              ))}
          </div>
          <div className="foot">
            <button type="button" onClick={onClose}>{readOnly ? "Close" : "Cancel"}</button>
            {!readOnly && (
              <button className="green" disabled={saving}>
                {saving ? "Saving..." : isNew ? "Onboard Institution" : "Save Changes"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Organizations() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [modal, setModal] = useState(null);

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/superadmin/organizations", { params: { limit: 100 } });
      setRows((res.data?.data || []).map(mapInstitution));
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load institutions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrganizations();
  }, [loadOrganizations]);

  const openDetails = async (r, readOnly = false) => {
    try {
      const res = await api.get(`/superadmin/organizations/${r.id}`);
      setModal({ college: mapInstitution(res.data?.data), readOnly });
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load institution details.");
    }
  };

  const count = (s) => rows.filter((r) => r.status === s).length;
  const stats = [
    ["Total Colleges", rows.length, ""],
    ["Active Colleges", count("Active"), "blue"],
    ["Pending Approval", count("Pending"), "amber"],
    ["Suspended Colleges", count("Suspended"), "red"],
  ];

  const shown = rows.filter(
    (r) =>
      `${r.name} ${r.email} ${r.code}`.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!status || r.status === status) &&
      (!category || r.category === category)
  );

  const save = async (d) => {
    const payload = {
      name: d.name.trim(),
      shortName: d.shortName?.trim() || null,
      code: d.code?.trim() || undefined,
      email: d.email?.trim() || null,
      phone: d.phone?.trim() || null,
      type: d.category || "College",
      address: d.street?.trim() || null,
      city: d.city?.trim() || null,
      state: d.state?.trim() || null,
      country: d.country?.trim() || "India",
      pincode: d.pincode?.trim() || null,
      website: d.website?.trim() || null,
    };

    if (d.id) {
      await api.put(`/superadmin/organizations/${d.id}`, payload);
    } else {
      await api.post("/superadmin/organizations", {
        ...payload,
        status: "ACTIVE",
        adminName: d.adminName?.trim(),
        adminEmail: d.adminEmail?.trim(),
        password: d.password,
      });
    }
    setModal(null);
    await loadOrganizations();
  };

  const approve = async (r) => {
    setError("");
    try {
      await api.patch(`/superadmin/organizations/${r.id}/approve`);
      await loadOrganizations();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to approve institution.");
    }
  };

  const toggle = async (r) => {
    if (r.status === "Pending") return approve(r);
    setError("");
    const nextStatus = r.status === "Active" ? "SUSPENDED" : "ACTIVE";
    try {
      await api.patch(`/superadmin/organizations/${r.id}/status`, { status: nextStatus });
      await loadOrganizations();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to update institution status.");
    }
  };

  const pendingRows = rows.filter((r) => r.status === "Pending");

  const remove = async (r) => {
    if (!window.confirm(`Delete ${r.name}?`)) return;
    setError("");
    try {
      await api.delete(`/superadmin/organizations/${r.id}`);
      await loadOrganizations();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to delete institution.");
    }
  };

  return (
    <div className="org">
      <div className="top">
        <div>
          <h1>Colleges Directory</h1>
          <p>Manage all institutions on the platform.</p>
        </div>
        <button className="green" onClick={() => setModal({ college: { country: "India" } })}>
          Onboard New College
        </button>
      </div>

      {error && (
        <div className="card" role="alert" style={{ color: "#b91c1c", background: "#fef2f2" }}>
          {error}
        </div>
      )}

      <div className="stats">
        {stats.map(([label, value, color]) => (
          <div className="card stat" key={label}>
            <div>
              {label}
              <b>{value}</b>
            </div>
            <span className={`ico ${color}`}>
              <Icon name="building" />
            </span>
          </div>
        ))}
      </div>

      {pendingRows.length > 0 && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Pending Institution Requests ({pendingRows.length})</h2>
              <p style={{ margin: "2px 0 0", fontSize: 13 }}>
                Review new institution registrations and approve to activate their account and dashboard access.
              </p>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                {["Institution Name", "Admin Contact", "Email", "Code", "Submitted", "Status", "Actions"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pendingRows.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.name}</b> <small style={{ color: "#64748b", display: "block" }}>{r.category}</small></td>
                  <td>{r.adminName ? `${r.adminName} (${r.adminEmail})` : "–"}</td>
                  <td>{r.email || "–"}</td>
                  <td>{r.code}</td>
                  <td>{r.joined}</td>
                  <td><span className="badge Pending">Pending</span></td>
                  <td>
                    <button type="button" className="sa-approve" onClick={() => approve(r)}>Approve</button>
                    <button type="button" onClick={() => openDetails(r, true)}>View</button>
                    <button type="button" className="danger" onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card filters">
        <input aria-label="Search colleges" placeholder="Search by name, email or code..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option>Active</option>
          <option>Pending</option>
          <option>Suspended</option>
        </select>
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="card">
        {loading && !rows.length ? (
          <p style={{ color: "#64748b" }}>Loading institutions...</p>
        ) : (
          <table>
            <thead>
              <tr>
                {["College Name", "Email", "Code", "Status", "Joined Date", "Actions"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.name}</b></td>
                  <td>{r.email || "–"}</td>
                  <td>{r.code}</td>
                  <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                  <td>{r.joined}</td>
                  <td>
                    <button onClick={() => openDetails(r, true)}>View</button>
                    <button onClick={() => openDetails(r, false)}>Edit</button>
                    <button onClick={() => toggle(r)}>
                      {r.status === "Pending" ? "Approve" : r.status === "Active" ? "Suspend" : "Activate"}
                    </button>
                    <button className="danger" onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan="6">No colleges found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {modal && <CollegeModal {...modal} onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}
