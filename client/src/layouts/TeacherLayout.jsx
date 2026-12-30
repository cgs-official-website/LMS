import { useState, useRef, useEffect, useMemo } from "react";

import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  ClipboardCheck,
  Radio,
  Bell,
  BarChart3,
  TrendingUp,
  FolderOpen,
  Settings,
  Award,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Search,
  GraduationCap,
  ChevronRight,
  UserCircle,
  LifeBuoy,
  BookOpen,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

import EduAIAssistant from "../components/common/EduAIAssistant";
import NotificationPanel from "../components/teacher/NotificationPanel";

import "../styles/teacher/teacher.css";
import "../styles/teacher/teacher-dark.css";
/*
|--------------------------------------------------------------------------
| TEACHER SIDEBAR MODULES
|--------------------------------------------------------------------------
| moduleKey must match the module names configured by Institution Admin.
*/

const navigation = [
  {
    heading: "MAIN MENU",
    items: [
      {
        label: "Dashboard",
        path: "/teacher",
        icon: LayoutDashboard,
        end: true,
        alwaysVisible: true,
      },
      {
        label: "Create Course",
        path: "/teacher/create-course",
        icon: PlusCircle,
        moduleKey: "createCourse",
      },
      {
        label: "Assessments",
        path: "/teacher/assessments",
        icon: ClipboardList,
        moduleKey: "assessments",
      },
      {
        label: "Gradebook",
        path: "/teacher/gradebook",
        icon: ClipboardCheck,
        moduleKey: "gradebook",
      },
      {
        label: "Live Classes",
        path: "/teacher/live-classes",
        icon: Radio,
        moduleKey: "liveClasses",
      },
    ],
  },

  {
    heading: "INSIGHTS",
    items: [
      {
        label: "Notifications",
        path: "/teacher/notifications",
        icon: Bell,
        moduleKey: "notifications",
      },
      {
        label: "Analytics",
        path: "/teacher/analytics",
        icon: BarChart3,
        moduleKey: "analytics",
      },
      {
        label: "Performance",
        path: "/teacher/performance",
        icon: TrendingUp,
        moduleKey: "performance",
      },
    ],
  },

  {
    heading: "MORE",
    items: [
      {
        label: "Resources",
        path: "/teacher/resources",
        icon: FolderOpen,
        moduleKey: "resources",
      },
      {
        label: "Settings",
        path: "/teacher/settings",
        icon: Settings,
        alwaysVisible: true,
      },
      {
        label: "Help & Support",
        path: "/teacher/help",
        icon: LifeBuoy,
        alwaysVisible: true,
      },
    ],
  },
];

