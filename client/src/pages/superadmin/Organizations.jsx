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
const PAYMENT_METHODS = [
  { value: "CARD", label: "Credit / Debit Card" },
  { value: "UPI", label: "UPI Instant Pay" },
  { value: "NETBANKING", label: "NetBanking" },
  { value: "BANK_TRANSFER", label: "Bank Transfer / NEFT" },
];

const STATUS_LABEL = {
  ACTIVE: "Active",
  PENDING: "Pending",
  SUSPENDED: "Suspended",
  INACTIVE: "Inactive",
};

const PAYMENT_STATUS_META = {
  SUCCESSFUL: { label: "Paid", bg: "var(--sa-ok-bg)", color: "var(--sa-ok-text)" },
  PENDING: { label: "Payment Pending", bg: "var(--sa-warn-bg)", color: "var(--sa-warn-text)" },
  FAILED: { label: "Payment Failed", bg: "var(--sa-err-bg)", color: "var(--sa-err-text)" },
  REFUNDED: { label: "Refunded", bg: "var(--sa-neutral-bg)", color: "var(--sa-neutral-text)" },
};

const formatInr = (value = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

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
  const latestSub = org.subscriptions?.[0] || null;
  const latestPayment = org.payments?.[0] || null;
  const planModules =
    Array.isArray(latestSub?.selectedModules) && latestSub.selectedModules.length
      ? latestSub.selectedModules
      : Array.isArray(latestSub?.plan?.modules)
      ? latestSub.plan.modules
      : [];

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
    planId: latestSub?.planId || "",
    planName: latestSub?.plan?.name || "",
    planPrice: latestSub?.customPrice ?? latestSub?.plan?.price ?? null,
    billingDuration: latestSub?.billingDuration || latestSub?.plan?.billingDuration || "",
    studentLimit: latestSub?.studentLimit ?? latestSub?.plan?.studentLimit ?? null,
    teacherLimit: latestSub?.teacherLimit ?? latestSub?.plan?.teacherLimit ?? null,
    storageLimitGb: latestSub?.storageLimitGb ?? latestSub?.plan?.storageLimitGb ?? null,
    courseLimit: latestSub?.courseLimit ?? latestSub?.plan?.courseLimit ?? null,
    subscriptionStatus: latestSub?.status || null,
    selectedModules: planModules,
    paymentStatus: latestPayment?.status || null,
    paymentCode: latestPayment?.transactionCode || "",
    paymentMethod: latestPayment?.method || "CARD",
    paymentRemarks: latestPayment?.remarks || "",
    paymentPaidAt: latestPayment?.paidAt || null,
  };
}

