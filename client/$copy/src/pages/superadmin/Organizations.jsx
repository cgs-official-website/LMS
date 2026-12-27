import { useEffect, useState } from "react";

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
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d={paths[name]} /></svg>
);

const categories = ["Engineering", "Medical", "Arts & Science", "Management", "Other"];

// [key, label, icon, placeholder, type]
const sections = {
  "Institution Details": [
    ["name", "College Name *", "building", "e.g. Oxford University"],
    ["shortName", "Short / Abbreviated Name", "building", "e.g. OCS"],
    ["email", "Official Email *", "mail", "contact@oxford.edu", "email"],
    ["phone", "Official Phone (10 Digits)", "phone", "9876543210", "tel"],
    ["category", "College Category", "building", "", categories],
    ["year", "Established Year", "calendar", "2005"],
    ["university", "Affiliated University", "building", "e.g. Anna University"],
    ["website", "Website URL", "pin", "https://college.edu", "url"],
  ],
  "Credentials & Identifiers": [
    ["aicte", "AICTE Number", "hash", "AICTE number"],
    ["ugc", "UGC Recognition", "hash", "e.g. 2(f), 12(B)"],
    ["affiliation", "Affiliation Code", "hash", "Affiliation code"],
    ["gstin", "GSTIN", "hash", "15 characters"],
  ],
  "Location & Address": [
    ["street", "Street Address", "pin", "Street address"],
    ["city", "City", "pin", "City"],
    ["district", "District", "pin", "District"],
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
  ["name", "email", "adminName", "adminEmail"].forEach((k) => { if (!d[k]?.trim()) e[k] = "This field is required"; });
  ["email", "adminEmail"].forEach((k) => { if (d[k] && !emailRe.test(d[k])) e[k] = "Enter a valid email"; });
  if (d.phone && !/^\d{10}$/.test(d.phone)) e.phone = "Enter exactly 10 digits";
  if (d.year && !(/^\d{4}$/.test(d.year) && d.year >= 1800 && d.year <= new Date().getFullYear())) e.year = "Enter a valid year";
  if (d.website && !/^https?:\/\/\S+\.\S+$/.test(d.website)) e.website = "Start with http:// or https://";
  if (d.gstin && d.gstin.length !== 15) e.gstin = "GSTIN has 15 characters";
  if (d.pincode && !/^\d{6}$/.test(d.pincode)) e.pincode = "Enter a 6-digit pincode";
  if ((isNew || d.password) && (d.password || "").length < 8) e.password = "Use at least 8 characters";
  return e;
}

const sample = [
  ["Green Valley College", "admin@greenvalley.edu", "Arts & Science", "Active", "2026-08-14"],
  ["Sunrise Engineering College", "office@sunrise.edu", "Engineering", "Pending", "2026-12-02"],
  ["Hill View Medical College", "info@hillview.edu", "Medical", "Suspended", "2026-05-21"],
].map(([name, email, category, status, joined], i) => ({
  id: i + 1, code: `CLG-00${i + 1}`, name, email, category, status, joined,
  country: "India", adminName: "College Admin", adminEmail: email,
}));

function CollegeModal({ college, readOnly, onClose, onSave }) {
  const isNew = !college.id;
  const [data, setData] = useState(college);
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const set = (k, v) => setData((d) => ({ ...d, [k]: v }));
  const logo = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2e6) {
      setErrors({ ...errors, logo: "Choose an image under 2 MB" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { set("logo", reader.result); setErrors((x) => ({ ...x, logo: "" })); };
    reader.readAsDataURL(file);
  };
  const submit = (e) => {
    e.preventDefault();
    const found = validate(data, isNew);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(first)?.focus();
    const { password, ...safe } = data; // never keep the password in the list
    onSave(safe);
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
            {Object.entries(sections).map(([title, fields]) => (
              <section key={title}>
                <h4>{title}</h4>
                <div className="grid">
                  {fields.filter(([k]) => !(readOnly && k === "password")).map(([k, label, icon, hint, type = "text"]) => (
                    <label key={k} htmlFor={k}>{label}
                      <span className="field">
                        <Icon name={icon} />
                        {Array.isArray(type) ? (
                          <select id={k} disabled={readOnly} value={data[k] || ""} onChange={(e) => set(k, e.target.value)}>
                            <option value="">Select category</option>
                            {type.map((o) => <option key={o}>{o}</option>)}
                          </select>
                        ) : (
                          <input id={k} autoFocus={k === "name"} disabled={readOnly} placeholder={hint}
                            type={k === "password" && show ? "text" : type}
                            autoComplete={k === "password" ? "new-password" : "off"}
                            value={data[k] || ""} onChange={(e) => set(k, e.target.value)} />
                        )}
                        {k === "password" && <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>}
                      </span>
                      {errors[k] && <small>{errors[k]}</small>}
                    </label>
                  ))}
                </div>
                {title === "Institution Details" && (
                  <p>
                    <label>College Logo {!readOnly && <input type="file" accept="image/*" onChange={logo} />}</label>
                    {data.logo && <img src={data.logo} alt="College logo preview" />}
                    {errors.logo && <small>{errors.logo}</small>}
                  </p>
                )}
              </section>
            ))}
          </div>
          <div className="foot">
            <button type="button" onClick={onClose}>{readOnly ? "Close" : "Cancel"}</button>
            {!readOnly && <button className="green">{isNew ? "Onboard Institution" : "Save Changes"}</button>}
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Organizations() {
  const [rows, setRows] = useState(sample);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [modal, setModal] = useState(null); // { college, readOnly }

  const count = (s) => rows.filter((r) => r.status === s).length;
  const stats = [
    ["Total Colleges", rows.length, ""], ["Active Colleges", count("Active"), "blue"],
    ["Pending Approval", count("Pending"), "amber"], ["Suspended Colleges", count("Suspended"), "red"],
  ];
  const shown = rows.filter((r) =>
    `${r.name} ${r.email} ${r.code}`.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!status || r.status === status) && (!category || r.category === category));

  const save = (d) => {
    setRows((list) => d.id
      ? list.map((r) => (r.id === d.id ? d : r))
      : [{ ...d, id: Date.now(), code: `CLG-${String(Date.now()).slice(-5)}`, status: "Pending", joined: new Date().toLocaleDateString("en-CA") }, ...list]);
    setModal(null);
  };
  const toggle = (id) => setRows(rows.map((r) => (r.id === id ? { ...r, status: r.status === "Active" ? "Suspended" : "Active" } : r)));
  const remove = (r) => window.confirm(`Delete ${r.name}?`) && setRows(rows.filter((x) => x.id !== r.id));

  return (
    <div className="org">
      <div className="top">
        <div><h1>Colleges Directory</h1><p>Manage all institutions on the platform.</p></div>
        <button className="green" onClick={() => setModal({ college: {} })}>Onboard New College</button>
      </div>

      <div className="stats">
        {stats.map(([label, value, color]) => (
          <div className="card stat" key={label}>
            <div>{label}<b>{value}</b></div>
            <span className={`ico ${color}`}><Icon name="building" /></span>
          </div>
        ))}
      </div>

      <div className="card filters">
        <input aria-label="Search colleges" placeholder="Search by name, email or code..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option><option>Active</option><option>Pending</option><option>Suspended</option>
        </select>
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="card">
        <table>
          <thead><tr>{["College Name", "Email", "Code", "Status", "Joined Date", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td><b>{r.name}</b></td><td>{r.email}</td><td>{r.code}</td>
                <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                <td>{r.joined}</td>
                <td>
                  <button onClick={() => setModal({ college: r, readOnly: true })}>View</button>
                  <button onClick={() => setModal({ college: r })}>Edit</button>
                  <button onClick={() => toggle(r.id)}>{r.status === "Active" ? "Suspend" : "Activate"}</button>
                  <button className="danger" onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan="6">No colleges found.</td></tr>}
          </tbody>
        </table>
      </div>

      {modal && <CollegeModal {...modal} onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}
