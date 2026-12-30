import { useState, useEffect, useRef } from "react";
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardList,
  User,
  LogOut,
  Menu,
  X,
  School,
  CalendarDays,
  Settings,
  ChevronDown,
  Award,
  LifeBuoy,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import NotificationPanel from "../teacher/NotificationPanel";
import EduAIAssistant from "./EduAIAssistant";

import "../../styles/panel-layout.css";
import "../../styles/institution-admin.css";

const iconMap = {
  dashboard: LayoutDashboard,
  "my classes": School,
  "my students": Users,
  students: Users,
  teachers: GraduationCap,
  lessons: BookOpen,
  resources: BookOpen,
  assignments: ClipboardList,
  profile: User,
  classes: School,
  attendance: CalendarDays,
  courses: BookOpen,
  settings: Settings,
  examinations: ClipboardList,
  "live classes": CalendarDays,
};

const MODULE_BY_PATH = {
  "/institution": ["Dashboard"],
  "/institution/people": ["People"],
  "/institution/students": ["People"],
  "/institution/add-teacher": ["People"],
  "/institution/add-student": ["People"],
  "/institution/setup": ["Academic Setup"],
  "/institution/roles": ["Roles & Permissions"],
  "/institution/sponsored": ["Sponsored Courses"],
  "/institution/billing": ["Billing"],
  "/institution/reports": ["Reports"],
  "/institution/support": ["Support"],
  "/institution/settings": ["Settings"],
  "/institution/profile": ["Settings"],
};

const MODULE_ALIASES = {
  Dashboard: ["Dashboard", "Institution Admin Panel: Dashboard"],
  People: [
    "People",
    "Institution Admin Panel: People",
    "Institution Admin Panel: User Management",
    "User Management",
    "Student Management",
    "Teacher Management",
    "Admission Management",
    "Teacher Allocation",
    "Student Enrollment",
  ],
  "Academic Setup": [
    "Academic Setup",
    "Institution Admin Panel: Academic Setup",
    "Institution Admin Panel: Academic Structure",
    "Academic Structure",
    "Department Management",
    "Course Management",
  ],
  "Roles & Permissions": [
    "Roles & Permissions",
    "Institution Admin Panel: Roles & Permissions",
    "Institution Admin Panel: User Management",
    "User Management",
  ],
  "Sponsored Courses": [
    "Sponsored Courses",
    "Institution Admin Panel: Sponsored Courses",
  ],
  Billing: ["Billing", "Institution Admin Panel: Billing", "Fees & Financials"],
  Reports: [
    "Reports",
    "Institution Admin Panel: Reports",
    "Institution Admin Panel: Analytics & Reports",
    "Analytics & Reports",
    "Reports & Analytics",
  ],
  Support: [
    "Support",
    "Institution Admin Panel: Support",
    "Institution Admin Panel: Help & Support",
    "Help & Support",
  ],
  Settings: [
    "Settings",
    "Institution Admin Panel: Settings",
    "Institution Admin Panel: Institution Profile",
    "Institution Profile",
    "API Integrations",
  ],
};

function normalizeModuleName(mod) {
  const clean = String(mod || "").trim();
  return clean.includes(": ") ? clean.split(": ").slice(1).join(": ") : clean;
}

function hasPlanModule(enabledModules = [], required) {
  if (!required || !required.length) return true;
  if (!Array.isArray(enabledModules) || !enabledModules.length) return false;
  const normalizedEnabled = enabledModules.map(normalizeModuleName);
  return required.some((reqMod) => {
    const shortName = normalizeModuleName(reqMod);
    if (enabledModules.includes(reqMod) || normalizedEnabled.includes(shortName)) {
      return true;
    }
    const aliases = MODULE_ALIASES[shortName] || [];
    return aliases.some(
      (alias) =>
        enabledModules.includes(alias) ||
        normalizedEnabled.includes(normalizeModuleName(alias))
    );
  });
}