function CollegeModal({ college, plans = [], readOnly, initialStep = "details", initialCheckout = null, onClose, onSaved }) {
  const isNew = !college.id;
  const [data, setData] = useState({
    ...college,
    planId: college.planId || plans[0]?.id || "",
    paymentMethod: college.paymentMethod || "CARD",
  });
  const [step, setStep] = useState(readOnly ? "details" : initialCheckout ? "payment" : initialStep);
  const [checkout, setCheckout] = useState(initialCheckout);
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [paymentNote, setPaymentNote] = useState("");

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  useEffect(() => {
    if (!data.planId && plans.length > 0) {
      setData((prev) => ({ ...prev, planId: plans[0].id }));
    }
  }, [plans, data.planId]);

  const set = (k, v) => setData((d) => ({ ...d, [k]: v }));
  const selectedPlan = plans.find((p) => p.id === data.planId) || checkout?.plan || null;

  const goToPlanStep = () => {
    const found = validate(data, isNew);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(first)?.focus();
    setStep("plan");
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    const found = validate(data, false);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(first)?.focus();
    setSaving(true);
    try {
      await api.put(`/superadmin/organizations/${data.id}`, {
        name: data.name.trim(),
        shortName: data.shortName?.trim() || null,
        code: data.code?.trim() || undefined,
        email: data.email?.trim() || null,
        phone: data.phone?.trim() || null,
        type: data.category || "College",
        address: data.street?.trim() || null,
        city: data.city?.trim() || null,
        state: data.state?.trim() || null,
        country: data.country?.trim() || "India",
        pincode: data.pincode?.trim() || null,
        website: data.website?.trim() || null,
      });
      await onSaved();
      onClose();
    } catch (err) {
      setErrors({ form: err.response?.data?.message || err.message || "Failed to update institution." });
    } finally {
      setSaving(false);
    }
  };

  const createPendingAndProceedToPayment = async () => {
    if (!data.planId) {
      setErrors({ plan: "Please select an institution subscription plan to continue." });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      if (isNew) {
        const res = await api.post("/superadmin/organizations", {
          name: data.name.trim(),
          shortName: data.shortName?.trim() || null,
          code: data.code?.trim() || undefined,
          email: data.email?.trim() || null,
          phone: data.phone?.trim() || null,
          type: data.category || "College",
          address: data.street?.trim() || null,
          city: data.city?.trim() || null,
          state: data.state?.trim() || null,
          country: data.country?.trim() || "India",
          pincode: data.pincode?.trim() || null,
          website: data.website?.trim() || null,
          adminName: data.adminName?.trim(),
          adminEmail: data.adminEmail?.trim(),
          password: data.password,
          planId: data.planId,
          paymentMethod: data.paymentMethod || "CARD",
        });
        const created = res.data?.data;
        if (!created?.checkout) {
          throw new Error("Subscription checkout could not be initialized.");
        }
        setData((prev) => ({ ...prev, id: created.id, code: created.code }));
        setCheckout(created.checkout);
        setStep("payment");
        await onSaved(false);
      } else {
        const res = await api.post(`/superadmin/organizations/${data.id}/payment/initiate`, {
          planId: data.planId,
          method: data.paymentMethod || "CARD",
        });
        setCheckout(res.data?.data);
        setStep("payment");
      }
    } catch (err) {
      setErrors({ form: err.response?.data?.message || err.message || "Failed to initialize payment checkout." });
    } finally {
      setSaving(false);
    }
  };

  const handlePaymentOutcome = async (outcome) => {
    if (!checkout?.orderId || !(data.id || checkout.institutionId)) return;
    setErrors({});
    setSaving(true);
    try {
      const targetId = data.id || checkout.institutionId;
      const res = await api.post(`/superadmin/organizations/${targetId}/payment/confirm`, {
        orderId: checkout.orderId,
        transactionCode: checkout.transactionCode,
        paymentSignature: checkout.paymentSignature,
        gatewayPaymentId:
          outcome === "SUCCESSFUL"
            ? `PAY-${Date.now().toString(36).toUpperCase()}`
            : undefined,
        method: data.paymentMethod || checkout.method || "CARD",
        outcome,
        failureReason: outcome === "FAILED" ? paymentNote.trim() || "Payment gateway declined transaction." : paymentNote.trim(),
      });
      await onSaved();
      onClose(res.data?.message || null);
    } catch (err) {
      setErrors({ form: err.response?.data?.message || err.message || "Payment confirmation failed." });
      setSaving(false);
    }
  };

  return (
    <div className="overlay">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" style={{ maxWidth: step === "plan" ? 860 : 740 }}>
        <div className="head">
          <span className="ico"><Icon name="building" /></span>
          <h2 id="modal-title">
            {readOnly
              ? "College Details"
              : step === "payment"
              ? "Subscription Payment Confirmation"
              : step === "plan"
              ? "Select Institution Subscription Plan"
              : isNew
              ? "Onboard New College"
              : "Edit College"}
          </h2>
          <button type="button" aria-label="Close" onClick={() => onClose()}>✕</button>
        </div>

        {(isNew || initialStep === "plan" || initialCheckout) && !readOnly && (
          <div className="sa-org-steps">
            {[
              ["details", "1. Institution Details"],
              ["plan", "2. Subscription Plan"],
              ["payment", "3. Payment & Activation"],
            ].map(([key, label]) => {
              const active = step === key;
              return (
                <span key={key} className={`sa-org-step${active ? " active" : ""}`}>
                  {label}
                </span>
              );
            })}
          </div>
        )}

        <form onSubmit={handleEditSave} noValidate>
          <div className="body">
            {errors.form && (
              <p role="alert" className="sa-alert-err" style={{ padding: "10px 12px", borderRadius: 8, marginBottom: 12, fontWeight: 600 }}>
                {errors.form}
              </p>
            )}

            {step === "details" && (
              <>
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

                {readOnly && (
                  <section>
                    <h4>Subscription & Purchased Modules</h4>
                    {data.planName ? (
                      <div className="sa-org-subbox">
                        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                          <div>
                            <strong style={{ fontSize: 15 }}>{data.planName}</strong>{" "}
                            <span style={{ color: "var(--sa-muted)", fontSize: 13 }}>
                              ({formatInr(data.planPrice)} · {data.billingDuration || "MONTHLY"})
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <span className={`badge ${data.subscriptionStatus === "ACTIVE" ? "Active" : "Pending"}`}>
                              Sub: {data.subscriptionStatus || "PENDING"}
                            </span>
                            {data.paymentStatus && (
                              <span
                                className="badge"
                                style={{
                                  background: PAYMENT_STATUS_META[data.paymentStatus]?.bg || "var(--sa-neutral-bg)",
                                  color: PAYMENT_STATUS_META[data.paymentStatus]?.color || "var(--sa-neutral-text)",
                                }}
                              >
                                {PAYMENT_STATUS_META[data.paymentStatus]?.label || data.paymentStatus}
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ fontSize: 12, color: "var(--sa-ink-soft)", marginBottom: 10 }}>
                          Limits: {data.studentLimit ?? 0} Students · {data.teacherLimit ?? 0} Teachers · {data.courseLimit ?? 0} Courses · {data.storageLimitGb ?? 0} GB Storage
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: "var(--sa-ink)" }}>
                          {data.subscriptionStatus === "ACTIVE" ? "Unlocked Modules" : "Plan Modules (Locked until payment is confirmed)"} ({data.selectedModules?.length || 0}):
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {(data.selectedModules || []).map((mod) => (
                            <span
                              key={mod}
                              className={data.subscriptionStatus === "ACTIVE" ? "sa-chip-violet" : "sa-chip-neutral"}
                              style={{ fontSize: 11, padding: "3px 8px", borderRadius: 6 }}
                            >
                              {mod}
                            </span>
                          ))}
                          {(!data.selectedModules || data.selectedModules.length === 0) && (
                            <span style={{ fontSize: 12, color: "var(--sa-muted)" }}>No modules assigned to this plan.</span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p style={{ color: "var(--sa-muted)", fontSize: 13 }}>No subscription plan assigned yet.</p>
                    )}
                  </section>
                )}
              </>
            )}

            {step === "plan" && (
              <section>
                <h4>Choose an Institution Plan (from Super Admin Plans)</h4>
                <p style={{ fontSize: 13, color: "var(--sa-muted)", marginTop: 0, marginBottom: 14 }}>
                  Only the modules included in the selected plan will unlock after payment is confirmed.
                </p>
                {errors.plan && (
                  <p role="alert" style={{ color: "var(--sa-err-strong)", fontWeight: 600, marginBottom: 10 }}>{errors.plan}</p>
                )}
                {plans.length === 0 ? (
                  <div className="sa-org-empty-plans">
                    No active institution plans found. Create an Institution plan in the <strong>Plans / Subscriptions</strong> module first.
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
                    {plans.map((p) => {
                      const chosen = data.planId === p.id;
                      return (
                        <div
                          key={p.id}
                          role="button"
                          tabIndex={0}
                          className={`sa-org-plan-card${chosen ? " chosen" : ""}`}
                          onClick={() => {
                            set("planId", p.id);
                            setErrors((prev) => ({ ...prev, plan: "" }));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              set("planId", p.id);
                            }
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                            <div>
                              <strong style={{ fontSize: 15, color: "var(--sa-ink)" }}>{p.name}</strong>
                              <div style={{ fontSize: 12, color: "var(--sa-muted)" }}>{p.institutionType || "All Institutions"} · {p.billingDuration}</div>
                            </div>
                            <span style={{ fontWeight: 700, fontSize: 16, color: "var(--sa-violet)" }}>{formatInr(p.price)}</span>
                          </div>
                          {p.description && <p style={{ margin: 0, fontSize: 12, color: "var(--sa-ink-soft)" }}>{p.description}</p>}
                          <div className="sa-org-plan-limits">
                            {p.studentLimit} Students · {p.teacherLimit} Teachers · {p.courseLimit} Courses · {p.storageLimitGb} GB
                          </div>
                          <div style={{ fontSize: 11, color: "var(--sa-muted)" }}>
                            <strong>Included Modules ({p.modules?.length || 0}):</strong>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                              {(p.modules || []).slice(0, 6).map((m) => (
                                <span key={m} className="sa-chip-violet" style={{ padding: "2px 6px", borderRadius: 4 }}>
                                  {m.includes(": ") ? m.split(": ")[1] : m}
                                </span>
                              ))}
                              {(p.modules || []).length > 6 && (
                                <span style={{ color: "var(--sa-muted)" }}>+{p.modules.length - 6} more</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ marginTop: 16 }}>
                  <label htmlFor="onboarding-payment-method" style={{ display: "block", fontWeight: 600, fontSize: 13 }}>
                    Payment Method
                    <select
                      id="onboarding-payment-method"
                      style={{ marginTop: 6, width: "100%", padding: "9px 10px", borderRadius: 8 }}
                      value={data.paymentMethod || "CARD"}
                      onChange={(e) => set("paymentMethod", e.target.value)}
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </section>
            )}

            {step === "payment" && checkout && (
              <section>
                <h4>Complete Subscription Payment</h4>
                <div className="sa-org-checkout">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--sa-muted)" }}>Institution</div>
                      <strong style={{ fontSize: 16 }}>{data.name}</strong> ({data.code})
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 12, color: "var(--sa-muted)" }}>Payable Amount</div>
                      <strong style={{ fontSize: 20, color: "var(--sa-violet)" }}>{formatInr(checkout.amount)}</strong>
                    </div>
                  </div>
                  <div className="sa-org-checkout-grid">
                    <div>Plan: <strong>{selectedPlan?.name || checkout.plan?.name}</strong></div>
                    <div>Duration: <strong>{checkout.plan?.billingDuration || "MONTHLY"}</strong></div>
                    <div>Transaction Ref: <strong>{checkout.transactionCode}</strong></div>
                    <div>Status: <strong style={{ color: "var(--sa-warn-text)" }}>PENDING PAYMENT</strong></div>
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--sa-ink)" }}>
                    Modules Unlocked After Successful Payment ({checkout.plan?.modules?.length || 0}):
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {(checkout.plan?.modules || []).map((m) => (
                      <span key={m} className="sa-chip-ok" style={{ fontSize: 11, padding: "3px 8px", borderRadius: 6 }}>
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid">
                  <label htmlFor="checkout-payment-method">
                    Payment Method
                    <select
                      id="checkout-payment-method"
                      value={data.paymentMethod || checkout.method || "CARD"}
                      onChange={(e) => set("paymentMethod", e.target.value)}
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </label>
                  <label htmlFor="checkout-payment-note">
                    Gateway / Transaction Remarks (Optional)
                    <input
                      id="checkout-payment-note"
                      placeholder="e.g. Razorpay Ref / Failure reason"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                    />
                  </label>
                </div>

                <div className="sa-org-warn-box">
                  If payment remains <strong>Pending</strong> or is marked <strong>Failed</strong>, the institution stays inactive and cannot access any paid modules.
                </div>
              </section>
            )}
          </div>
          <div className="foot">
            <button type="button" onClick={() => onClose()}>{readOnly ? "Close" : "Cancel"}</button>
            {!readOnly && step === "details" && isNew && (
              <button type="button" className="green" onClick={goToPlanStep}>
                Next: Select Subscription Plan
              </button>
            )}
            {!readOnly && step === "details" && !isNew && (
              <button className="green" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            )}
            {!readOnly && step === "plan" && (
              <>
                {isNew && (
                  <button type="button" onClick={() => setStep("details")}>Back</button>
                )}
                <button type="button" className="green" disabled={saving || !plans.length} onClick={createPendingAndProceedToPayment}>
                  {saving ? "Initializing Payment..." : "Proceed to Payment"}
                </button>
              </>
            )}
            {!readOnly && step === "payment" && (
              <>
                <button type="button" disabled={saving} onClick={() => handlePaymentOutcome("PENDING")}>
                  Keep Pending
                </button>
                <button type="button" className="danger" disabled={saving} onClick={() => handlePaymentOutcome("FAILED")}>
                  Mark Payment Failed
                </button>
                <button type="button" className="green" disabled={saving} onClick={() => handlePaymentOutcome("SUCCESSFUL")}>
                  {saving ? "Confirming..." : "Confirm Payment & Activate"}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Organizations() {
  const [rows, setRows] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [modal, setModal] = useState(null);

  const loadOrganizations = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError("");
    try {
      const [orgRes, planRes] = await Promise.all([
        api.get("/superadmin/organizations", { params: { limit: 100 } }),
        api.get("/superadmin/plans", { params: { planType: "INSTITUTION", isActive: "true" } }),
      ]);
      setRows((orgRes.data?.data || []).map(mapInstitution));
      setPlans(planRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load institutions.");
    } finally {
      if (showSpinner) setLoading(false);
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

  const openPlanOrPayment = async (r, forceSelectPlan = false) => {
    setError("");
    try {
      if (r.planId && !forceSelectPlan) {
        const res = await api.post(`/superadmin/organizations/${r.id}/payment/initiate`, {
          planId: r.planId,
          method: r.paymentMethod || "CARD",
        });
        setModal({
          college: r,
          initialStep: "payment",
          initialCheckout: res.data?.data,
        });
      } else {
        setModal({
          college: r,
          initialStep: "plan",
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to open subscription checkout.");
    }
  };

  const count = (s) => rows.filter((r) => r.status === s).length;
  const stats = [
    ["Total Colleges", rows.length, ""],
    ["Active Colleges", count("Active"), "blue"],
    ["Pending Activation", count("Pending") + count("Inactive"), "amber"],
    ["Suspended Colleges", count("Suspended"), "red"],
  ];

  const shown = rows.filter(
    (r) =>
      `${r.name} ${r.email} ${r.code} ${r.planName}`.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!status || r.status === status) &&
      (!category || r.category === category)
  );

  const handleSaved = async (closeModal = true) => {
    await loadOrganizations(false);
    if (!closeModal) return;
  };

  const approve = async (r) => {
    setError("");
    if (r.planId && r.paymentStatus !== "SUCCESSFUL") {
      return openPlanOrPayment(r);
    }
    try {
      await api.patch(`/superadmin/organizations/${r.id}/approve`);
      await loadOrganizations();
    } catch (err) {
      if (err.response?.status === 402) {
        return openPlanOrPayment(r);
      }
      setError(err.response?.data?.message || err.message || "Failed to approve institution.");
    }
  };

  const toggle = async (r) => {
    if (r.status === "Pending" || r.status === "Inactive") return approve(r);
    setError("");
    const nextStatus = r.status === "Active" ? "SUSPENDED" : "ACTIVE";
    try {
      await api.patch(`/superadmin/organizations/${r.id}/status`, { status: nextStatus });
      await loadOrganizations();
    } catch (err) {
      if (err.response?.status === 402) {
        return openPlanOrPayment(r);
      }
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

      {notice && (
        <div className="card sa-alert-ok" role="status" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")}>Dismiss</button>
        </div>
      )}

      {error && (
        <div className="card sa-alert-err" role="alert">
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
                {["Institution Name", "Admin Contact", "Selected Plan", "Code", "Submitted", "Status", "Actions"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pendingRows.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.name}</b> <small style={{ color: "var(--sa-muted)", display: "block" }}>{r.category}</small></td>
                  <td>{r.adminName ? `${r.adminName} (${r.adminEmail})` : "–"}</td>
                  <td>
                    {r.planName ? (
                      <>
                        <b>{r.planName}</b>
                        <small style={{ color: "var(--sa-muted)", display: "block" }}>
                          {formatInr(r.planPrice)} · {PAYMENT_STATUS_META[r.paymentStatus]?.label || "Payment Pending"}
                        </small>
                      </>
                    ) : (
                      <span style={{ color: "var(--sa-muted)" }}>No plan selected</span>
                    )}
                  </td>
                  <td>{r.code}</td>
                  <td>{r.joined}</td>
                  <td><span className="badge Pending">Pending</span></td>
                  <td>
                    <button type="button" className="sa-approve" onClick={() => approve(r)}>
                      {r.planId ? "Complete Payment" : "Approve"}
                    </button>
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
        <input aria-label="Search colleges" placeholder="Search by name, email, code or plan..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option>Active</option>
          <option>Pending</option>
          <option>Inactive</option>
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
          <p style={{ color: "var(--sa-muted)" }}>Loading institutions...</p>
        ) : (
          <table>
            <thead>
              <tr>
                {["College Name", "Subscription Plan", "Payment", "Code", "Status", "Actions"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const payMeta = r.paymentStatus ? PAYMENT_STATUS_META[r.paymentStatus] : null;
                const needsPayment = r.subscriptionStatus !== "ACTIVE" || r.paymentStatus === "FAILED" || r.paymentStatus === "PENDING";
                return (
                  <tr key={r.id}>
                    <td>
                      <b>{r.name}</b>
                      <small style={{ color: "var(--sa-muted)", display: "block" }}>{r.email || "–"}</small>
                    </td>
                    <td>
                      {r.planName ? (
                        <>
                          <b>{r.planName}</b>
                          <small style={{ color: "var(--sa-muted)", display: "block" }}>
                            {formatInr(r.planPrice)} · {r.selectedModules?.length || 0} modules
                          </small>
                        </>
                      ) : (
                        <span style={{ color: "var(--sa-muted)" }}>Legacy / Custom</span>
                      )}
                    </td>
                    <td>
                      {payMeta ? (
                        <span className="badge" style={{ background: payMeta.bg, color: payMeta.color }}>
                          {payMeta.label}
                        </span>
                      ) : (
                        <span style={{ color: "var(--sa-muted)", fontSize: 12 }}>—</span>
                      )}
                    </td>
                    <td>{r.code}</td>
                    <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                    <td>
                      <button onClick={() => openDetails(r, true)}>View</button>
                      <button onClick={() => openDetails(r, false)}>Edit</button>
                      {(r.status === "Pending" || r.status === "Inactive" || needsPayment) && (
                        <button type="button" className="sa-approve" onClick={() => openPlanOrPayment(r)}>
                          {r.paymentStatus === "FAILED" ? "Retry Payment" : r.planId ? "Pay & Activate" : "Assign Plan"}
                        </button>
                      )}
                      {!(r.status === "Pending" || r.status === "Inactive") && (
                        <>
                          <button type="button" onClick={() => openPlanOrPayment(r, true)}>
                            {r.planId ? "Renew / Upgrade" : "Assign Plan"}
                          </button>
                          <button onClick={() => toggle(r)}>
                            {r.status === "Active" ? "Suspend" : "Activate"}
                          </button>
                        </>
                      )}
                      <button className="danger" onClick={() => remove(r)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
              {!shown.length && (
                <tr>
                  <td colSpan="6">No colleges found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <CollegeModal
          {...modal}
          plans={plans}
          onClose={(msg) => {
            setModal(null);
            if (typeof msg === "string" && msg) setNotice(msg);
          }}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
