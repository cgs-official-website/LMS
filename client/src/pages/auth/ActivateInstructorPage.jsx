import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, CreditCard, Eye, EyeOff, KeyRound } from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { getRoleRoute } from "../../routes/roleRoutes";
import "../../styles/auth.css";

function ActivateInstructorPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const token = searchParams.get("token") || "";

  const [verifying, setVerifying] = useState(true);
  const [applicant, setApplicant] = useState(null);
  const [tokenError, setTokenError] = useState("");
  const [tokenExpired, setTokenExpired] = useState(false);

  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CARD");
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [verifiedSub, setVerifiedSub] = useState(null);
  const [verifiedTxnCode, setVerifiedTxnCode] = useState("");

  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [activatedEmail, setActivatedEmail] = useState("");

  useEffect(() => {
    let mounted = true;
    if (!token) {
      setTokenError("Activation link is missing a valid token.");
      setTokenExpired(false);
      setVerifying(false);
      return;
    }

    setVerifying(true);
    setTokenExpired(false);
    api
      .get("/auth/activate-instructor/verify", { params: { token } })
      .then((res) => {
        if (!mounted) return;
        const data = res.data;
        setApplicant(data);
        setPaymentVerified(Boolean(data?.paymentVerified));
        setVerifiedSub(data?.subscription || null);
        if (Array.isArray(data?.plans) && data.plans.length) {
          const preferred = data.selectedPlanId && data.plans.some((p) => p.id === data.selectedPlanId)
            ? data.selectedPlanId
            : data.plans[0].id;
          setSelectedPlanId(preferred);
        }
        setTokenError("");
      })
      .catch((err) => {
        if (!mounted) return;
        const data = err.response?.data || {};
        setTokenExpired(Boolean(data.expired || err.response?.status === 410));
        setTokenError(
          data.message || "This activation link is invalid or has expired."
        );
      })
      .finally(() => {
        if (mounted) setVerifying(false);
      });

    return () => {
      mounted = false;
    };
  }, [token]);

  const handleResend = async (e) => {
    e?.preventDefault();
    setResendError("");
    setResendMessage("");

    if (!tokenExpired && !resendEmail.trim()) {
      return setResendError("Enter your registered instructor email address.");
    }

    setResending(true);
    try {
      const payload =
        tokenExpired && token && !resendEmail.trim()
          ? { token }
          : { email: resendEmail.trim() };
      const res = await api.post("/auth/activate-instructor/resend", payload);
      setResendMessage(
        res.data?.message || "A new 48-hour activation link has been sent to your registered email."
      );
    } catch (err) {
      setResendError(
        err.response?.data?.message || "Failed to send a new activation link."
      );
    } finally {
      setResending(false);
    }
  };

  const handlePlanPayment = async (e) => {
    e.preventDefault();
    setPaymentError("");
    if (!selectedPlanId) {
      return setPaymentError("Please select an instructor subscription plan.");
    }

    setPaying(true);
    try {
      const checkoutRes = await api.post("/auth/activate-instructor/checkout", {
        token,
        planId: selectedPlanId,
        method: paymentMethod,
      });

      const order = checkoutRes.data;
      const verifyRes = await api.post("/auth/activate-instructor/verify-payment", {
        token,
        orderId: order.orderId,
        transactionCode: order.transactionCode,
        paymentSignature: order.paymentSignature,
        gatewayPaymentId: order.gatewayRef,
      });

      setPaymentVerified(Boolean(verifyRes.data?.paymentVerified));
      setVerifiedSub(verifyRes.data?.subscription || null);
      setVerifiedTxnCode(verifyRes.data?.transactionCode || order.transactionCode);
    } catch (err) {
      setPaymentError(
        err.response?.data?.message || "Payment verification failed. Please try again."
      );
    } finally {
      setPaying(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!paymentVerified) {
      return setError("Complete subscription payment before activating your account.");
    }
    if (password.length < 8) {
      return setError("Password must be at least 8 characters long.");
    }
    if (password.length > 72) {
      return setError("Password cannot exceed 72 characters.");
    }
    if (password !== confirmPassword) {
      return setError("Passwords do not match.");
    }

    setSubmitting(true);
    try {
      const res = await api.post("/auth/activate-instructor", {
        token,
        password,
        confirmPassword,
      });
      if (res.data?.token && res.data?.user) {
        setSession(res.data.token, res.data.user);
        navigate(getRoleRoute(res.data.user.role), { replace: true });
        return;
      }
      setActivatedEmail(res.data?.email || applicant?.email || "");
    } catch (err) {
      const data = err.response?.data || {};
      if (data.expired || err.response?.status === 410) {
        setTokenExpired(true);
        setTokenError(data.message || "Your 48-hour activation link has expired.");
      } else {
        setError(data.message || "Failed to activate your instructor account.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const plans = applicant?.plans || [];
  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || null;

  return (
    <div className="auth-page">
      <div className="auth-card register-card">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-icon">U</span>
          <span>
            Unified<span>LMS</span>
          </span>
        </Link>

        <div className="auth-heading">
          <div className="auth-icon">
            {paymentVerified ? <KeyRound size={28} /> : <CreditCard size={28} />}
          </div>
          <h1>
            {activatedEmail
              ? "Instructor Account Active"
              : paymentVerified
              ? "Set Your Password"
              : "Select Instructor Plan & Activate"}
          </h1>
          <p>
            {activatedEmail
              ? "Your subscription payment is verified and your account is active."
              : paymentVerified
              ? "Choose a password to complete activation and access your Instructor Dashboard."
              : "Your instructor request was approved. Select a subscription plan and verify payment before activating."}
          </p>
        </div>

        {verifying && (
          <p style={{ textAlign: "center", color: "#64748b" }}>
            Verifying your activation link...
          </p>
        )}

        {!verifying && tokenError && (
          <>
            <div className="auth-error" role="alert">
              {tokenError}
            </div>

            {resendMessage && (
              <div className="auth-success" role="status">
                {resendMessage}
              </div>
            )}
            {resendError && (
              <div className="auth-error" role="alert">
                {resendError}
              </div>
            )}

            <form onSubmit={handleResend}>
              {!tokenExpired && (
                <div className="auth-field">
                  <label htmlFor="resend-email">Registered Email Address</label>
                  <input
                    id="resend-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your approved instructor email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    required
                  />
                </div>
              )}
              <button type="submit" className="auth-submit" disabled={resending}>
                {resending ? "Sending Activation Link..." : "Request New Activation Link"}
              </button>
            </form>
          </>
        )}

        {!verifying && !tokenError && activatedEmail && (
          <>
            <div className="auth-success" role="status">
              Your Instructor account ({activatedEmail}) is active! Sign in using your registered email to open your Instructor Dashboard.
            </div>
            <Link
              to="/login"
              className="auth-submit"
              style={{ display: "grid", placeItems: "center", textDecoration: "none" }}
            >
              Sign In on LMS Login
            </Link>
          </>
        )}

        {!verifying && !tokenError && !activatedEmail && applicant && !paymentVerified && (
          <form onSubmit={handlePlanPayment}>
            <div className="auth-field">
              <label>Approved Applicant</label>
              <input type="text" value={`${applicant.name} (${applicant.email})`} disabled />
            </div>

            {paymentError && (
              <div className="auth-error" role="alert">
                {paymentError}
              </div>
            )}

            <div className="auth-field">
              <label>Step 1: Select Instructor Subscription Plan</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {plans.map((p) => {
                  const chosen = selectedPlanId === p.id;
                  return (
                    <label
                      key={p.id}
                      style={{
                        display: "block",
                        padding: 14,
                        borderRadius: 12,
                        border: chosen ? "2px solid #6D28D9" : "1px solid #E5E7EB",
                        background: chosen ? "#F8F7FC" : "#FFFFFF",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <input
                            type="radio"
                            name="planId"
                            value={p.id}
                            checked={chosen}
                            onChange={() => setSelectedPlanId(p.id)}
                            style={{ width: 16, height: 16 }}
                          />
                          <strong>{p.name}</strong>
                        </span>
                        <strong style={{ color: "#6D28D9" }}>
                          ₹{Number(p.price).toLocaleString("en-IN")} / {String(p.billingDuration).toLowerCase()}
                        </strong>
                      </div>
                      <small style={{ display: "block", marginTop: 4, color: "#4C1D95", fontWeight: 600 }}>
                        {p.courseLimit ?? 10} public courses · {p.storageLimitGb ?? 25} GB storage · {p.durationDays} days
                      </small>
                      {p.description && (
                        <small style={{ display: "block", marginTop: 4, color: "#64748B", fontWeight: 400 }}>
                          {p.description}
                        </small>
                      )}
                      {Array.isArray(p.modules) && p.modules.length > 0 && (
                        <small style={{ display: "block", marginTop: 4, color: "#475569", fontWeight: 500 }}>
                          Features: {p.modules.join(", ")}
                        </small>
                      )}
                    </label>
                  );
                })}
                {!plans.length && (
                  <p style={{ color: "#64748B", margin: 0 }}>
                    No active instructor subscription plans found. Contact Super Admin.
                  </p>
                )}
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="pay-method">Payment Method</label>
              <select
                id="pay-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CARD">Credit / Debit Card</option>
                <option value="UPI">UPI Instant Payment</option>
                <option value="NETBANKING">Net Banking</option>
              </select>
            </div>

            <button
              type="submit"
              className="auth-submit"
              disabled={paying || !selectedPlanId}
            >
              {paying
                ? "Verifying Payment..."
                : selectedPlan
                ? `Pay ₹${Number(selectedPlan.price || 0).toLocaleString("en-IN")} & Verify Subscription`
                : "Complete Subscription Payment"}
            </button>
          </form>
        )}

        {!verifying && !tokenError && !activatedEmail && applicant && paymentVerified && (
          <form onSubmit={handleSubmit}>
            <div className="auth-success" role="status">
              <CheckCircle2 size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Subscription Payment Verified ({verifiedSub?.plan?.name || "Active Plan"}
              {verifiedTxnCode ? ` · ${verifiedTxnCode}` : ""}).
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="act-email">Registered Email (Login ID)</label>
              <input
                id="act-email"
                type="email"
                autoComplete="username"
                value={applicant.email}
                disabled
              />
            </div>

            <div className="auth-field">
              <label htmlFor="act-password">New Password</label>
              <div className="password-input">
                <input
                  id="act-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a password (min 8 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="act-confirm">Confirm Password</label>
              <input
                id="act-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? "Activating Account..." : "Set Password & Activate Account"}
            </button>
          </form>
        )}

        <Link to="/login" className="auth-back">
          Back to Common LMS Login
        </Link>
      </div>
    </div>
  );
}

export default ActivateInstructorPage;
