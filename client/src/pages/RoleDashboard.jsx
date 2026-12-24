import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { PANEL_MODULES } from "../data/subscriptionCatalog";

const roleNames = {
  SUPER_ADMIN: "Super Admin",
  SUPPORT_ADMIN: "Support Admin",
  INSTITUTION_ADMIN: "Institution Administrator",
  TEACHER: "Teacher",
  STUDENT: "Student",
  INDIVIDUAL_LEARNER: "Individual Learner",
  INSTRUCTOR: "Independent Instructor",
};

function matchesPanelModule(enabledModules = [], panel, item) {
  if (!Array.isArray(enabledModules) || !enabledModules.length) return false;
  return enabledModules.includes(`${panel}: ${item}`) || enabledModules.includes(item);
}

function RoleDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [subCtx, setSubCtx] = useState(null);
  const [loadingSub, setLoadingSub] = useState(true);

  useEffect(() => {
    let mounted = true;
    api
      .get("/auth/subscription")
      .then((res) => {
        if (mounted) setSubCtx(res.data?.data || null);
      })
      .catch(() => {
        if (mounted) setSubCtx(null);
      })
      .finally(() => {
        if (mounted) setLoadingSub(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const panelName =
    user?.role === "TEACHER"
      ? "Teacher Panel"
      : user?.role === "STUDENT"
      ? "Student Panel"
      : null;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F8F8FA",
        padding: "50px 8%",
        fontFamily: '"DM Sans", system-ui, sans-serif',
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ color: "#210F45", margin: 0 }}>
            Welcome, {user?.firstName || user?.name}!
          </h1>
          <p style={{ marginTop: "8px", color: "#64748B" }}>
            Signed in as <strong>{roleNames[user?.role] || user?.role}</strong>
          </p>
        </div>
        <button
          onClick={handleLogout}
          style={{
            padding: "10px 22px",
            border: "none",
            borderRadius: "10px",
            background: "#6930C3",
            color: "#FFFFFF",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>

      {!loadingSub && subCtx && subCtx.status !== "NONE" && (
        <div
          style={{
            marginTop: "28px",
            padding: "26px",
            background: "#FFFFFF",
            borderRadius: "16px",
            border: "1px solid #E5E7EB",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h2 style={{ margin: 0, color: "#210F45", fontSize: 20 }}>
                Subscription Plan: {subCtx.planName}
              </h2>
              <p style={{ margin: "4px 0 0", color: "#64748B", fontSize: 13.5 }}>
                Status: <strong>{subCtx.status}</strong> · {subCtx.billingDuration || "MONTHLY"} ·{" "}
                {subCtx.daysRemaining ?? 0} days remaining
              </p>
            </div>
            <span
              style={{
                padding: "6px 14px",
                borderRadius: 999,
                background: subCtx.hasActiveSubscription ? "#DCFCE7" : "#FEF3C7",
                color: subCtx.hasActiveSubscription ? "#166534" : "#92400E",
                fontWeight: 700,
                fontSize: 12.5,
              }}
            >
              {subCtx.hasActiveSubscription ? "Active Plan" : "Restricted / Inactive"}
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 14,
              marginTop: 18,
            }}
          >
            {subCtx.scope === "INSTRUCTOR" ? (
              <>
                <div style={{ padding: 14, borderRadius: 12, background: "#F8F7FC", border: "1px solid #E9E5F2" }}>
                  <span style={{ fontSize: 12, color: "#64748B", display: "block" }}>Public Courses</span>
                  <strong style={{ fontSize: 20, color: "#210F45" }}>
                    {subCtx.usage?.courses ?? 0} / {subCtx.limits?.courses ?? 0}
                  </strong>
                  <small style={{ display: "block", color: "#5B21B6" }}>
                    {subCtx.remaining?.courses ?? 0} courses remaining
                  </small>
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: "#F8F7FC", border: "1px solid #E9E5F2" }}>
                  <span style={{ fontSize: 12, color: "#64748B", display: "block" }}>Storage Used</span>
                  <strong style={{ fontSize: 20, color: "#210F45" }}>
                    {subCtx.usage?.storageGb ?? 0} / {subCtx.limits?.storageGb ?? 0} GB
                  </strong>
                  <small style={{ display: "block", color: "#5B21B6" }}>
                    {subCtx.remaining?.storageGb ?? 0} GB remaining
                  </small>
                </div>
              </>
            ) : (
              <>
                <div style={{ padding: 14, borderRadius: 12, background: "#F8F7FC", border: "1px solid #E9E5F2" }}>
                  <span style={{ fontSize: 12, color: "#64748B", display: "block" }}>Institution Students</span>
                  <strong style={{ fontSize: 20, color: "#210F45" }}>
                    {subCtx.usage?.students ?? 0} / {subCtx.limits?.students ?? 0}
                  </strong>
                  <small style={{ display: "block", color: "#5B21B6" }}>
                    {subCtx.remaining?.students ?? 0} remaining
                  </small>
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: "#F8F7FC", border: "1px solid #E9E5F2" }}>
                  <span style={{ fontSize: 12, color: "#64748B", display: "block" }}>Institution Courses</span>
                  <strong style={{ fontSize: 20, color: "#210F45" }}>
                    {subCtx.usage?.courses ?? 0} / {subCtx.limits?.courses ?? 0}
                  </strong>
                  <small style={{ display: "block", color: "#5B21B6" }}>
                    {subCtx.remaining?.courses ?? 0} remaining
                  </small>
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: "#F8F7FC", border: "1px solid #E9E5F2" }}>
                  <span style={{ fontSize: 12, color: "#64748B", display: "block" }}>Storage Capacity</span>
                  <strong style={{ fontSize: 20, color: "#210F45" }}>
                    {subCtx.usage?.storageGb ?? 0} / {subCtx.limits?.storageGb ?? 0} GB
                  </strong>
                  <small style={{ display: "block", color: "#5B21B6" }}>
                    {subCtx.remaining?.storageGb ?? 0} GB remaining
                  </small>
                </div>
              </>
            )}
          </div>

          {panelName && PANEL_MODULES[panelName] && (
            <div style={{ marginTop: 20 }}>
              <h3 style={{ margin: "0 0 10px", fontSize: 15, color: "#210F45" }}>
                {panelName} — Module Access
              </h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {PANEL_MODULES[panelName].map((mod) => {
                  const enabled =
                    subCtx.hasActiveSubscription &&
                    matchesPanelModule(subCtx.enabledModules, panelName, mod);
                  return (
                    <span
                      key={mod}
                      style={{
                        padding: "5px 12px",
                        borderRadius: 999,
                        fontSize: 12.5,
                        fontWeight: 600,
                        background: enabled ? "#DCFCE7" : "#F1F5F9",
                        color: enabled ? "#166534" : "#64748B",
                      }}
                    >
                      {enabled ? "✓" : "🔒"} {mod}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default RoleDashboard;
