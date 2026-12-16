import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  BookOpen,
  School,
  GraduationCap,
  BriefcaseBusiness,
  Building2,
   FileText,
  ClipboardList,
  ArrowUpRight,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/dashboard.css";

function labelFor(key) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase());
}

function format(value) {
  if (value === null || value === undefined) return "-";

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "object") {
    if (value.name) {
      return value.className
        ? `${value.name} (${value.className})`
        : value.name;
    }

    return JSON.stringify(value);
  }

  return String(value);
}

const teacherStats = [
  {
    key: "studentCount",
    label: "Total Students",
    icon: Users,
    description: "Students under your classes",
    color: "blue",
  },
  {
    key: "sectionCount",
    label: "My Classes",
    icon: School,
    description: "Assigned class sections",
    color: "purple",
  },
  {
    key: "subjectCount",
    label: "My Subjects",
    icon: BookOpen,
    description: "Assigned teaching subjects",
    color: "berry",
  },
];
function UpcomingAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/teacher/assignments")
      .then((res) => setAssignments(res.data))
      .catch((err) => console.error("Assignment loading failed:", err))
      .finally(() => setLoading(false));
  }, []);

  const upcoming = [...assignments]
    .filter((a) => !a.dueDate || new Date(a.dueDate) >= new Date())
    .sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    })
    .slice(0, 5);

  return (
    <div className="upcoming-section">
      <div className="section-title">
        <div>
          <h2>Upcoming Assignments</h2>
          <p>Track your recently created assignments.</p>
        </div>
      </div>

      {loading ? (
        <p>Loading assignments...</p>
      ) : upcoming.length === 0 ? (
        <p className="empty-message">No upcoming assignments.</p>
      ) : (
        <div className="assignment-list">
          {upcoming.map((assignment) => (
            <div className="assignment-item" key={assignment.id}>
              <div className="assignment-icon">
                <BookOpen size={20} />
              </div>

              <div className="assignment-details">
                <strong>{assignment.title}</strong>
                <span>
                  {assignment.subject} · {assignment.className} - {assignment.section}
                </span>
                <small>
                  Due: {assignment.dueDate
                    ? new Date(assignment.dueDate).toLocaleDateString()
                    : "No due date"}
                </small>
              </div>

              <div className="submission-count">
                {assignment.submissionCount} submissions
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
function QuickActions() {
  const actions = [
    {
      title: "My Classes",
      description: "View assigned classes",
      icon: School,
      path: "/teacher/classes",
      color: "purple",
    },
    {
      title: "My Students",
      description: "Manage your students",
      icon: Users,
      path: "/teacher/students",
      color: "blue",
    },
    {
      title: "Create Lesson",
      description: "Manage learning lessons",
      icon: BookOpen,
      path: "/teacher/lessons",
      color: "berry",
    },
    {
      title: "Assignments",
      description: "Create and manage assignments",
      icon: ClipboardList,
      path: "/teacher/assignments",
      color: "gold",
    },
  ];

  return (
    <section className="quick-actions-section">
      <h2>Quick Actions</h2>
      <p>Access your teaching activities quickly.</p>

      <div className="quick-actions-grid">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              to={action.path}
              className="quick-action-card"
              key={action.title}
            >
              <div className={`quick-action-icon ${action.color}`}>
                <Icon size={23} />
              </div>

              <div>
                <h3>{action.title}</h3>
                <span>{action.description}</span>
              </div>

              <ArrowUpRight size={18} />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function TeacherDashboard({ data }) {
  return (
    <div className="dashboard-container teacher-dashboard">
      
      {/* Welcome Banner */}
      <section className="teacher-hero">
        <div>
          <span className="hero-label">TEACHER PORTAL</span>
          <h1>Welcome back, {data.name}!</h1>
          <p>Manage your classes and inspire your students every day.</p>
        </div>

        <div className="hero-decoration">
          <GraduationCap size={75} />
        </div>
      </section>

      {/* Statistics */}
      <div className="teacher-stats-grid">

        {teacherStats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="teacher-stat-card" key={stat.key}>
              <div className={`teacher-stat-icon ${stat.color}`}>
                <Icon size={24} />
              </div>

              <div className="teacher-stat-info">
                <p>{stat.label}</p>
                <h2>{data[stat.key] ?? 0}</h2>
                <span>{stat.description}</span>
              </div>
            </div>
          );
        })}

      </div>

      {/* Main Dashboard Grid */}
      <div className="teacher-dashboard-grid">

        {/* Left Column */}
        <div className="teacher-main-column">

          <section className="teacher-information-section">
            <div className="section-title">
              <div>
                <h2>Professional Information</h2>
                <p>Your institutional details</p>
              </div>
              <BriefcaseBusiness size={23} />
            </div>

            <div className="teacher-information-grid">

              <div className="information-item">
                <GraduationCap size={21} />
                <div>
                  <span>Employee Code</span>
                  <strong>{data.employeeCode || "-"}</strong>
                </div>
              </div>

              <div className="information-item">
                <Building2 size={21} />
                <div>
                  <span>Institution</span>
                  <strong>{data.institution || "-"}</strong>
                </div>
              </div>

              <div className="information-item">
                <BookOpen size={21} />
                <div>
                  <span>Department</span>
                  <strong>{data.department || "Not assigned"}</strong>
                </div>
              </div>

            </div>
          </section>

          <section className="dashboard-placeholder">
            <h2>Teaching Overview</h2>
            <p>Your teaching activities and student performance will appear here.</p>
          </section>

        </div>

        {/* Right Column */}
        <div className="teacher-side-column">

          <section className="dashboard-placeholder">
            <h2>Today's Schedule</h2>
            <p>Your assigned classes and timings will appear here.</p>
          </section>

          <QuickActions />

        </div>

      </div>

    </div>
  );
}


export default function DashboardPage({ title, endpoint }) {

  const [data, setData] = useState(null);

  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);


  useEffect(() => {

    let cancelled = false;

    async function fetchDashboard() {

      try {

        setLoading(true);
        setError("");

        const response = await api.get(endpoint);

        if (!cancelled) {
          setData(response.data);
        }

      } catch (err) {

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            "Could not load dashboard information."
          );
        }

      } finally {

        if (!cancelled) {
          setLoading(false);
        }

      }

    }

    fetchDashboard();

    return () => {
      cancelled = true;
    };

  }, [endpoint]);


  if (loading) {
    return <p className="dashboard-loading">Loading dashboard...</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  if (!data) {
    return <p>No dashboard information available.</p>;
  }


  // Teacher-specific dashboard

  if (endpoint === "/teacher/dashboard") {
    return <TeacherDashboard data={data} />;
  }


  // Existing generic dashboard for other panels and profiles

  return (

    <div className="dashboard-container">

      <h1 className="page-heading">{title}</h1>

      <div className="cards">

        {Object.entries(data).map(([key, value]) => (

          <div className="card" key={key}>

            <span className="card-label">
              {labelFor(key)}
            </span>

            <strong>{format(value)}</strong>

          </div>

        ))}

      </div>

    </div>

  );

}