import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Building2, CheckCircle2 } from "lucide-react";

import Navbar from "../../components/public/Navbar";
import Footer from "../../components/public/Footer";
import api from "../../services/api";
import "../../styles/public/landing-page.css";

const INSTITUTION_TYPES = ["School", "College", "University", "Training Institution"];

function InstitutionRegisterPage() {
  const [searchParams] = useSearchParams();
  const initialPlanId = searchParams.get("planId") || "";

  const [plans, setPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  const [form, setForm] = useState({
    name: "",
    shortName: "",
    code: "",
    type: "College",
    email: "",
    phone: "",
    website: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    pincode: "",
    planId: initialPlanId,
    adminName: "",
    adminEmail: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoadingPlans(true);
    api
      .get("/public/plans", { params: { planType: "INSTITUTION" } })
      .then((res) => {
        if (!mounted) return;
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setPlans(list);
        if (!initialPlanId && list.length > 0) {
          setForm((prev) => ({ ...prev, planId: prev.planId || list[0].id }));
        }
      })
      .catch(() => {
        if (mounted) setPlans([]);
      })
      .finally(() => {
        if (mounted) setLoadingPlans(false);
      });
    return () => {
      mounted = false;
    };
  }, [initialPlanId]);

  const set = (k) => (e) => {
    setForm((prev) => ({ ...prev, [k]: e.target.value }));
    setErrors((prev) => ({ ...prev, [k]: "" }));
  };

  const selectedPlan = plans.find((p) => p.id === form.planId) || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = "Enter the institution name (min 2 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid institution official email.";
    }
    if (form.phone.trim() && !/^\d{10}$/.test(form.phone.trim())) {
      next.phone = "Enter a 10-digit phone number.";
    }
    if (form.website.trim() && !/^https?:\/\/\S+\.\S+$/.test(form.website.trim())) {
      next.website = "Website URL must start with http:// or https://";
    }
    if (form.pincode.trim() && !/^\d{6}$/.test(form.pincode.trim())) {
      next.pincode = "Enter a valid 6-digit pincode.";
    }
    if (plans.length > 0 && !form.planId) {
      next.planId = "Please select an available subscription plan.";
    }
    if (form.adminName.trim().length < 2) next.adminName = "Enter the primary admin's full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.adminEmail.trim())) {
      next.adminEmail = "Enter a valid admin email address.";
    }
    if (form.password.length < 8) {
      next.password = "Password must be at least 8 characters.";
    }
    if (form.password !== form.confirmPassword) {
      next.confirmPassword = "Passwords do not match.";
    }

    setErrors(next);
    setSubmitError("");
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const res = await api.post("/public/institution-requests", {
        name: form.name.trim(),
        shortName: form.shortName.trim() || null,
        code: form.code.trim() || undefined,
        type: form.type,
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        website: form.website.trim() || null,
        address: form.address.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        country: form.country.trim() || "India",
        pincode: form.pincode.trim() || null,
        planId: form.planId || undefined,
        adminName: form.adminName.trim(),
        adminEmail: form.adminEmail.trim(),
        password: form.password,
      });
      setSubmittedRecord(res.data?.data || { name: form.name.trim(), admin: { email: form.adminEmail.trim() } });
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Failed to submit institution registration.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pub-shell">
      <Navbar forceSolid />

      <section className="pub-subpage-hero">
        <div className="pub-container">
          <span className="pub-hero-badge">
            <Building2 size={14} /> Institution Onboarding
          </span>
          <h1>Join Our Growing Network of Institutions</h1>
          <p>
            Select an available subscription plan, submit your institution
            registration, and await Super Admin approval for dashboard access.
          </p>
        </div>
      </section>

      <section className="pub-section pub-section-light">
        <div className="pub-container" style={{ maxWidth: 960 }}>
          {submittedRecord ? (
            <div className="pub-card-panel">
              <div className="pub-alert-ok" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <CheckCircle2 size={20} />
                <span>
                  Institution registration submitted! Status: <strong>Pending Super Admin Approval</strong>.
                </span>
              </div>
              <h2 style={{ marginTop: 0, color: "#1F2937" }}>What Happens Next?</h2>
              <p style={{ color: "#475569", lineHeight: 1.7 }}>
                Your registration for <strong>{submittedRecord.name}</strong> (Code:{" "}
                <strong>{submittedRecord.code}</strong>)
                {selectedPlan ? ` under the ${selectedPlan.name} plan` : ""} has been saved in PostgreSQL with{" "}
                <strong>Pending</strong> status. Once Super Admin approves your institution, your admin account (
                <strong>{submittedRecord.admin?.email || form.adminEmail}</strong>) will be
                activated for dashboard sign-in.
              </p>
              <div style={{ display: "flex", gap: 12, marginTop: 22, flexWrap: "wrap" }}>
                <Link to="/login" className="pub-btn-primary">
                  Go to Login
                </Link>
                <Link to="/" className="pub-btn-outline-sm">
                  <ArrowLeft size={14} /> Back to Landing Page
                </Link>
              </div>
            </div>
          ) : (
            <div className="pub-card-panel">
              <h2 style={{ margin: "0 0 8px", color: "#1F2937" }}>Institution Sign-Up Request</h2>
              <p style={{ margin: "0 0 24px", color: "#64748B", fontSize: 14 }}>
                Fill in your institution details, select an available plan, and create your primary admin account.
              </p>

              {submitError && <div className="pub-alert-err">{submitError}</div>}

              <form onSubmit={handleSubmit} noValidate>
                <div className="pub-form-grid">
                  <label className="pub-field">
                    Institution Name *
                    <input
                      value={form.name}
                      onChange={set("name")}
                      placeholder="e.g. Horizon Institute of Technology"
                      required
                    />
                    {errors.name && <span className="pub-field-err">{errors.name}</span>}
                  </label>

                  <label className="pub-field">
                    Institution Type *
                    <select value={form.type} onChange={set("type")}>
                      {INSTITUTION_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="pub-field">
                    Short Name
                    <input
                      value={form.shortName}
                      onChange={set("shortName")}
                      placeholder="e.g. HIT"
                    />
                  </label>

                  <label className="pub-field">
                    Institution Code (optional)
                    <input
                      value={form.code}
                      onChange={set("code")}
                      placeholder="Auto-generated if blank (e.g. CLG-101)"
                    />
                  </label>

                  <label className="pub-field">
                    Official Institution Email *
                    <input
                      type="email"
                      value={form.email}
                      onChange={set("email")}
                      placeholder="info@institution.edu"
                      required
                    />
                    {errors.email && <span className="pub-field-err">{errors.email}</span>}
                  </label>

                  <label className="pub-field">
                    Official Phone (10 Digits)
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={set("phone")}
                      placeholder="9876543210"
                    />
                    {errors.phone && <span className="pub-field-err">{errors.phone}</span>}
                  </label>

                  <label className="pub-field">
                    City
                    <input value={form.city} onChange={set("city")} placeholder="City" />
                  </label>

                  <label className="pub-field">
                    State
                    <input value={form.state} onChange={set("state")} placeholder="State" />
                  </label>

                  <label className="pub-field">
                    Street Address
                    <input
                      value={form.address}
                      onChange={set("address")}
                      placeholder="Campus street address"
                    />
                  </label>

                  <label className="pub-field">
                    Postal Pincode
                    <input
                      value={form.pincode}
                      onChange={set("pincode")}
                      placeholder="600001"
                    />
                    {errors.pincode && <span className="pub-field-err">{errors.pincode}</span>}
                  </label>

                  <label className="pub-field wide">
                    Website URL
                    <input
                      type="url"
                      value={form.website}
                      onChange={set("website")}
                      placeholder="https://institution.edu"
                    />
                    {errors.website && <span className="pub-field-err">{errors.website}</span>}
                  </label>

                  {/* Available Subscription Plans configured by Super Admin */}
                  <div className="pub-field wide" style={{ paddingTop: 14, borderTop: "1px solid #E9E5F2" }}>
                    <strong style={{ fontSize: 15, color: "#1F2937", display: "block" }}>
                      Available Subscription Plans {plans.length > 0 ? "*" : ""}
                    </strong>
                    <span style={{ display: "block", color: "#64748B", fontSize: 13, fontWeight: 400, margin: "2px 0 12px" }}>
                      Plans, limits, and module access are configured by Super Admin. Select a plan below.
                    </span>

                    {loadingPlans ? (
                      <p style={{ color: "#64748B", margin: 0 }}>Loading available subscription plans...</p>
                    ) : plans.length > 0 ? (
                      <div className="pub-plans-grid">
                        {plans.map((plan) => {
                          const chosen = form.planId === plan.id;
                          return (
                            <label
                              key={plan.id}
                              className={`pub-plan-card ${chosen ? "featured" : ""}`}
                              style={{ cursor: "pointer", padding: 20 }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                  <input
                                    type="radio"
                                    name="institutionPlanId"
                                    value={plan.id}
                                    checked={chosen}
                                    onChange={() => {
                                      setForm((prev) => ({ ...prev, planId: plan.id }));
                                      setErrors((prev) => ({ ...prev, planId: "" }));
                                    }}
                                    style={{ width: 16, height: 16, margin: 0 }}
                                  />
                                  <strong style={{ fontSize: 17, color: "#1F2937" }}>{plan.name}</strong>
                                </span>
                                <span style={{ fontSize: 12, fontWeight: 700, color: "#5B21B6" }}>
                                  {String(plan.billingDuration || "MONTHLY").toLowerCase()}
                                </span>
                              </div>

                              <div className="pub-plan-price" style={{ fontSize: 24, margin: "10px 0 6px" }}>
                                ₹{Number(plan.price).toLocaleString("en-IN")}{" "}
                                <small>/ {plan.durationDays} days</small>
                              </div>

                              {plan.description && (
                                <p style={{ margin: "0 0 10px", fontSize: 13, color: "#64748B", fontWeight: 400 }}>
                                  {plan.description}
                                </p>
                              )}

                              <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "#4C1D95", fontWeight: 700 }}>
                                {Number(plan.studentLimit).toLocaleString("en-IN")} students ·{" "}
                                {plan.storageLimitGb ?? 50} GB storage · {plan.teacherLimit} teachers ·{" "}
                                {plan.courseLimit ?? 25} courses
                              </p>

                              <ul className="pub-check-list" style={{ marginTop: 4 }}>
                                {(plan.modules || []).map((mod) => (
                                  <li key={mod}>
                                    <CheckCircle2 size={14} />
                                    <span>{mod}</span>
                                  </li>
                                ))}
                              </ul>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <p style={{ color: "#64748B", margin: 0 }}>
                        No active institution plans are currently configured. Super Admin can assign a plan upon approval.
                      </p>
                    )}
                    {errors.planId && <span className="pub-field-err">{errors.planId}</span>}
                  </div>

                  <div className="pub-field wide" style={{ paddingTop: 14, borderTop: "1px solid #E9E5F2" }}>
                    <strong style={{ fontSize: 15, color: "#1F2937" }}>
                      Primary Institution Admin Account
                    </strong>
                    <span style={{ display: "block", color: "#64748B", fontSize: 13, fontWeight: 400, marginTop: 2 }}>
                      Use these credentials to sign in once Super Admin approves your institution.
                    </span>
                  </div>

                  <label className="pub-field">
                    Admin Full Name *
                    <input
                      value={form.adminName}
                      onChange={set("adminName")}
                      placeholder="Dr. Rajesh Kumar"
                      required
                    />
                    {errors.adminName && <span className="pub-field-err">{errors.adminName}</span>}
                  </label>

                  <label className="pub-field">
                    Admin Login Email *
                    <input
                      type="email"
                      value={form.adminEmail}
                      onChange={set("adminEmail")}
                      placeholder="admin@institution.edu"
                      required
                    />
                    {errors.adminEmail && <span className="pub-field-err">{errors.adminEmail}</span>}
                  </label>

                  <label className="pub-field">
                    Password *
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={form.password}
                      onChange={set("password")}
                      placeholder="Minimum 8 characters"
                      required
                    />
                    {errors.password && <span className="pub-field-err">{errors.password}</span>}
                  </label>

                  <label className="pub-field">
                    Confirm Password *
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={form.confirmPassword}
                      onChange={set("confirmPassword")}
                      placeholder="Re-enter password"
                      required
                    />
                    {errors.confirmPassword && (
                      <span className="pub-field-err">{errors.confirmPassword}</span>
                    )}
                  </label>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
                  <Link to="/" className="pub-btn-outline-sm">
                    <ArrowLeft size={14} /> Back to Home
                  </Link>
                  <button type="submit" className="pub-btn-primary" disabled={submitting}>
                    {submitting
                      ? "Submitting Request..."
                      : selectedPlan
                      ? `Submit Institution Request (${selectedPlan.name})`
                      : "Submit Institution Request"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default InstitutionRegisterPage;