export default function TeacherLayout() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const profileRef = useRef(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [teacherTheme, setTeacherTheme] = useState(
    () => localStorage.getItem("teacher_theme") || "LIGHT"
  );

  // Institution-enabled teacher modules
  const [moduleAccess, setModuleAccess] = useState({});

  const [permissionLoading, setPermissionLoading] = useState(true);

  /*
  |--------------------------------------------------------------------------
  | FETCH TEACHER MODULE PERMISSIONS
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let active = true;

    async function fetchModuleAccess() {
      try {
        setPermissionLoading(true);

        const response = await api.get("/teacher/module-access");

        if (!active) return;

        const accessData = response.data?.moduleAccess || response.data || {};

        setModuleAccess(accessData);
      } catch (error) {
        console.error(
          "Unable to load teacher module permissions:",
          error
        );

        if (active) {
          setModuleAccess({});
        }
      } finally {
        if (active) {
          setPermissionLoading(false);
        }
      }
    }

    fetchModuleAccess();

    return () => {
      active = false;
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | FILTER SIDEBAR MODULES
  |--------------------------------------------------------------------------
  */

  const visibleNavigation = useMemo(() => {
    return navigation
      .map((group) => {
        const visibleItems = group.items.filter((item) => {
          if (item.alwaysVisible) {
            return true;
          }

          if (!item.moduleKey) {
            return true;
          }

          return moduleAccess[item.moduleKey] === true;
        });

        return {
          ...group,
          items: visibleItems,
        };
      })
      .filter((group) => group.items.length > 0);
  }, [moduleAccess]);

  /*
  |--------------------------------------------------------------------------
  | THEME MANAGEMENT
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const applyTheme = (theme) => {
      const selectedTheme = theme || "SYSTEM";

      setTeacherTheme(selectedTheme);

      document.documentElement.setAttribute(
        "data-teacher-theme",
        selectedTheme.toLowerCase()
      );

      localStorage.setItem("teacher_theme", selectedTheme);
    };

    function handleThemeChange(event) {
      applyTheme(event.detail);
    }

    window.addEventListener(
      "teacher-theme-change",
      handleThemeChange
    );

    return () => {
      window.removeEventListener(
        "teacher-theme-change",
        handleThemeChange
      );
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | CURRENT PAGE NAME
  |--------------------------------------------------------------------------
  */

  const currentPage =
    visibleNavigation
      .flatMap((group) => group.items)
      .find((item) =>
        item.end
          ? location.pathname === item.path
          : location.pathname.startsWith(item.path)
      )?.label || "Teacher Portal";

  /*
  |--------------------------------------------------------------------------
  | PROFILE INITIALS
  |--------------------------------------------------------------------------
  */

  const initials =
    user?.name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "T";

  /*
  |--------------------------------------------------------------------------
  | CLOSE PROFILE DROPDOWN WHEN CLICKING OUTSIDE
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | PROFILE NAVIGATION
  |--------------------------------------------------------------------------
  */

  function handleProfileNavigation(path) {
    navigate(path);
    setProfileOpen(false);
  }

  /*
  |--------------------------------------------------------------------------
  | LOGOUT
  |--------------------------------------------------------------------------
  */

  function handleLogout() {
    setProfileOpen(false);
    logout();
    navigate("/login", { replace: true });
  }

  /*
  |--------------------------------------------------------------------------
  | COMPONENT UI
  |--------------------------------------------------------------------------
  */

  return (
    <div
      className="teacher-app"
      data-theme={teacherTheme.toLowerCase()}
    >
      {/* MOBILE SIDEBAR OVERLAY */}

      {sidebarOpen && (
        <button
          className="teacher-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`teacher-sidebar ${
          sidebarOpen ? "open" : ""
        }`}
      >
        {/* BRAND */}

        <div className="teacher-brand">
          <div className="teacher-brand-icon">
            <GraduationCap size={29} />
          </div>

          <div>
            <h2>Unified LMS</h2>
            <span>Learning Management</span>
          </div>

          <button
            className="teacher-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* NAVIGATION */}

        <nav className="teacher-navigation">
          {permissionLoading ? (
            <div className="teacher-nav-loading">
              Loading modules...
            </div>
          ) : (
            visibleNavigation.map((group) => (
              <div
                className="teacher-nav-group"
                key={group.heading}
              >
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
                        `teacher-nav-link ${
                          isActive ? "active" : ""
                        }`
                      }
                    >
                      <Icon size={19} strokeWidth={1.9} />

                      <span>{item.label}</span>

                      <ChevronRight
                        className="teacher-nav-arrow"
                        size={15}
                      />
                    </NavLink>
                  );
                })}
              </div>
            ))
          )}
        </nav>
        <div className="teacher-sidebar-promo">
          <div className="promo-trophy">🏆</div>

          <strong>Inspire. Teach. Grow.</strong>

          <p>
            Empowering learners for a better tomorrow.
          </p>

          <NavLink to="/teacher/resources">
            View Resources
            <ChevronRight size={15} />
          </NavLink>
        </div>
        <div className="teacher-sidebar-bottom">
  <div className="teacher-sidebar-user">
    <div className="teacher-sidebar-avatar">{initials}</div>
    <div>
      <strong>{user?.name || "Teacher"}</strong>
      <span>Teacher</span>
    </div>
  </div>

  <button type="button" onClick={handleLogout}>
    <LogOut size={18} />
    Logout
  </button>
</div>

        {/* SIDEBAR PROMO */}

        
      </aside>

      {/* MAIN CONTENT */}

      <main className="teacher-main">
        {/* TOPBAR */}

        <header className="teacher-topbar">
          <div className="teacher-topbar-left">
            <button
              className="teacher-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={23} />
            </button>

            <div className="teacher-breadcrumb">
              <span>Teacher Portal</span>

              <ChevronRight size={15} />

              <strong>{currentPage}</strong>
            </div>
          </div>

          {/* TOPBAR RIGHT */}

          <div className="teacher-topbar-right">
            {/* SEARCH */}

            <div className="teacher-search">
              <Search size={18} />

              <input
                type="search"
                placeholder="Search courses, students, or features..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

            {/* NOTIFICATIONS */}

            <NotificationPanel />

            {/* PROFILE */}

            <div
              className="teacher-profile-wrapper"
              ref={profileRef}
            >
              <button
                className="teacher-topbar-profile"
                onClick={() =>
                  setProfileOpen((value) => !value)
                }
                aria-expanded={profileOpen}
              >
                <div className="teacher-topbar-avatar">
                  {user?.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt="Teacher"
                    />
                  ) : (
                    initials
                  )}
                </div>

                <div className="teacher-profile-text">
                  <strong>
                    {user?.name || "Teacher"}
                  </strong>

                  <span>Teacher</span>
                </div>

                <ChevronDown
                  size={17}
                  className={
                    profileOpen
                      ? "profile-arrow open"
                      : "profile-arrow"
                  }
                />
              </button>

              {/* PROFILE DROPDOWN */}

              {profileOpen && (
                <div className="teacher-profile-dropdown">
                  <div className="profile-dropdown-heading">
                    <div className="teacher-topbar-avatar">
                      {user?.profileImage ? (
                        <img
                          src={user.profileImage}
                          alt="Teacher"
                        />
                      ) : (
                        initials
                      )}
                    </div>

                    <div>
                      <strong>
                        {user?.name || "Teacher"}
                      </strong>

                      <span>
                        {user?.email || "Teacher account"}
                      </span>
                    </div>
                  </div>

                  <div className="profile-dropdown-divider" />

                  <button
                    onClick={() =>
                      handleProfileNavigation(
                        "/teacher/profile"
                      )
                    }
                  >
                    <UserCircle size={18} />
                    Profile Details
                  </button>

                  <button
                    onClick={() =>
                      handleProfileNavigation(
                        "/teacher/certificates"
                      )
                    }
                  >
                    <Award size={18} />
                    My Certificates
                  </button>

                  <button
                    onClick={() =>
                      handleProfileNavigation(
                        "/teacher/courses"
                      )
                    }
                  >
                    <BookOpen size={18} />
                    My Courses
                  </button>

                  <button onClick={() => handleProfileNavigation("/teacher/help")}>
  <LifeBuoy size={18} />
  Help &amp; Support
</button>

                  <button
                    onClick={() =>
                      handleProfileNavigation(
                        "/teacher/settings"
                      )
                    }
                  >
                    <Settings size={18} />
                    Settings
                  </button>

                  <div className="profile-dropdown-divider" />

                  <button
                    className="profile-logout"
                    onClick={handleLogout}
                  >
                    <LogOut size={18} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}

        <section className="teacher-page-content">
          <Outlet />
        </section>
      </main>

      {/* TEACHER AI ASSISTANT */}

      <EduAIAssistant role="TEACHER" />
    </div>
  );
}