function getRequiredModulesForPath(pathname) {
  if (!pathname) return null;
  if (pathname in MODULE_BY_PATH) return MODULE_BY_PATH[pathname];
  const sortedKeys = Object.keys(MODULE_BY_PATH).sort((a, b) => b.length - a.length);
  const match = sortedKeys.find(
    (key) => key !== "/institution" && pathname.startsWith(`${key}/`)
  );
  return match ? MODULE_BY_PATH[match] : null;
}

function SubscriptionExpiredRenewBox({ subscriptionCtx, onRenewed }) {
  const [plans, setPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState(subscriptionCtx?.planId || "");
  const [method, setMethod] = useState("CARD");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/institution/subscription/plans")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.plans) ? res.data.plans : [];
        setPlans(list);
        if (!selectedPlanId && list.length) setSelectedPlanId(list[0].id);
      })
      .catch(() => {
        if (active) setError("Unable to load subscription plans.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRenew = async (e) => {
    e.preventDefault();
    if (!selectedPlanId) return;
    setError("");
    setProcessing(true);
    try {
      const checkoutRes = await api.post("/institution/subscription/checkout", {
        planId: selectedPlanId,
        method,
      });
      const order = checkoutRes.data?.data;
      await api.post("/institution/subscription/confirm", {
        orderId: order.orderId,
        transactionCode: order.transactionCode,
        paymentSignature: order.paymentSignature,
        gatewayPaymentId: order.gatewayRef,
        method,
        outcome: "SUCCESSFUL",
      });
      onRenewed();
    } catch (err) {
      setError(err.response?.data?.message || "Payment failed. Subscription remains inactive.");
    } finally {
      setProcessing(false);
    }
  };

  const expiryText = subscriptionCtx?.expiryDate
    ? new Date(subscriptionCtx.expiryDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: 14,
        padding: 28,
        maxWidth: 760,
        margin: "24px auto",
        boxShadow: "0 6px 24px rgba(15, 23, 42, 0.05)",
      }}
    >
      <h2 style={{ margin: "0 0 8px", fontSize: 21, color: "#1e293b" }}>
        Subscription {subscriptionCtx?.status || "EXPIRED"}
      </h2>
      <p style={{ color: "#475569", lineHeight: 1.6, marginTop: 0 }}>
        Your institution plan (<strong>{subscriptionCtx?.planName || "Subscription"}</strong>) expired on{" "}
        <strong>{expiryText}</strong>. Renew or upgrade below to unlock your institution modules and limits.
      </p>

      {error && (
        <div style={{ background: "#fef2f2", color: "#b91c1c", padding: 10, borderRadius: 8, marginBottom: 12 }}>
          {error}
        </div>
      )}

      {loading ? (
        <p style={{ color: "#64748b" }}>Loading available institution plans...</p>
      ) : (
        <form onSubmit={handleRenew}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 16 }}>
            {plans.map((p) => {
              const chosen = selectedPlanId === p.id;
              return (
                <label
                  key={p.id}
                  style={{
                    border: chosen ? "2px solid #6930c3" : "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: 12,
                    cursor: "pointer",
                    background: chosen ? "#f8f7fc" : "#fff",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      type="radio"
                      name="renewPlan"
                      checked={chosen}
                      onChange={() => setSelectedPlanId(p.id)}
                    />
                    <strong>{p.name}</strong>
                  </div>
                  <div style={{ color: "#6930c3", fontWeight: 700, margin: "6px 0" }}>
                    ₹{Number(p.price || 0).toLocaleString("en-IN")} / {p.durationDays} days
                  </div>
                  <div style={{ fontSize: 12, color: "#475569" }}>
                    {p.studentLimit} students · {p.teacherLimit} teachers · {p.courseLimit} courses · {p.storageLimitGb} GB
                  </div>
                </label>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            >
              <option value="CARD">Credit / Debit Card</option>
              <option value="UPI">UPI</option>
              <option value="NETBANKING">NetBanking</option>
            </select>
            <button
              type="submit"
              disabled={processing || !selectedPlanId}
              style={{
                background: "#6930c3",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                padding: "10px 18px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {processing ? "Processing Payment..." : "Complete Payment & Reactivate Plan"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function PanelLayout({ title, links = [] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [subscriptionCtx, setSubscriptionCtx] = useState(null);
  const [loadedUserId, setLoadedUserId] = useState(null);

  const profileRef = useRef(null);

  useEffect(() => {
    if (!user || user.role !== "INSTITUTION_ADMIN") {
      setSubscriptionCtx(null);
      setLoadedUserId(user?.id || "anon");
      return;
    }
    let mounted = true;
    const fetchSub = () => {
      api
        .get("/auth/subscription", { params: { _t: Date.now() } })
        .then((res) => {
          if (mounted) {
            setSubscriptionCtx(res.data?.data || null);
            setLoadedUserId(user.id);
          }
        })
        .catch(() => {
          if (mounted) {
            setSubscriptionCtx(null);
            setLoadedUserId(user.id);
          }
        });
    };
    fetchSub();
    window.addEventListener("focus", fetchSub);
    window.addEventListener("subscription:updated", fetchSub);
    return () => {
      mounted = false;
      window.removeEventListener("focus", fetchSub);
      window.removeEventListener("subscription:updated", fetchSub);
    };
  }, [user?.id, user?.role, location.pathname]);

  const subLoaded =
    user?.role !== "INSTITUTION_ADMIN" || loadedUserId === user?.id;

  const enforcesPlan =
    user?.role === "INSTITUTION_ADMIN" &&
    Boolean(subscriptionCtx) &&
    subscriptionCtx.status !== "NONE";

  const isPathAllowed = (path) => {
    if (!enforcesPlan) return true;
    const required = getRequiredModulesForPath(path);
    if (!required) return true;
    if (!subscriptionCtx.hasActiveSubscription) return false;
    return hasPlanModule(subscriptionCtx.enabledModules, required);
  };

  const visibleLinks =
    user?.role === "INSTITUTION_ADMIN" && !subLoaded
      ? []
      : enforcesPlan
      ? links.filter((link) => isPathAllowed(link.to))
      : links;

  const currentRouteAllowed = isPathAllowed(location.pathname);

  const normalizedTitle = title?.toLowerCase() || "";

  const isTeacher = normalizedTitle.includes("teacher");
  const isStudent = normalizedTitle.includes("student");

  const roleClass = isTeacher
    ? "teacher-theme"
    : isStudent
    ? "student-theme"
    : "institution-theme";

  const userName = user?.name || "User";
  const userEmail = user?.email || "";

  const userInitial = userName.charAt(0).toUpperCase();

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Student theme handling
  useEffect(() => {
    if (!isStudent) return;

    const savedTheme =
      localStorage.getItem("student_theme") || "light";

    const applyTheme = (theme) => {
      const appliedTheme =
        theme === "system"
          ? window.matchMedia(
              "(prefers-color-scheme: dark)"
            ).matches
            ? "dark"
            : "light"
          : theme;

      document.documentElement.dataset.theme = appliedTheme;
    };

    applyTheme(savedTheme);

    const handleThemeChange = (event) => {
      applyTheme(event.detail);
    };

    window.addEventListener(
      "student-theme-change",
      handleThemeChange
    );

    return () => {
      window.removeEventListener(
        "student-theme-change",
        handleThemeChange
      );
    };
  }, [isStudent]);

  // Logout
  function handleLogout() {
    setProfileOpen(false);
    setSidebarOpen(false);

    logout();

    navigate("/login", { replace: true });
  }

  // Sidebar icons
  function getIcon(label) {
    const Icon = iconMap[label.toLowerCase()] || LayoutDashboard;

    return <Icon size={19} strokeWidth={1.8} />;
  }

  // Navigate from profile dropdown
  function navigateFromDropdown(path) {
    setProfileOpen(false);
    navigate(path);
  }

  return (
    <div className={`panel ${roleClass}`}>

      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* =================================
          SIDEBAR
      ================================= */}

      <aside
  className={`sidebar ${isStudent ? "panel-sidebar" : ""} ${
    sidebarOpen ? "sidebar-open" : ""
  }`}
>
        {/* BRAND */}

        <div className="sidebar-brand">
          <div className="brand-icon">
            <GraduationCap size={27} />
          </div>

          <div className="brand-text">
            <h2>Unified LMS</h2>
            <span>Learning Management</span>
          </div>

          <button
            type="button"
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-divider" />

        {/* SIDEBAR NAVIGATION */}

        <div className="sidebar-section">
          <p className="sidebar-label">MAIN MENU</p>

          <nav className="sidebar-nav">
            {visibleLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  isActive
                    ? "nav-link active"
                    : "nav-link"
                }
              >
                <span className="nav-icon">
                  {getIcon(link.label)}
                </span>

                <span className="nav-label">
                  {link.label}
                </span>
              </NavLink>
            ))}
          </nav>

          {enforcesPlan && (
            <div
              style={{
                margin: "12px 10px 0",
                padding: "10px 12px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f8fafc",
                fontSize: 12,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 3 }}>
                {subscriptionCtx.planName || "Institution Plan"}
              </div>
              <div style={{ opacity: 0.9, lineHeight: 1.45 }}>
                {subscriptionCtx.hasActiveSubscription ? (
                  <span style={{ color: "#86efac", fontWeight: 600 }}>
                    Active · Expires{" "}
                    {subscriptionCtx.expiryDate
                      ? new Date(subscriptionCtx.expiryDate).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </span>
                ) : (
                  <span style={{ color: "#fde68a", fontWeight: 600 }}>
                    Subscription {subscriptionCtx.status}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* SIDEBAR BOTTOM */}

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {userInitial}
            </div>

            <div className="sidebar-user-info">
              <h4>{userName}</h4>
              <span>{title}</span>
            </div>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* =================================
          MAIN SECTION
      ================================= */}

      <main className="main-section">

        {/* TOPBAR */}

        <header className="topbar">

          {/* TOPBAR LEFT */}

          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={23} />
            </button>

            <div className="breadcrumb">
              <span>Unified LMS</span>

              <span className="breadcrumb-divider">
                /
              </span>

              <strong>{title}</strong>
            </div>
          </div>

          {/* TOPBAR RIGHT */}

          <div className="topbar-right">

            {/* NOTIFICATION PANEL */}

            <NotificationPanel />

            {/* =================================
                PROFILE DROPDOWN
            ================================= */}

            <div
              className="topbar-profile-wrapper"
              ref={profileRef}
            >
              <button
  type="button"
  className={`topbar-user ${profileOpen ? "profile-active" : ""}`}
  onClick={(event) => {
    event.stopPropagation();
    setProfileOpen((previous) => !previous);
  }}
  aria-expanded={profileOpen}
  aria-haspopup="true"
  aria-label="Toggle profile menu"
>
  <div className="topbar-avatar">
    {userInitial}
  </div>

  <div className="topbar-user-info">
    <strong>{userName}</strong>
    <span>{title}</span>
  </div>

  <ChevronDown
    size={16}
    className={profileOpen ? "profile-chevron-open" : ""}
  />
</button>

              {/* DROPDOWN CONTENT */}

              {profileOpen && (
                <div className="profile-dropdown"
                 onClick={(event) => event.stopPropagation()}>

                  {/* PROFILE INFORMATION */}

                  <div className="profile-dropdown-header">

                    <div className="profile-dropdown-avatar">
                      {userInitial}
                    </div>

                    <div className="profile-dropdown-user-info">
                      <strong title={userName}>
                        {userName}
                      </strong>

                      <span
                        title={userEmail || title}
                      >
                        {userEmail || title}
                      </span>

                      {userEmail && (
                        <small>{title}</small>
                      )}
                    </div>

                  </div>

                  <div className="profile-dropdown-divider" />

                  {/* PROFILE DETAILS */}

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() =>
                      navigateFromDropdown(
                        isStudent
                          ? "/student/profile"
                          : isTeacher
                          ? "/teacher/profile"
                          : "/institution"
                      )
                    }
                  >
                    <User size={17} />
                    <span>Profile Details</span>
                  </button>

                  {/* STUDENT MENU */}

                  {isStudent && (
                    <>
                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() =>
                          navigateFromDropdown(
                            "/student/courses"
                          )
                        }
                      >
                        <BookOpen size={17} />
                        <span>My Courses</span>
                      </button>

                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() =>
                          navigateFromDropdown(
                            "/student/certificates"
                          )
                        }
                      >
                        <Award size={17} />
                        <span>My Certificates</span>
                      </button>

                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() =>
                          navigateFromDropdown(
                            "/student/help"
                          )
                        }
                      >
                        <LifeBuoy size={17} />
                        <span>Support &amp; Help</span>
                      </button>

                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() =>
                          navigateFromDropdown(
                            "/student/settings"
                          )
                        }
                      >
                        <Settings size={17} />
                        <span>Settings</span>
                      </button>
                    </>
                  )}

                  {/* TEACHER MENU */}

                  {isTeacher && (
                    <>
                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() =>
                          navigateFromDropdown(
                            "/teacher/certificates"
                          )
                        }
                      >
                        <Award size={17} />
                        <span>My Certificates</span>
                      </button>

                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() =>
                          navigateFromDropdown(
                            "/teacher/courses"
                          )
                        }
                      >
                        <BookOpen size={17} />
                        <span>My Courses</span>
                      </button>
                    </>
                  )}

                  <div className="profile-dropdown-divider" />

                  {/* LOGOUT */}

                  <button
                    type="button"
                    className="profile-dropdown-item logout-item"
                    onClick={handleLogout}
                  >
                    <LogOut size={17} />
                    <span>Logout</span>
                  </button>

                </div>
              )}
            </div>

          </div>
        </header>

        {/* =================================
            PAGE CONTENT
        ================================= */}

        <section className="page-content">

          <div className="signed-in">
            Welcome back, {userName}!
          </div>

          {!subLoaded ? null : enforcesPlan && !subscriptionCtx?.hasActiveSubscription ? (
            <SubscriptionExpiredRenewBox
              subscriptionCtx={subscriptionCtx}
              onRenewed={() => window.dispatchEvent(new Event("subscription:updated"))}
            />
          ) : currentRouteAllowed ? (
            <Outlet context={{ subscriptionCtx }} />
          ) : visibleLinks.length > 0 ? (
            <Navigate to={visibleLinks[0].to} replace />
          ) : (
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 14,
                padding: 28,
                maxWidth: 620,
                margin: "24px auto",
                boxShadow: "0 6px 24px rgba(15, 23, 42, 0.05)",
              }}
            >
              <h2 style={{ margin: "0 0 10px", fontSize: 20, color: "#1e293b" }}>
                No Modules Enabled
              </h2>
              <p style={{ color: "#475569", lineHeight: 1.6, margin: 0 }}>
                Your active subscription ({subscriptionCtx?.planName}) does not currently have any modules allocated. Contact your Super Admin.
              </p>
            </div>
          )}

        </section>
      </main>

      {/* =================================
          ROLE-BASED EDUAI ASSISTANT
      ================================= */}

      {(isTeacher || isStudent) && (
        <EduAIAssistant
          role={isTeacher ? "TEACHER" : "STUDENT"}
        />
      )}

    </div>
  );
}
