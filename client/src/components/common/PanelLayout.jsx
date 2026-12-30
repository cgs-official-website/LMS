import { useState, useEffect, useRef } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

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

export default function PanelLayout({ title, links = [] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const profileRef = useRef(null);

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
            {links.map((link) => (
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

          <Outlet />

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
