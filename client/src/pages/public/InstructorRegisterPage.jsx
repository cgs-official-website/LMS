import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  GraduationCap,
  HardDrive,
  Upload,
} from "lucide-react";

import Navbar from "../../components/public/Navbar";
import Footer from "../../components/public/Footer";
import api from "../../services/api";
import "../../styles/public/landing-page.css";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  qualification: "",
  areaOfExpertise: "",
  teachingExperience: "",
  currentOrganization: "",
  description: "",
  document: null,
  selectedPlanId: "",
};

function InstructorRegisterPage() {
  const [searchParams] = useSearchParams();
  const initialPlanId = searchParams.get("planId") || "";

  const [step, setStep] = useState(1);
  const [plans, setPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [form, setForm] = useState({ ...EMPTY_FORM, selectedPlanId: initialPlanId });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoadingPlans(true);
    api
      .get("/public/plans", { params: { planType: "INSTRUCTOR" } })
      .then((res) => {
        if (!mounted) return;
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setPlans(list);
        if (!initialPlanId && list.length > 0) {
          setForm((prev) => ({
            ...prev,
            selectedPlanId: prev.selectedPlanId || list[0].id,
          }));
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

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setForm((prev) => ({ ...prev, document: null }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, document: "File size must be 5 MB or smaller." }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        document: {
          fileName: file.name,
          mimeType: file.type || "application/pdf",
          sizeBytes: file.size,
          fileData: reader.result,
        },
      }));
      setErrors((prev) => ({ ...prev, document: "" }));
    };
    reader.readAsDataURL(file);
  };

  const validateProfileStep = () => {
    const nextErrs = {};
    if (form.fullName.trim().length < 2) nextErrs.fullName = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrs.email = "Enter a valid email address.";
    if (!/^\+?\d[\d\s-]{7,18}$/.test(form.phone.trim())) nextErrs.phone = "Enter a valid phone number.";
    if (!form.qualification.trim()) nextErrs.qualification = "Enter your professional qualification.";
    if (!form.areaOfExpertise.trim()) nextErrs.areaOfExpertise = "Enter your area of expertise.";
    const exp = Number(form.teachingExperience);
    if (form.teachingExperience === "" || Number.isNaN(exp) || exp < 0 || exp > 60) {
      nextErrs.teachingExperience = "Enter teaching experience (0 to 60 years).";
    }
    if (!form.currentOrganization.trim()) nextErrs.currentOrganization = "Enter your current organization.";
    if (form.description.trim().length < 15) {
      nextErrs.description = "Write a brief professional description (minimum 15 characters).";
    }
    if (!form.document?.fileData) nextErrs.document = "Upload your resume or certificates.";

    setErrors(nextErrs);
    setSubmitError("");
    return Object.keys(nextErrs).length === 0;
  };

  const handleNextStep = () => {
    if (validateProfileStep()) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateProfileStep()) {
      setStep(1);
      return;
    }

    if (plans.length > 0 && !form.selectedPlanId) {
      setErrors((prev) => ({ ...prev, selectedPlanId: "Please choose an instructor subscription plan." }));
      return;
    }

    setSubmitError("");
    setSubmitting(true);
    try {
      const res = await api.post("/public/instructor-requests", {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        qualification: form.qualification.trim(),
        areaOfExpertise: form.areaOfExpertise.trim(),
        teachingExperience: Number(form.teachingExperience),
        currentOrganization: form.currentOrganization.trim(),
        description: form.description.trim(),
        document: form.document,
        selectedPlanId: form.selectedPlanId || undefined,
      });
      setSubmittedRecord(res.data?.data || { email: form.email.trim() });
      setForm(EMPTY_FORM);
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Failed to submit instructor application.");
    } finally {
      setSubmitting(false);
    }
  };

  const chosenPlan = plans.find((p) => p.id === form.selectedPlanId) || null;

  return (
    <div className="pub-shell">
      <Navbar forceSolid />

      <section className="pub-subpage-hero">
        <div className="pub-container">
          <span className="pub-hero-badge">
            <GraduationCap size={14} /> Instructor Onboarding
          </span>
          <h1>Register as an Instructor</h1>
          <p>
            Complete your instructor profile, choose an available subscription
            plan, and submit your application for Super Admin approval before
            payment and activation.
          </p>
        </div>
      </section>

      <section className="pub-section pub-section-light">
        <div className="pub-container" style={{ maxWidth: 920 }}>
          {submittedRecord ? (
            <div className="pub-card-panel">
              <div className="pub-alert-ok" role="status">
                <CheckCircle2 size={18} style={{ verticalAlign: "middle", marginRight: 8 }} />
                Your Instructor registration has been submitted with <strong>Pending</strong> status!
              </div>
              <p style={{ color: "#475569", lineHeight: 1.7 }}>
                A confirmation email has been sent to <strong>{submittedRecord.email}</strong>.
                {submittedRecord.selectedPlan ? (
                  <>
                    {" "}Your selected subscription plan{" "}
                    <strong>
                      {submittedRecord.selectedPlan.name} (₹
                      {Number(submittedRecord.selectedPlan.price).toLocaleString("en-IN")} /{" "}
                      {String(submittedRecord.selectedPlan.billingDuration || "MONTHLY").toLowerCase()})
                    </strong>{" "}
                    has been recorded with your application.
                  </>
                ) : null}
              </p>
              <ol style={{ color: "#475569", lineHeight: 1.85, paddingLeft: 20 }}>
                <li>Super Admin reviews your profile and uploaded credentials.</li>
                <li>Once approved, you receive an email with your activation link and selected plan checkout.</li>
                <li>Complete payment verification for your chosen plan, set your password, and access your Instructor Dashboard.</li>
              </ol>
              <div style={{ marginTop: 22, display: "flex", gap: 12, flexWrap: "wrap" }}>
                <Link to="/" className="pub-btn-outline-sm">
                  <ArrowLeft size={15} /> Back to Home
                </Link>
                <Link to="/subscription-plans" className="pub-btn-primary">
                  View Subscription Plans
                </Link>
              </div>
            </div>
          ) : (
            <div className="pub-card-panel">
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                  marginBottom: 22,
                  paddingBottom: 16,
                  borderBottom: "1px solid #E9E5F2",
                }}
                aria-label="Registration steps"
              >
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 999,
                    border: step === 1 ? "1px solid #5B21B6" : "1px solid #E9E5F2",
                    background: step === 1 ? "#5B21B6" : "#F8F7FC",
                    color: step === 1 ? "#FFFFFF" : "#475569",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  1. Profile &amp; Credentials
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 999,
                    border: step === 2 ? "1px solid #5B21B6" : "1px solid #E9E5F2",
                    background: step === 2 ? "#5B21B6" : "#F8F7FC",
                    color: step === 2 ? "#FFFFFF" : "#475569",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  2. Choose Subscription Plan
                </button>
              </div>

              {submitError && <div className="pub-alert-err" role="alert">{submitError}</div>}

              <form onSubmit={handleSubmit} noValidate>
                {step === 1 ? (
                  <>
                    <h2 style={{ marginTop: 0, color: "#1F2937" }}>Step 1: Instructor Profile &amp; Credentials</h2>
                    <p style={{ color: "#64748B", marginBottom: 22 }}>
                      All applications are stored securely in PostgreSQL and reviewed by Super Admin before account activation.
                    </p>

                    <div className="pub-form-grid">
                      <label className="pub-field" htmlFor="ir-page-name">
                        Full Name *
                        <input
                          id="ir-page-name"
                          value={form.fullName}
                          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                          placeholder="Dr. Meera Krishnan"
                        />
                        {errors.fullName && <span className="pub-field-err">{errors.fullName}</span>}
                      </label>

                      <label className="pub-field" htmlFor="ir-page-email">
                        Email Address *
                        <input
                          id="ir-page-email"
                          type="email"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="meera@domain.com"
                        />
                        {errors.email && <span className="pub-field-err">{errors.email}</span>}
                      </label>

                      <label className="pub-field" htmlFor="ir-page-phone">
                        Phone Number *
                        <input
                          id="ir-page-phone"
                          type="tel"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="+91 9876543210"
                        />
                        {errors.phone && <span className="pub-field-err">{errors.phone}</span>}
                      </label>

                      <label className="pub-field" htmlFor="ir-page-qual">
                        Professional Qualification *
                        <input
                          id="ir-page-qual"
                          value={form.qualification}
                          onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                          placeholder="Ph.D. / M.Tech / Industry Certification"
                        />
                        {errors.qualification && <span className="pub-field-err">{errors.qualification}</span>}
                      </label>

                      <label className="pub-field" htmlFor="ir-page-exp-area">
                        Area of Expertise *
                        <input
                          id="ir-page-exp-area"
                          value={form.areaOfExpertise}
                          onChange={(e) => setForm({ ...form, areaOfExpertise: e.target.value })}
                          placeholder="Full Stack Engineering & AI"
                        />
                        {errors.areaOfExpertise && <span className="pub-field-err">{errors.areaOfExpertise}</span>}
                      </label>

                      <label className="pub-field" htmlFor="ir-page-years">
                        Teaching Experience (years) *
                        <input
                          id="ir-page-years"
                          type="number"
                          min="0"
                          max="60"
                          value={form.teachingExperience}
                          onChange={(e) => setForm({ ...form, teachingExperience: e.target.value })}
                          placeholder="5"
                        />
                        {errors.teachingExperience && <span className="pub-field-err">{errors.teachingExperience}</span>}
                      </label>

                      <label className="pub-field wide" htmlFor="ir-page-org">
                        Current Organization *
                        <input
                          id="ir-page-org"
                          value={form.currentOrganization}
                          onChange={(e) => setForm({ ...form, currentOrganization: e.target.value })}
                          placeholder="Tech University / Enterprise"
                        />
                        {errors.currentOrganization && <span className="pub-field-err">{errors.currentOrganization}</span>}
                      </label>

                      <label className="pub-field wide" htmlFor="ir-page-desc">
                        Brief Professional Description *
                        <textarea
                          id="ir-page-desc"
                          rows="4"
                          value={form.description}
                          onChange={(e) => setForm({ ...form, description: e.target.value })}
                          placeholder="Describe your teaching background, subjects, and achievements..."
                        />
                        {errors.description && <span className="pub-field-err">{errors.description}</span>}
                      </label>

                      <label className="pub-field wide" htmlFor="ir-page-doc">
                        Resume / Certificates Upload * (PDF, DOC, DOCX, PNG, JPG — max 5 MB)
                        <input
                          id="ir-page-doc"
                          type="file"
                          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                          onChange={handleFile}
                        />
                        {form.document && (
                          <small style={{ display: "block", marginTop: 6, color: "#059669", fontWeight: 600 }}>
                            <Upload size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                            Selected: {form.document.fileName}
                          </small>
                        )}
                        {errors.document && <span className="pub-field-err">{errors.document}</span>}
                      </label>
                    </div>

                    <div style={{ marginTop: 22, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <Link to="/" className="pub-btn-outline-sm">
                        <ArrowLeft size={15} /> Back to Home
                      </Link>
                      <button type="button" className="pub-btn-primary" onClick={handleNextStep}>
                        Continue: Choose Subscription Plan <ArrowRight size={16} />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h2 style={{ marginTop: 0, color: "#1F2937" }}>
                      <CreditCard size={20} style={{ verticalAlign: "text-bottom", marginRight: 8, color: "#5B21B6" }} />
                      Step 2: Choose Subscription Plan
                    </h2>
                    <p style={{ color: "#64748B", marginBottom: 22 }}>
                      Select an available Instructor plan configured by Super Admin. Plan pricing, course limits,
                      storage capacity, and duration cannot be modified by instructors.
                    </p>

                    {loadingPlans ? (
                      <div className="pub-card-panel" style={{ textAlign: "center", color: "#64748B", boxShadow: "none" }}>
                        Loading available instructor subscription plans...
                      </div>
                    ) : plans.length > 0 ? (
                      <div className="pub-plans-grid">
                        {plans.map((plan) => {
                          const chosen = form.selectedPlanId === plan.id;
                          return (
                            <label
                              key={plan.id}
                              className={`pub-plan-card ${chosen ? "featured" : ""}`}
                              style={{ cursor: "pointer", padding: 22 }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                  <input
                                    type="radio"
                                    name="instructorPlanId"
                                    value={plan.id}
                                    checked={chosen}
                                    onChange={() => {
                                      setForm((prev) => ({ ...prev, selectedPlanId: plan.id }));
                                      setErrors((prev) => ({ ...prev, selectedPlanId: "" }));
                                    }}
                                    style={{ width: 16, height: 16, margin: 0 }}
                                  />
                                  <strong style={{ fontSize: 18, color: "#1F2937" }}>{plan.name}</strong>
                                </span>
                                <span className="pub-course-cat">
                                  {String(plan.billingDuration || "MONTHLY").toLowerCase()}
                                </span>
                              </div>

                              <div className="pub-plan-price" style={{ fontSize: 26, margin: "12px 0 8px" }}>
                                ₹{Number(plan.price).toLocaleString("en-IN")}{" "}
                                <small>/ {String(plan.billingDuration || "MONTHLY").toLowerCase()}</small>
                              </div>

                              {plan.description && (
                                <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "#64748B" }}>
                                  {plan.description}
                                </p>
                              )}

                              <div style={{ display: "grid", gap: 6, marginBottom: 14, fontSize: 13, color: "#4C1D95", fontWeight: 700 }}>
                                <span>
                                  <BookOpen size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                                  Course Limit: {plan.courseLimit ?? 10} public courses
                                </span>
                                <span>
                                  <HardDrive size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                                  Storage Capacity: {plan.storageLimitGb ?? 25} GB
                                </span>
                                <span>
                                  <Clock size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                                  Duration: {plan.durationDays} days ({String(plan.billingDuration || "MONTHLY").toLowerCase()})
                                </span>
                              </div>

                              {Array.isArray(plan.modules) && plan.modules.length > 0 && (
                                <ul className="pub-check-list" style={{ marginTop: "auto" }}>
                                  {plan.modules.map((mod) => (
                                    <li key={mod}>
                                      <CheckCircle2 size={14} />
                                      <span>{mod}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="pub-alert-err" role="alert">
                        No active instructor subscription plans are currently available. Please contact Super Admin.
                      </div>
                    )}

                    {errors.selectedPlanId && <span className="pub-field-err">{errors.selectedPlanId}</span>}

                    <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <button type="button" className="pub-btn-outline-sm" onClick={() => setStep(1)}>
                        <ArrowLeft size={15} /> Back to Profile Details
                      </button>
                      <button
                        type="submit"
                        className="pub-btn-primary"
                        disabled={submitting || (plans.length > 0 && !form.selectedPlanId)}
                      >
                        {submitting
                          ? "Submitting Registration..."
                          : chosenPlan
                          ? `Complete Registration (${chosenPlan.name} · ₹${Number(chosenPlan.price).toLocaleString("en-IN")})`
                          : "Complete Registration"}
                      </button>
                    </div>
                  </>
                )}
              </form>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default InstructorRegisterPage;
