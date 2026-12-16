import { useState } from "react";
import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  School,
  Users,
  BookOpen,
  ClipboardList,
  FileCheck,
  ClipboardCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Brain,
  BookMarked,
  FolderOpen,
  UserRound,
  LogOut,
  Menu,
  X,
  GraduationCap,
  ChevronRight,
  Search,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import EduAIAssistant from "../components/common/EduAIAssistant";
import NotificationPanel from "../components/teacher/NotificationPanel";

import "../styles/teacher/teacher.css";

const navigation = [
  {
    heading: "OVERVIEW",
    items: [
      { label: "Dashboard", path: "/teacher", icon: LayoutDashboard, end: true },
    ],
  },
  {
    heading: "TEACHING",
    items: [
      { label: "My Classes", path: "/teacher/classes", icon: School },
      { label: "My Students", path: "/teacher/students", icon: Users },
      { label: "Lessons", path: "/teacher/lessons", icon: BookOpen },
      { label: "Assignments", path: "/teacher/assignments", icon: ClipboardList },
      { label: "Assessments", path: "/teacher/assessments", icon: FileCheck },
      { label: "Gradebook", path: "/teacher/gradebook", icon: ClipboardCheck },
    ],
  },
  {
    heading: "CLASSROOM",
    items: [
      { label: "Attendance", path: "/teacher/attendance", icon: CalendarDays },
      { label: "Timetable", path: "/teacher/timetable", icon: CalendarDays },
      { label: "Performance", path: "/teacher/performance", icon: ChartNoAxesCombined },
    ],
  },
  {
    heading: "STUDENT SUPPORT",
    items: [
      { label: "Remedial Learning", path: "/teacher/remedial-learning", icon: Brain },
      { label: "Absent Catch-up", path: "/teacher/absent-catchup", icon: BookMarked },
    ],
  },
  {
    heading: "RESOURCES",
    items: [
      { label: "Learning Resources", path: "/teacher/resources", icon: FolderOpen },
      { label: "My Profile", path: "/teacher/profile", icon: UserRound },
    ],
  },
];

export default function TeacherLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  const currentPage =
    navigation
      .flatMap((group) => group.items)
      .find((item) =>
        item.end
          ? location.pathname === item.path
          : location.pathname.startsWith(item.path)
      )?.label || "Teacher Portal";

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const initials = user?.name
    ?.split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "T";

  return (
    <div className="teacher-app">

      {sidebarOpen && (
        <button
          className="teacher-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      {/* SIDEBAR */}
      <aside className={`teacher-sidebar ${sidebarOpen ? "open" : ""}`}>

        <div className="teacher-brand">
          <div className="teacher-brand-icon">
            <GraduationCap size={27} />
          </div>

          <div>
            <h2>Unified LMS</h2>
            <span>TEACHER PORTAL</span>
          </div>

          <button
            className="teacher-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="teacher-sidebar-divider" />

        <nav className="teacher-navigation">

          {navigation.map((group) => (
            <div className="teacher-nav-group" key={group.heading}>

              <p className="teacher-nav-heading">
                {group.heading}
              </p>

              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `teacher-nav-link ${isActive ? "active" : ""}`
                    }
                  >
                    <Icon size={19} strokeWidth={1.8} />

                    <span>{item.label}</span>

                    <ChevronRight
                      size={15}
                      className="teacher-nav-arrow"
                    />
                  </NavLink>
                );
              })}

            </div>
          ))}

        </nav>

        <div className="teacher-sidebar-bottom">

          <div className="teacher-sidebar-user">
            <div className="teacher-avatar">
              {initials}
            </div>

            <div className="teacher-user-details">
              <strong>{user?.name || "Teacher"}</strong>
              <span>Teacher</span>
            </div>
          </div>

          <button
            className="teacher-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>

        </div>

      </aside>

      {/* MAIN AREA */}
      <main className="teacher-main">

        <header className="teacher-topbar">

          <div className="teacher-topbar-left">

            <button
              className="teacher-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={23} />
            </button>

            <div className="teacher-breadcrumb">
              <span>Teacher Portal</span>
              <ChevronRight size={15} />
              <strong>{currentPage}</strong>
            </div>

          </div>

          <div className="teacher-topbar-right">

            <div className="teacher-search">
              <Search size={18} />

              <input
                type="search"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <NotificationPanel />

            <div className="teacher-topbar-profile">
              <div className="teacher-topbar-avatar">
                {initials}
              </div>

              <div>
                <strong>{user?.name || "Teacher"}</strong>
                <span>Teacher</span>
              </div>
            </div>

          </div>

        </header>

        <section className="teacher-page-content">
          <Outlet />
        </section>

      </main>

      <EduAIAssistant role="TEACHER" />

    </div>
  );
}