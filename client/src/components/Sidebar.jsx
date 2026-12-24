import React from "react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "students", label: "Students", icon: "👥" },
  { id: "courses", label: "Courses", icon: "📖" },
  { id: "calendar", label: "Calendar", icon: "📅" },
  { id: "finance", label: "Finance", icon: "🏛" },
  { id: "insights", label: "Insights", icon: "◔" },
  { id: "security", label: "Security", icon: "🔒" },
  { id: "reports", label: "Reports", icon: "📊" },
  { id: "admin", label: "Administration", icon: "⚙" },
  { id: "settings", label: "Settings", icon: "◎" }
];

export default function Sidebar({ activeTab, setActiveTab, collapsed, setCollapsed, pendingCount }) {
  return (
    <aside className={`lms-sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-header">
        <div className="brand-box">
          <span className="brand-logo">E!</span>
          {!collapsed && (
            <div>
              <div className="brand-title">ONLINE COURSES</div>
              <div className="brand-sub">Edu Insight LMS</div>
            </div>
          )}
        </div>
        <button
          className="collapse-btn"
          onClick={() => setCollapsed((prev) => !prev)}
          title="Toggle Sidebar"
        >
          {collapsed ? "»" : "«"}
        </button>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeTab === item.id ? "active" : ""}`}
            onClick={() => setActiveTab(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            {!collapsed && <span className="nav-label">{item.label}</span>}
            {!collapsed && item.id === "admin" && pendingCount > 0 && (
              <span className="badge">{pendingCount}</span>
            )}
          </button>
        ))}
      </nav>
    </aside>
  );
}