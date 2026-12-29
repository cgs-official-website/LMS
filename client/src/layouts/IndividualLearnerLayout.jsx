import React, { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  Bell,
  BookOpen,
  ClipboardList,
  Compass,
  CreditCard,
  Heart,
  HelpCircle,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Video,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { learnerApi } from "../services/learnerApi";
import { AvatarInitials, NotificationBell } from "../components/dashboard/DashboardShared";

import "../styles/dashboard-shared.css";
import "../styles/learner.css";

const navItems = [
  { to: "/learner/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/learner/explore", label: "Explore Courses", icon: Compass },
  { to: "/learner/my-courses", label: "My Courses", icon: BookOpen },
  { to: "/learner/assignments", label: "Assignments", icon: ClipboardList },
  { to: "/learner/quizzes", label: "Quizzes", icon: HelpCircle },
  { to: "/learner/live-classes", label: "Live Classes", icon: Video },
  { to: "/learner/wishlist", label: "Wishlist", icon: Heart },
  { to: "/learner/certificates", label: "Certificates", icon: Award },
  { to: "/learner/history", label: "Learning History", icon: History },
  { to: "/learner/payments", label: "Payments", icon: CreditCard },
  { to: "/learner/announcements", label: "Updates", icon: Bell },
];

const routeMeta = [
  { match: "/learner/courses/", title: "Course Player", sub: "Learn at your own pace and track lesson completion" },
  { match: "/learner/explore", title: "Explore Courses", sub: "Discover courses created by independent instructors" },
  { match: "/learner/my-courses", title: "My Courses", sub: "Continue active courses and review completed ones" },
  { match: "/learner/assignments", title: "My Assignments", sub: "Submit coursework and review instructor feedback" },
  { match: "/learner/quizzes", title: "Quizzes & Assessments", sub: "Attempt quizzes and check instant scores" },
  { match: "/learner/live-classes", title: "Live Classes", sub: "Join upcoming live sessions with instructors" },
  { match: "/learner/wishlist", title: "My Wishlist", sub: "Saved courses for future enrollment" },
  { match: "/learner/certificates", title: "Certificates", sub: "View and download your earned credentials" },
  { match: "/learner/history", title: "Learning History", sub: "Timeline of your completed activities" },
  { match: "/learner/payments", title: "Payment History", sub: "Receipts for your paid course enrollments" },
  { match: "/learner/announcements", title: "Updates & Announcements", sub: "Latest course news and milestones" },
  { match: "/learner/dashboard", title: "Learner Dashboard", sub: "Your personalized learning overview" },
];

function IndividualLearnerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifData, setNotifData] = useState({ unreadCount: 0, notifications: [] });
  const [notifLoading, setNotifLoading] = useState(true);

  const meta = routeMeta.find((r) => location.pathname.startsWith(r.match)) || routeMeta[routeMeta.length - 1];

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const data = await learnerApi.getNotifications();
      setNotifData(data);
    } catch {
      // ignore initial bell fetch errors; individual views handle retries
    } finally {
      setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = useCallback(async (notificationId) => {
    await learnerApi.markNotificationRead(notificationId);
    setNotifData((prev) => {
      const target = prev.notifications.find((n) => n.id === notificationId);
      const dec = target && !target.isRead ? 1 : 0;
      return {
        unreadCount: Math.max(0, prev.unreadCount - dec),
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, isRead: true } : n
        ),
      };
    });
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    await learnerApi.markAllNotificationsRead();
    setNotifData((prev) => ({
      unreadCount: 0,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/learner/explore?search=${encodeURIComponent(q)}` : "/learner/explore");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="dash-shell theme-individual-learner">
      <div
        className={`dash-sidebar-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`dash-sidebar ${sidebarOpen ? "open" : ""}`}>
        <Link to="/learner/dashboard" className="dash-sidebar-brand">
          <div className="dash-brand-mark">U</div>
          <div className="dash-brand-text">
            <span className="dash-brand-name">
              Unified<span>LMS</span>
            </span>
            <span className="dash-brand-role">Learner Portal</span>
          </div>
        </Link>

        <nav className="dash-sidebar-nav" aria-label="Learner navigation">
          <span className="dash-nav-section-label">Learning Hub</span>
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
                {item.to === "/learner/announcements" && notifData.unreadCount > 0 && (
                  <span className="dash-nav-link-badge">{notifData.unreadCount}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="dash-sidebar-footer">
          <div className="dash-sidebar-user">
            <AvatarInitials name={user?.name || "Learner"} size={38} />
            <div className="dash-sidebar-user-meta">
              <strong>{user?.name || "Learner"}</strong>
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
        <header className="dash-topbar lrn-no-print">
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
                placeholder="Find a course..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>

            <NotificationBell
              notifications={notifData.notifications}
              unreadCount={notifData.unreadCount}
              onMarkRead={handleMarkRead}
              onViewAll={() => navigate("/learner/announcements")}
            />

            <Link to="/learner/explore" className="dash-btn dash-btn-primary dash-btn-sm">
              <Compass size={15} />
              Explore
            </Link>
          </div>
        </header>

        <main className="dash-content">
          <Outlet
            context={{
              notifData,
              notifLoading,
              refreshNotifications: loadNotifications,
              markNotificationRead: handleMarkRead,
              markAllNotificationsRead: handleMarkAllRead,
            }}
          />
        </main>
      </div>
    </div>
  );
}

export default IndividualLearnerLayout;
