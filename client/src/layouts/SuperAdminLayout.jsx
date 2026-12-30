import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CreditCard,
  GraduationCap,
  Layers,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Mail,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import "../styles/superadmin.css";

const NAV_ITEMS = [
  { to: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { to: "organizations", label: "Organizations", icon: Building2 },
  { to: "courses", label: "Courses", icon: BookOpen },
  { to: "users", label: "Users", icon: Users },
  { to: "instructors", label: "Instructors", icon: UserCheck },
  { to: "notifications", label: "Notifications", icon: Bell },
  { to: "plans", label: "Plans", icon: Layers },
  { to: "payments", label: "Payments", icon: CreditCard },
  { to: "reports", label: "Reports", icon: BarChart3 },
  { to: "support", label: "Support", icon: LifeBuoy },
  { to: "email-templates", label: "Email Templates", icon: Mail },
  { to: "settings", label: "Settings", icon: Settings },
];

const ROUTE_META = [
  { match: "/superadmin/organizations", title: "Organizations", sub: "Approve, onboard, and manage partner institutions" },
  { match: "/superadmin/courses", title: "Course Management", sub: "Create courses and review instructor submissions" },
  { match: "/superadmin/users", title: "User Management", sub: "Search accounts, roles, and activation status" },
  { match: "/superadmin/instructors", title: "Instructors", sub: "Manage instructor profiles and pending requests" },
  { match: "/superadmin/notifications", title: "Notifications", sub: "Real-time platform activity and audit alerts" },
  { match: "/superadmin/plans", title: "Subscription Plans", sub: "Configure institution and instructor plan tiers" },
  { match: "/superadmin/payments", title: "Payment Management", sub: "Monitor platform transactions and revenue" },
  { match: "/superadmin/reports", title: "Reports & Analytics", sub: "Inspect enrollments, revenue, and export data" },
  { match: "/superadmin/support", title: "Support Desk", sub: "Review and respond to institution support tickets" },
  { match: "/superadmin/email-templates", title: "Email Templates", sub: "Manage automated login and onboarding emails" },
  { match: "/superadmin/settings", title: "System Settings", sub: "Configure platform identity, maintenance, and region" },
  { match: "/superadmin/dashboard", title: "Super Admin Dashboard", sub: "Your centralized Unified LMS control overview" },
];

const formatNotifTime = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function SuperAdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const pageMeta =
    ROUTE_META.find((r) => location.pathname.startsWith(r.match)) ||
    ROUTE_META[ROUTE_META.length - 1];
  const {
    notifications,
    unreadCount,
    streamConnected,
    latestAlert,
    dismissLatestAlert,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const displayName = user?.name || "Super Admin";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "SA";

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem("lms_sa_dark") === "1";
    } catch {
      return false;
    }
  });

  const searchRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem("lms_sa_dark", dark ? "1" : "0");
    } catch {
      /* ignore storage errors */
    }
    document.body.classList.toggle("sa-body-dark", dark);
    return () => document.body.classList.remove("sa-body-dark");
  }, [dark]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  // Close popovers on outside click or Escape
  useEffect(() => {
    const onDown = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const matchedModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [query]);

  const recentNotifications = useMemo(
    () => notifications.slice(0, 8),
    [notifications]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications({}, { silent: true }).catch(() => {});
    setTimeout(() => setRefreshing(false), 650);
  };

  const handleNotifClick = async (item) => {
    if (!item.isRead) {
      await markAsRead(item.id).catch(() => {});
    }
    setNotifOpen(false);
    navigate(item.actionUrl || "/superadmin/notifications");
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter" && matchedModules.length) {
      e.preventDefault();
      navigate(`/superadmin/${matchedModules[0].to}`);
      setQuery("");
      setSearchOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className={`sa sa-shell${dark ? " dark" : ""}`}>
      {mobileOpen && (
        <div
          className="sa-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sa-side${mobileOpen ? " open" : ""}`} aria-label="Super Admin navigation">
        <div className="sa-brand-row">
          <div className="sa-brand">
            <span className="sa-logo">
              <GraduationCap size={20} />
            </span>
            <div className="sa-brand-text">
              <span className="sa-brand-name">
                Unified<span>LMS</span>
              </span>
              <span className="sa-brand-role">Super Admin Portal</span>
            </div>
          </div>
          <button
            type="button"
            className="sa-mobile-close"
            aria-label="Close sidebar"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sa-nav">
          <span className="sa-nav-section-label">Platform Control</span>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={`/superadmin/${to}`}>
              <Icon size={18} className="sa-nav-ico" />
              <span>{label}</span>
              {to === "notifications" && unreadCount > 0 && (
                <span className="sa-side-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sa-side-foot">
          <div className="sa-side-user">
            <span className="sa-side-av">{initials}</span>
            <div>
              <b>{displayName}</b>
              <span>{user?.email || "Super Admin"}</span>
            </div>
          </div>
          <button
            type="button"
            className="sa-logout"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="sa-workspace">
        <header className="sa-topbar">
          <div className="sa-topbar-left">
            <button
              type="button"
              className="sa-menu-btn"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </button>

            <div className="sa-topbar-title">
              <h2>{pageMeta.title}</h2>
              <p>{pageMeta.sub}</p>
            </div>
          </div>

          <div className="sa-topbar-right">
            <div className="sa-search-wrap" ref={searchRef}>
              <Search size={16} className="sa-search-ico" />
              <input
                type="search"
                value={query}
                placeholder="Search modules..."
                aria-label="Search modules"
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
              />
              {searchOpen && (
                <div className="sa-search-menu" role="listbox" aria-label="Matching modules">
                  {matchedModules.length ? (
                    matchedModules.map(({ to, label, icon: Icon }) => (
                      <button
                        key={to}
                        type="button"
                        onClick={() => {
                          navigate(`/superadmin/${to}`);
                          setQuery("");
                          setSearchOpen(false);
                        }}
                      >
                        <Icon size={15} />
                        <span>{label}</span>
                      </button>
                    ))
                  ) : (
                    <div className="sa-search-empty">No matching modules</div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className={`sa-icon-btn${refreshing ? " spinning" : ""}`}
              onClick={handleRefresh}
              title="Refresh data"
              aria-label="Refresh"
            >
              <RefreshCw size={17} />
            </button>

            <button
              type="button"
              className="sa-icon-btn"
              onClick={() => setDark((d) => !d)}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div className="sa-notif-wrap" ref={notifRef}>
              <button
                type="button"
                className="sa-icon-btn"
                onClick={() => setNotifOpen((o) => !o)}
                title={streamConnected ? "Live Notifications (Connected)" : "Notifications"}
                aria-label="Notifications"
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span className="sa-notif-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="sa-notif-pop">
                  <div className="sa-notif-head">
                    <div className="sa-notif-head-title">
                      <b>Notifications</b>
                      <span
                        className={`sa-stream-dot${streamConnected ? " on" : ""}`}
                        title={streamConnected ? "Real-time stream connected" : "Connecting"}
                      />
                    </div>
                    <div className="sa-notif-head-actions">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          className="sa-notif-markall"
                          onClick={() => markAllAsRead().catch(() => {})}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="sa-notif-scroll">
                    {recentNotifications.length ? (
                      recentNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          className={`sa-notif-item${n.isRead ? "" : " unread"}`}
                          onClick={() => handleNotifClick(n)}
                        >
                          <div className="sa-notif-item-top">
                            <b>{n.title}</b>
                            {n.requestStatus && (
                              <span
                                className={`sa-notif-pill p-${String(n.requestStatus).toLowerCase()}`}
                              >
                                {n.requestStatus}
                              </span>
                            )}
                          </div>
                          <span className="sa-notif-msg">{n.message}</span>
                          <div className="sa-notif-meta">
                            <span>
                              {n.actorName || n.actorEmail || "System"}
                              {n.actorEmail && n.actorName ? ` • ${n.actorEmail}` : ""}
                            </span>
                            <time>{formatNotifTime(n.createdAt)}</time>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="sa-notif-empty">No notifications yet.</div>
                    )}
                  </div>

                  <div className="sa-notif-foot">
                    <button
                      type="button"
                      className="sa-notif-history-btn"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate("/superadmin/notifications");
                      }}
                    >
                      View Notification History
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="sa-main">
          {latestAlert && (
            <div className="sa-live-toast" role="status" aria-live="polite">
              <div className="sa-live-toast-body">
                <div className="sa-live-toast-top">
                  <strong>{latestAlert.title}</strong>
                  {latestAlert.requestStatus && (
                    <span
                      className={`sa-notif-pill p-${String(latestAlert.requestStatus).toLowerCase()}`}
                    >
                      {latestAlert.requestStatus}
                    </span>
                  )}
                </div>
                <p>{latestAlert.message}</p>
                <small>
                  {latestAlert.actorName || "User"}
                  {latestAlert.actorEmail ? ` (${latestAlert.actorEmail})` : ""} •{" "}
                  {formatNotifTime(latestAlert.createdAt)}
                </small>
              </div>
              <div className="sa-live-toast-actions">
                <button
                  type="button"
                  className="sa-live-view"
                  onClick={() => {
                    dismissLatestAlert();
                    handleNotifClick(latestAlert);
                  }}
                >
                  View
                </button>
                <button
                  type="button"
                  className="sa-live-close"
                  aria-label="Dismiss notification"
                  onClick={dismissLatestAlert}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
