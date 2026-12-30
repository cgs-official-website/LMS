import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  BookOpen,
  ClipboardList,
  DollarSign,
  HelpCircle,
  LayoutDashboard,
  LifeBuoy,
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
import api, { API_BASE_URL } from "../services/api";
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
  { to: "/instructor/support", label: "Support", icon: LifeBuoy },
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
  { match: "/instructor/support", title: "Support & Help Desk", sub: "Submit reports and track Super Admin responses" },
  { match: "/instructor/dashboard", title: "Instructor Dashboard", sub: "Overview of your teaching studio" },
];

function InstructorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifData, setNotifData] = useState({ unreadCount: 0, notifications: [] });
  const [liveToast, setLiveToast] = useState(null);
  const [subCtx, setSubCtx] = useState(null);

  const meta = routeMeta.find((r) => location.pathname.startsWith(r.match)) || routeMeta[routeMeta.length - 1];

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    const loadSubscription = () => {
      api
        .get("/auth/subscription")
        .then((res) => {
          if (active) setSubCtx(res.data?.data || null);
        })
        .catch(() => {});
    };
    loadSubscription();
    window.addEventListener("instructor:live-refresh", loadSubscription);
    return () => {
      active = false;
      window.removeEventListener("instructor:live-refresh", loadSubscription);
    };
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    const fetchNotifs = () =>
      instructorApi
        .getNotifications()
        .then((data) => {
          if (active) setNotifData(data);
        })
        .catch(() => {});

    fetchNotifs();

    let cancelled = false;
    let reconnectTimer = null;
    let toastTimer = null;
    let controller = null;
    let attempt = 0;

    const handleSseBlock = (block) => {
      if (!block || !block.trim()) return;
      let eventName = "message";
      const dataLines = [];

      for (const rawLine of block.split(/\r?\n/)) {
        if (!rawLine || rawLine.startsWith(":")) continue;
        if (rawLine.startsWith("event:")) {
          eventName = rawLine.slice(6).trim();
        } else if (rawLine.startsWith("data:")) {
          dataLines.push(rawLine.slice(5).trimStart());
        }
      }

      if (!dataLines.length) return;
      let payload;
      try {
        payload = JSON.parse(dataLines.join("\n"));
      } catch {
        return;
      }

      if (eventName === "init") {
        if (!active) return;
        setNotifData({
          unreadCount: Number(payload?.unreadCount ?? 0),
          notifications: Array.isArray(payload?.items) ? payload.items : [],
        });
      } else if (eventName === "notification") {
        if (!active) return;
        setNotifData((prev) => ({
          unreadCount: prev.unreadCount + (payload?.isRead ? 0 : 1),
          notifications: prev.notifications.some((n) => n.id === payload.id)
            ? prev.notifications
            : [payload, ...prev.notifications],
        }));
        setLiveToast(payload);
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          if (active) setLiveToast(null);
        }, 6500);
        window.dispatchEvent(new CustomEvent("instructor:live-refresh", { detail: payload }));
      } else if (eventName === "refresh") {
        fetchNotifs();
        window.dispatchEvent(new CustomEvent("instructor:live-refresh", { detail: payload }));
      }
    };

    const connectStream = async () => {
      const token = localStorage.getItem("unified_lms_token");
      if (!token || cancelled) return;

      controller = new AbortController();
      try {
        const res = await fetch(`${API_BASE_URL}/instructor/notifications/stream`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "text/event-stream",
          },
          signal: controller.signal,
        });
        if (res.status === 401 || res.status === 403) {
          cancelled = true;
          if (res.status === 401 && typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("auth:unauthorized"));
          }
          return;
        }
        if (!res.ok || !res.body) throw new Error(`SSE status ${res.status}`);

        attempt = 0;
        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split(/\r?\n\r?\n/);
          buffer = chunks.pop() || "";
          for (const chunk of chunks) {
            handleSseBlock(chunk);
          }
        }
      } catch (err) {
        if (err?.name === "AbortError" || cancelled) return;
      }

      if (!cancelled) {
        const delayMs = Math.min(15000, 1500 * Math.pow(2, attempt));
        attempt += 1;
        reconnectTimer = setTimeout(connectStream, delayMs);
      }
    };

    connectStream();

    return () => {
      active = false;
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (toastTimer) clearTimeout(toastTimer);
      if (controller) controller.abort();
    };
  }, []);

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
          {subCtx && subCtx.status !== "NONE" && (
            <div
              style={{
                marginBottom: 10,
                padding: "9px 11px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f8fafc",
                fontSize: 11.5,
                lineHeight: 1.5,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                <span>{subCtx.planName || "Instructor Plan"}</span>
                <span style={{ color: subCtx.hasActiveSubscription ? "#86efac" : "#fca5a5" }}>
                  {subCtx.hasActiveSubscription ? `${subCtx.daysRemaining ?? 0}d left` : subCtx.status}
                </span>
              </div>
              <div style={{ opacity: 0.9 }}>
                Courses: <b>{subCtx.usage?.courses ?? 0}/{subCtx.limits?.courses ?? 0}</b> · Storage:{" "}
                <b>{subCtx.usage?.storageGb ?? 0}/{subCtx.limits?.storageGb ?? 0} GB</b>
              </div>
            </div>
          )}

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
          {liveToast && (
            <div
              className={`dash-alert ${
                liveToast.requestStatus === "REJECTED" ? "error" : "success"
              }`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div>
                <strong>{liveToast.title}</strong>
                {liveToast.message ? ` — ${liveToast.message}` : ""}
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                {liveToast.actionUrl && (
                  <button
                    type="button"
                    className="dash-btn dash-btn-outline dash-btn-sm"
                    onClick={() => {
                      const target = liveToast.actionUrl;
                      setLiveToast(null);
                      navigate(target);
                    }}
                  >
                    View
                  </button>
                )}
                <button
                  type="button"
                  className="dash-icon-btn"
                  onClick={() => setLiveToast(null)}
                  aria-label="Dismiss notification"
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

export default InstructorLayout;
