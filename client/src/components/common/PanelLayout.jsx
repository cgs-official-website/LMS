import { useState } from "react";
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
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import NotificationPanel from "../teacher/NotificationPanel";
import EduAIAssistant from "./EduAIAssistant";
import "../../styles/panel-layout.css";

const iconMap = {
  dashboard: LayoutDashboard,
  "my classes": School,
  "my students": Users,
  students: Users,
  teachers: GraduationCap,
  lessons: BookOpen,
  assignments: ClipboardList,
  profile: User,
  classes: School,
  attendance: CalendarDays,
  courses: BookOpen,
  settings: Settings,
};

export default function PanelLayout({ title, links = [] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const normalizedTitle = title?.toLowerCase() || "";

  const roleClass = normalizedTitle.includes("teacher")
    ? "teacher-theme"
    : normalizedTitle.includes("student")
    ? "student-theme"
    : "institution-theme";
  
    const isTeacher = normalizedTitle.includes("teacher");
const isStudent = normalizedTitle.includes("student");

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  function getIcon(label) {
    const Icon = iconMap[label.toLowerCase()] || LayoutDashboard;
    return <Icon size={19} strokeWidth={1.8} />;
  }

  return (
    <div className={`panel ${roleClass}`}>
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <GraduationCap size={27} />
          </div>

          <div className="brand-text">
            <h2>Unified LMS</h2>
            <span>Learning Management</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-divider" />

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
                  isActive ? "nav-link active" : "nav-link"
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

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="sidebar-user-info">
              <h4>{user?.name || "User"}</h4>
              <span>{title}</span>
            </div>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN SECTION */}
      <main className="main-section">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={23} />
            </button>

            <div className="breadcrumb">
              <span>Unified LMS</span>
              <span className="breadcrumb-divider">/</span>
              <strong>{title}</strong>
            </div>
          </div>

          {/* TOP NAVIGATION */}
          <div className="topbar-right">
            <NotificationPanel />

            <div className="topbar-user">
              <div className="topbar-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div className="topbar-user-info">
                <strong>{user?.name || "User"}</strong>
                <span>{title}</span>
              </div>

              <ChevronDown size={16} />
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <section className="page-content">
          <div className="signed-in">
            Welcome back, {user?.name || "User"}!
          </div>

          <Outlet />
        </section>
      </main>
       {/* ROLE-BASED EDUAI ASSISTANT */}
      {(isTeacher || isStudent) && (
        <EduAIAssistant
          role={isTeacher ? "TEACHER" : "STUDENT"}
        />
      )}
    </div>
  );
}