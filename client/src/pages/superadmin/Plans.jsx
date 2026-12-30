import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";
import {
  calculateInstructorPlanQuote,
  calculateInstitutionPlanQuote,
  DEFAULT_INSTRUCTOR_MODULES,
  INSTITUTION_ADMIN_MODULES,
  INSTITUTION_TYPE_RATES,
} from "../../data/subscriptionCatalog";

const DURATIONS = ["MONTHLY", "QUARTERLY", "ANNUAL", "CUSTOM"];
const PLAN_TYPES = ["INSTITUTION", "INSTRUCTOR"];
const INSTITUTION_TYPES = ["All", ...Object.keys(INSTITUTION_TYPE_RATES)];

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.5l3 3 5-6" />
  </svg>
);
const Pencil = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3" />
  </svg>
);

function EditModal({ plan, others, onClose, onSave }) {
  const isNew = !plan.id;
  const [name, setName] = useState(plan.name || "");
  const [planType, setPlanType] = useState(plan.planType || "INSTITUTION");
  const [institutionType, setInstitutionType] = useState(plan.institutionType || "All");
  const [description, setDescription] = useState(plan.description || "");
  const [billingDuration, setBillingDuration] = useState(plan.billingDuration || "MONTHLY");
  const [durationDays, setDurationDays] = useState(String(plan.durationDays ?? 30));
  const [studentLimit, setStudentLimit] = useState(String(plan.studentLimit ?? 500));
  const [teacherLimit, setTeacherLimit] = useState(String(plan.teacherLimit ?? 50));
  const [storageLimitGb, setStorageLimitGb] = useState(String(plan.storageLimitGb ?? 50));
  const [courseLimit, setCourseLimit] = useState(String(plan.courseLimit ?? (plan.planType === "INSTRUCTOR" ? 10 : 25)));
  const [price, setPrice] = useState(plan.price !== undefined ? String(plan.price) : "");
  const normalizeSelectedModules = (list = []) =>
    (Array.isArray(list) ? list : [])
      .map((m) => (String(m).includes(": ") ? String(m).split(": ").slice(1).join(": ") : String(m)))
      .filter((m, idx, arr) => INSTITUTION_ADMIN_MODULES.includes(m) && arr.indexOf(m) === idx);

  const [modules, setModules] = useState(() => normalizeSelectedModules(plan.modules));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const toggle = (m) => setModules((list) => (list.includes(m) ? list.filter((x) => x !== m) : [...list, m]));

  const toggleAllInstitutionModules = () => {
    const allSelected = INSTITUTION_ADMIN_MODULES.every((m) => modules.includes(m));
    setModules(allSelected ? [] : [...INSTITUTION_ADMIN_MODULES]);
  };

  const applyDurationPreset = (dur) => {
    setBillingDuration(dur);
    if (dur === "MONTHLY") setDurationDays("30");
    else if (dur === "QUARTERLY") setDurationDays("90");
    else if (dur === "ANNUAL") setDurationDays("365");
  };

  const calculateSuggestedPrice = () => {
    const quote =
      planType === "INSTRUCTOR"
        ? calculateInstructorPlanQuote({
            courseLimit: Number(courseLimit) || 10,
            storageLimitGb: Number(storageLimitGb) || 25,
            billingDuration,
            durationDays: Number(durationDays) || 30,
          })
        : calculateInstitutionPlanQuote({
            institutionType: institutionType === "All" ? "College" : institutionType,
            studentLimit: Number(studentLimit) || 500,
            storageLimitGb: Number(storageLimitGb) || 50,
            selectedModules: modules,
            billingDuration,
            durationDays: Number(durationDays) || 30,
          });
    setPrice(String(quote.totalPrice));
  };

  const submit = async (e) => {
    e.preventDefault();
    const n = name.trim();
    const numPrice = Number(price);
    const sLim = Number(studentLimit);
    const tLim = Number(teacherLimit);
    const stLim = Number(storageLimitGb);
    const cLim = Number(courseLimit);
    const dDays = Number(durationDays);
    const found = {};

    if (!n) found.name = "Plan name is required";
    else if (n.length > 50) found.name = "Use 50 characters or fewer";
    else if (others.some((o) => o.name.toLowerCase() === n.toLowerCase())) {
      found.name = "Another plan already uses this name";
    }
    if (price === "" || Number.isNaN(numPrice) || numPrice < 0) found.price = "Enter a valid numeric price (0 or greater)";
    if (!(dDays > 0)) found.durationDays = "Duration days must be > 0";
    if (!(stLim > 0)) found.storageLimitGb = "Storage capacity (GB) must be > 0";
    if (!(cLim > 0)) found.courseLimit = "Course limit must be > 0";
    if (planType === "INSTITUTION") {
      if (!(sLim > 0)) found.studentLimit = "Student limit must be > 0";
      if (!(tLim > 0)) found.teacherLimit = "Teacher limit must be > 0";
      if (!modules.length) found.modules = "Select at least one module";
    }

    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await onSave({
        ...plan,
        name: n,
        planType,
        institutionType: planType === "INSTITUTION" && institutionType !== "All" ? institutionType : null,
        description: description.trim(),
        price: numPrice,
        billingDuration,
        durationDays: dDays,
        studentLimit: Math.max(1, sLim || 1),
        teacherLimit: Math.max(1, tLim || 1),
        storageLimitGb: stLim,
        courseLimit: cLim,
        modules: planType === "INSTRUCTOR" ? [...DEFAULT_INSTRUCTOR_MODULES] : modules,
      });
    } catch (err) {
      setErrors({ form: err.response?.data?.message || err.message || "Failed to save plan." });
      setSaving(false);
    }
  };

  return (
    <div className="overlay">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="edit-title">
        <div className="head">
          <h3 id="edit-title">{isNew ? "Create Subscription Plan" : `Edit ${plan.name}`}</h3>
          <button type="button" className="edit" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} noValidate>
          <div className="body">
            {errors.form && (
              <p role="alert" style={{ color: "var(--sa-err-strong)", marginBottom: 12, fontWeight: 600 }}>
                {errors.form}
              </p>
            )}

            <div className="sa-plan-grid">
              <div className="field">
                <label htmlFor="plan-name">Plan Name *</label>
                <input id="plan-name" type="text" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
                {errors.name && <small role="alert">{errors.name}</small>}
              </div>

              <div className="field">
                <label htmlFor="plan-type">Plan Audience *</label>
                <select id="plan-type" value={planType} onChange={(e) => setPlanType(e.target.value)}>
                  {PLAN_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {planType === "INSTITUTION" && (
                <div className="field">
                  <label htmlFor="plan-inst-type">Institution Type</label>
                  <select id="plan-inst-type" value={institutionType} onChange={(e) => setInstitutionType(e.target.value)}>
                    {INSTITUTION_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="field">
                <label htmlFor="plan-dur">Subscription Duration *</label>
                <select id="plan-dur" value={billingDuration} onChange={(e) => applyDurationPreset(e.target.value)}>
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="plan-days">Subscription Duration (Days) *</label>
                <input id="plan-days" type="number" min="1" value={durationDays} onChange={(e) => setDurationDays(e.target.value)} />
                {errors.durationDays && <small role="alert">{errors.durationDays}</small>}
              </div>

              {planType === "INSTITUTION" && (
                <>
                  <div className="field">
                    <label htmlFor="plan-stu">Student Limit *</label>
                    <input id="plan-stu" type="number" min="1" value={studentLimit} onChange={(e) => setStudentLimit(e.target.value)} />
                    {errors.studentLimit && <small role="alert">{errors.studentLimit}</small>}
                  </div>
                  <div className="field">
                    <label htmlFor="plan-tch">Teacher Limit *</label>
                    <input id="plan-tch" type="number" min="1" value={teacherLimit} onChange={(e) => setTeacherLimit(e.target.value)} />
                    {errors.teacherLimit && <small role="alert">{errors.teacherLimit}</small>}
                  </div>
                </>
              )}

              <div className="field">
                <label htmlFor="plan-storage">Storage Capacity (GB) *</label>
                <input id="plan-storage" type="number" min="1" value={storageLimitGb} onChange={(e) => setStorageLimitGb(e.target.value)} />
                {errors.storageLimitGb && <small role="alert">{errors.storageLimitGb}</small>}
              </div>

              <div className="field">
                <label htmlFor="plan-courses">
                  {planType === "INSTRUCTOR" ? "Maximum Number of Courses *" : "Course Limit *"}
                </label>
                <input id="plan-courses" type="number" min="1" value={courseLimit} onChange={(e) => setCourseLimit(e.target.value)} />
                {errors.courseLimit && <small role="alert">{errors.courseLimit}</small>}
              </div>

              <div className="field">
                <label htmlFor="plan-price">Price (₹) *</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input id="plan-price" type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} />
                  <button type="button" onClick={calculateSuggestedPrice} style={{ whiteSpace: "nowrap" }}>
                    Auto Price
                  </button>
                </div>
                {errors.price && <small role="alert">{errors.price}</small>}
              </div>

              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label htmlFor="plan-desc">Description</label>
                <input id="plan-desc" type="text" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </div>

            {planType === "INSTRUCTOR" && (
              <fieldset className="field" style={{ marginTop: 8 }}>
                <legend>Default Instructor Modules (Included in Every Plan)</legend>
                <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "var(--sa-muted)" }}>
                  All {DEFAULT_INSTRUCTOR_MODULES.length} teaching modules are automatically enabled for every instructor regardless of plan tier. Only maximum courses, storage capacity, and subscription duration differ between plans.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {DEFAULT_INSTRUCTOR_MODULES.map((mod) => (
                    <span
                      key={mod}
                      className="sa-chip-violet"
                      style={{
                        fontSize: 12,
                        padding: "4px 10px",
                        borderRadius: 999,
                        fontWeight: 600,
                      }}
                    >
                      {mod}
                    </span>
                  ))}
                </div>
              </fieldset>
            )}

            {planType === "INSTITUTION" && (
              <fieldset className="field" style={{ marginTop: 8 }}>
                <legend>Institution Admin Modules ({modules.length}/{INSTITUTION_ADMIN_MODULES.length} selected)</legend>
                <div className="sa-panel-groups">
                  <div className="sa-panel-group">
                    <div className="sa-panel-group-head">
                      <strong>Institution Admin Modules ({modules.length}/{INSTITUTION_ADMIN_MODULES.length})</strong>
                      <button type="button" onClick={toggleAllInstitutionModules}>
                        {modules.length === INSTITUTION_ADMIN_MODULES.length ? "Clear All" : "Select All"}
                      </button>
                    </div>
                    <div className="mods">
                      {INSTITUTION_ADMIN_MODULES.map((mod) => (
                        <label key={mod}>
                          <input
                            type="checkbox"
                            checked={modules.includes(mod)}
                            onChange={() => toggle(mod)}
                          />
                          {mod}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                {errors.modules && <small role="alert">{errors.modules}</small>}
              </fieldset>
            )}
          </div>
          <div className="foot">
            <button type="button" onClick={onClose}>Cancel</button>
            <button className="green" disabled={saving}>{saving ? "Saving..." : isNew ? "Create Plan" : "Save Changes"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Plans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const plansRes = await api.get("/superadmin/plans", { params: { limit: 100 } });
      setPlans(plansRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load subscription plans.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const save = async (updated) => {
    const payload = {
      name: updated.name,
      planType: updated.planType || "INSTITUTION",
      institutionType: updated.institutionType,
      description: updated.description,
      price: updated.price,
      billingDuration: updated.billingDuration,
      durationDays: updated.durationDays,
      studentLimit: updated.studentLimit,
      teacherLimit: updated.teacherLimit,
      storageLimitGb: updated.storageLimitGb,
      courseLimit: updated.courseLimit,
      modules: updated.modules,
    };
    if (updated.id) {
      await api.put(`/superadmin/plans/${updated.id}`, payload);
    } else {
      await api.post("/superadmin/plans", payload);
    }
    setEditing(null);
    await loadPlans();
  };

  const toggleStatus = async (p) => {
    setError("");
    try {
      await api.patch(`/superadmin/plans/${p.id}/status`, { isActive: !p.isActive });
      await loadPlans();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to update plan status.");
    }
  };

  const removePlan = async (p) => {
    if (!window.confirm(`Delete plan ${p.name}?`)) return;
    setError("");
    try {
      await api.delete(`/superadmin/plans/${p.id}`);
      await loadPlans();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to delete plan.");
    }
  };

  return (
    <div className="plans">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1>Subscription Plans</h1>
          <p>Configure Institution &amp; Instructor plans, pricing, storage, course/student limits, and panel module access.</p>
        </div>
        <button className="primary" onClick={() => setEditing({ modules: [...INSTITUTION_ADMIN_MODULES] })}>
          + Create Plan
        </button>
      </div>

      {error && (
        <div className="card sa-alert-err" role="alert">
          {error}
        </div>
      )}

      {loading && !plans.length ? (
        <p style={{ color: "var(--sa-muted)" }}>Loading subscription plans...</p>
      ) : (
        <div className="cards">
          {plans.map((p) => {
            const status = p.isActive ? "ACTIVE" : "INACTIVE";
            const subscribers =
              p.planType === "INSTRUCTOR"
                ? p._count?.instructorSubscriptions ?? 0
                : p._count?.subscriptions ?? 0;
            return (
              <article className="card plan" key={p.id}>
                <div className="row1">
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className={`badge ${status}`}>{status}</span>
                    <span className="badge sa-chip-violet">{p.planType || "INSTITUTION"}</span>
                    {p.institutionType && (
                      <span className="badge sa-chip-info">{p.institutionType}</span>
                    )}
                  </div>
                  <div>
                    <button className="edit" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}>
                      <Pencil />
                    </button>
                  </div>
                </div>
                <h2>{p.name}</h2>
                <p className="price">
                  <b>₹{Number(p.price || 0).toLocaleString("en-IN")}</b> / {p.billingDuration?.toLowerCase() || "month"}
                </p>
                {p.description && <p style={{ fontSize: 13, marginBottom: 10 }}>{p.description}</p>}
                <p style={{ fontSize: 12, marginBottom: 10 }}>
                  {p.planType === "INSTRUCTOR"
                    ? `Max ${p.courseLimit ?? 10} courses · ${p.storageLimitGb ?? 25} GB storage · ${p.durationDays} days · ${subscribers} subscribers`
                    : `${p.studentLimit} students · ${p.teacherLimit} teachers · ${p.storageLimitGb ?? 50} GB · ${p.courseLimit ?? 25} courses · ${subscribers} subscribers`}
                </p>
                <ul>
                  {(p.planType === "INSTRUCTOR" ? DEFAULT_INSTRUCTOR_MODULES : p.modules || []).map((m) => (
                    <li key={m}>
                      <Check />
                      {String(m).includes(": ") ? String(m).split(": ").slice(1).join(": ") : m}
                    </li>
                  ))}
                  {p.planType !== "INSTRUCTOR" && !(p.modules || []).length && <li>No modules selected</li>}
                </ul>
                <button className={`toggle ${p.isActive ? "off" : "on"}`} onClick={() => toggleStatus(p)}>
                  {p.isActive ? "Mark as Inactive" : "Mark as Active"}
                </button>
                <button className="danger" style={{ marginTop: 8, width: "100%" }} onClick={() => removePlan(p)}>
                  Delete Plan
                </button>
              </article>
            );
          })}
          {!plans.length && <div className="card">No subscription plans created yet. Click "+ Create Plan" to add one.</div>}
        </div>
      )}

      {editing && (
        <EditModal
          key={editing.id || "new"}
          plan={editing}
          others={plans.filter((p) => p.id !== editing.id)}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
    </div>
  );
}
