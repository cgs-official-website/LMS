import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "../styles/superadmin.css";

const links = [["support", "Help & Support", "Institution Admin Panel: Help & Support"]];

function isModuleEnabled(enabledModules = [], requiredModule) {
  if (!Array.isArray(enabledModules) || !enabledModules.length) return false;
  if (enabledModules.includes(requiredModule)) return true;
  const shortName = requiredModule.includes(": ")
    ? requiredModule.split(": ").slice(1).join(": ")
    : requiredModule;
  return enabledModules.includes(shortName);
}

export default function InstitutionAdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [subscriptionCtx, setSubscriptionCtx] = useState(null);
  const [loadingSub, setLoadingSub] = useState(true);

  const refreshSubscription = useCallback(async () => {
    setLoadingSub(true);
    try {
      const res = await api.get("/institution-admin/subscription");
      setSubscriptionCtx(res.data?.data || null);
    } catch {
      setSubscriptionCtx(null);
    } finally {
      setLoadingSub(false);
    }
  }, []);

  useEffect(() => {
    refreshSubscription();
  }, [refreshSubscription]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const hasPlanRecord = subscriptionCtx && subscriptionCtx.status !== "NONE";

  return (
    <div className="sa">
      <aside>
        <h2>Institution Admin</h2>
        {links.map(([to, label, moduleKey]) => {
          const locked =
            hasPlanRecord &&
            (!subscriptionCtx.hasActiveSubscription ||
              (subscriptionCtx.enabledModules?.length > 0 &&
                !isModuleEnabled(subscriptionCtx.enabledModules, moduleKey)));
          return (
            <NavLink key={to} to={`/institution-admin/${to}`}>
              {label} {locked ? "🔒" : ""}
            </NavLink>
          );
        })}

        {subscriptionCtx && subscriptionCtx.status !== "NONE" && (
          <div
            style={{
              margin: "16px 6px",
              padding: "12px",
              borderRadius: 12,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              fontSize: 12,
            }}
          >
            <strong style={{ display: "block", color: "#0b1d3a", marginBottom: 4 }}>
              {subscriptionCtx.planName || "Plan"}
            </strong>
            <div style={{ color: subscriptionCtx.hasActiveSubscription ? "#059669" : "#b45309", fontWeight: 700 }}>
              {subscriptionCtx.status} · {subscriptionCtx.daysRemaining ?? 0}d left
            </div>
            <div style={{ marginTop: 6, color: "#475569", lineHeight: 1.5 }}>
              Students left: <b>{subscriptionCtx.remaining?.students ?? 0}</b>
              <br />
              Courses left: <b>{subscriptionCtx.remaining?.courses ?? 0}</b>
              <br />
              Storage left: <b>{subscriptionCtx.remaining?.storageGb ?? 0} GB</b>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          style={{ width: "100%", marginTop: 12 }}
        >
          Logout
        </button>
      </aside>
      <main>
        <Outlet context={{ subscriptionCtx, loadingSub, refreshSubscription, isModuleEnabled }} />
      </main>
    </div>
  );
}
