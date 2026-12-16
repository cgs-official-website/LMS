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
import { useCourses } from "../context/CourseContext";
import { useSupport } from "../context/SupportContext";
import "../styles/superadmin.css";

const NAV_ITEMS = [
  { to: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { to: "organizations", label: "Organizations", icon: Building2 },
  { to: "courses", label: "Courses", icon: BookOpen },
  { to: "users", label: "Users", icon: Users },
  { to: "instructors", label: "Instructors", icon: UserCheck },
  { to: "plans", label: "Plans", icon: Layers },
  { to: "payments", label: "Payments", icon: CreditCard },
  { to: "reports", label: "Reports", icon: BarChart3 },
  { to: "support", label: "Support", icon: LifeBuoy },
  { to: "settings", label: "Settings", icon: Settings },
];

export default function SuperAdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { courses } = useCourses();
  const { reports } = useSupport();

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

  const pendingCourses = useMemo(
    () => courses.filter((c) => c.status === "Pending").length,
    [courses]
  );
  const openReports = useMemo(
    () => reports.filter((r) => r.status === "Open" || r.status === "In Review").length,
    [reports]
  );

  const notifications = useMemo(
    () => [
      {
        id: "courses",
        title: `${pendingCourses} course${pendingCourses === 1 ? "" : "s"} awaiting review`,
        meta: "Course Management",
        to: "/superadmin/courses",
      },
      {
        id: "reports",
        title: `${openReports} institution report${openReports === 1 ? "" : "s"} need attention`,
        meta: "Support & Reports",
        to: "/superadmin/support",
      },
    ],
    [pendingCourses, openReports]
  );

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 650);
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
    navigate("/");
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
              <GraduationCap size={19} />
            </span>
            <span className="sa-brand-name">Unified LMS</span>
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

        <div className="sa-hq-card">
          <span className="sa-hq-ico">
            <Building2 size={17} />
          </span>
          <div>
            <b>Unified LMS HQ</b>
            <span>SUPER ADMIN</span>
          </div>
        </div>

        <nav className="sa-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={`/superadmin/${to}`}>
              <Icon size={18} className="sa-nav-ico" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sa-side-foot">
          <div className="sa-side-user">
            <span className="sa-side-av">S</span>
            <div>
              <b>Super Admin</b>
              <span>SUPER ADMIN</span>
            </div>
          </div>
          <button
            type="button"
            className="sa-logout"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={18} />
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
          </div>

          <div className="sa-topbar-right">
            <button
              type="button"
              className={`sa-icon-btn${refreshing ? " spinning" : ""}`}
              onClick={handleRefresh}
              title="Refresh data"
              aria-label="Refresh"
            >
              <RefreshCw size={18} />
            </button>

            <button
              type="button"
              className="sa-icon-btn"
              onClick={() => setDark((d) => !d)}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="sa-notif-wrap" ref={notifRef}>
              <button
                type="button"
                className="sa-icon-btn"
                onClick={() => setNotifOpen((o) => !o)}
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {(pendingCourses > 0 || openReports > 0) && <span className="sa-dot" />}
              </button>

              {notifOpen && (
                <div className="sa-notif-pop">
                  <div className="sa-notif-head">
                    <b>Notifications</b>
                    <span>{pendingCourses + openReports} active</span>
                  </div>
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="sa-notif-item"
                      onClick={() => {
                        navigate(n.to);
                        setNotifOpen(false);
                      }}
                    >
                      <b>{n.title}</b>
                      <span>{n.meta}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="sa-profile">
              <div className="sa-profile-text">
                <b>Super Admin</b>
                <span>Unified LMS</span>
              </div>
              <span className="sa-profile-av">SA</span>
            </div>
          </div>
        </header>

        <main className="sa-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
