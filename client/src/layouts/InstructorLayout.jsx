import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  BookOpen,
  ClipboardList,
  DollarSign,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Star,
  Users,
  Video,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { instructorApi } from "../services/instructorApi";
import { AvatarInitials, NotificationBell } from "../components/dashboard/DashboardShared";

import "../styles/dashboard-shared.css";
import "../styles/instructor.css";

const navItems = [
  { to: "/instructor/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/instructor/courses", label: "My Courses", icon: BookOpen },
  { to: "/instructor/assignments", label: "Assignments", icon: ClipboardList },
  { to: "/instructor/quizzes", label: "Quizzes", icon: HelpCircle },
  { to: "/instructor/live-classes", label: "Live Classes", icon: Video },
  { to: "/instructor/learners", label: "Learners", icon: Users },
  { to: "/instructor/discussions", label: "Q&A Discussions", icon: MessageSquare },
  { to: "/instructor/certificates", label: "Certificates", icon: Award },
  { to: "/instructor/earnings", label: "Earnings & Payouts", icon: DollarSign },
  { to: "/instructor/reviews", label: "Reviews", icon: Star },
  { to: "/instructor/announcements", label: "Announcements", icon: Megaphone },
];

const routeMeta = [
  { match: "/instructor/courses/", title: "Course Builder", sub: "Shape curriculum, lessons, and approval status" },
  { match: "/instructor/courses", title: "My Courses", sub: "Create, edit, and submit courses for approval" },
  { match: "/instructor/assignments", title: "Assignments & Evaluation", sub: "Create tasks and grade learner submissions" },
  { match: "/instructor/quizzes", title: "Quiz Management", sub: "Create auto-graded assessments and MCQs" },
  { match: "/instructor/live-classes", title: "Live Classes", sub: "Schedule Zoom, Google Meet, or Jitsi sessions" },
  { match: "/instructor/learners", title: "Learners", sub: "Track enrollments and learner progress" },
  { match: "/instructor/discussions", title: "Q&A Discussions", sub: "Answer learner questions across your courses" },
  { match: "/instructor/certificates", title: "Certificates", sub: "View and issue completion credentials" },
  { match: "/instructor/earnings", title: "Earnings & Payouts", sub: "Revenue, commission fees, and transactions" },
  { match: "/instructor/reviews", title: "Reviews & Ratings", sub: "See feedback from your learners" },
  { match: "/instructor/announcements", title: "Announcements", sub: "Broadcast updates to enrolled learners" },
  { match: "/instructor/dashboard", title: "Instructor Dashboard", sub: "Overview of your teaching studio" },
];

function InstructorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifData, setNotifData] = useState({ unreadCount: 0, notifications: [] });

  const meta = routeMeta.find((r) => location.pathname.startsWith(r.match)) || routeMeta[routeMeta.length - 1];

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    instructorApi
      .getNotifications()
      .then((data) => {
        if (active) setNotifData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleMarkRead = async (notificationId) => {
    try {
      await instructorApi.markNotificationRead(notificationId);
      setNotifData((prev) => ({
        unreadCount: Math.max(0, prev.unreadCount - 1),
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, isRead: true } : n
        ),
      }));
    } catch {
      // ignore notification read failures
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/instructor/courses?search=${encodeURIComponent(q)}` : "/instructor/courses");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="dash-shell theme-instructor">
      <div
        className={`dash-sidebar-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`dash-sidebar ${sidebarOpen ? "open" : ""}`}>
        <Link to="/instructor/dashboard" className="dash-sidebar-brand">
          <div className="dash-brand-mark">U</div>
          <div className="dash-brand-text">
            <span className="dash-brand-name">
              Unified<span>LMS</span>
            </span>
            <span className="dash-brand-role">Instructor Studio</span>
          </div>
        </Link>

        <nav className="dash-sidebar-nav" aria-label="Instructor navigation">
          <span className="dash-nav-section-label">Teaching Workspace</span>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `dash-nav-link ${isActive ? "active" : ""}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="dash-sidebar-footer">
          <div className="dash-sidebar-user">
            <AvatarInitials name={user?.name || "Instructor"} size={38} accent />
            <div className="dash-sidebar-user-meta">
              <strong>{user?.name || "Instructor"}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
          <button type="button" className="dash-logout-btn" onClick={handleLogout}>
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="dash-menu-toggle"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="dash-topbar-title">
              <h2>{meta.title}</h2>
              <p>{meta.sub}</p>
            </div>
          </div>

          <div className="dash-topbar-right">
            <form className="dash-topbar-search" onSubmit={handleSearchSubmit}>
              <Search size={16} />
              <input
                type="text"
                placeholder="Search my courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>

            <NotificationBell
              notifications={notifData.notifications}
              unreadCount={notifData.unreadCount}
              onMarkRead={handleMarkRead}
              onViewAll={() => navigate("/instructor/announcements")}
            />

            <Link to="/instructor/courses?create=1" className="dash-btn dash-btn-accent dash-btn-sm">
              <Plus size={15} />
              New Course
            </Link>
          </div>
        </header>

        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default InstructorLayout;
