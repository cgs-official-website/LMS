import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Users,
  School,
  BookOpen,
  ClipboardCheck,
  Plus,
  ArrowUpRight,
  CalendarDays,
  Clock,
  GraduationCap,
  FileText,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import api from "../../../services/api";

function formatTime(value) {
  if (!value) return "--:--";

  return String(value).slice(0, 5);
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getTodayDate() {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function TeacherDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const [dashboardRes, scheduleRes, assignmentRes] =
        await Promise.all([
          api.get("/teacher/dashboard"),
          api.get("/teacher/schedule/today"),
          api.get("/teacher/assignments"),
        ]);

      setDashboard(dashboardRes.data);
      setSchedule(scheduleRes.data);
      setAssignments(assignmentRes.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load teacher dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const upcomingAssignments = assignments
    .filter(
      (item) =>
        item.dueDate &&
        new Date(item.dueDate).getTime() >= Date.now()
    )
    .sort(
      (a, b) =>
        new Date(a.dueDate) - new Date(b.dueDate)
    )
    .slice(0, 5);

  const totalSubmissions = assignments.reduce(
    (total, item) => total + (item.submissionCount || 0),
    0
  );

  const stats = [
    {
      label: "Total Students",
      value: dashboard?.studentCount ?? 0,
      description: "Students in your assigned classes",
      icon: Users,
      color: "blue",
      path: "/teacher/students",
    },
    {
      label: "My Classes",
      value: dashboard?.sectionCount ?? 0,
      description: "Assigned class sections",
      icon: School,
      color: "purple",
      path: "/teacher/classes",
    },
    {
      label: "My Subjects",
      value: dashboard?.subjectCount ?? 0,
      description: "Subjects you teach",
      icon: BookOpen,
      color: "berry",
      path: "/teacher/classes",
    },
    {
      label: "Submissions Received",
      value: totalSubmissions,
      description: "Submissions across your assignments",
      icon: ClipboardCheck,
      color: "gold",
      path: "/teacher/assignments",
    },
  ];

  const quickActions = [
    {
      label: "Create Lesson",
      description: "Prepare learning materials",
      icon: BookOpen,
      path: "/teacher/lessons",
      color: "purple",
    },
    {
      label: "Create Assignment",
      description: "Give work to your students",
      icon: FileText,
      path: "/teacher/assignments",
      color: "berry",
    },
    {
      label: "View Students",
      description: "Check your student list",
      icon: Users,
      path: "/teacher/students",
      color: "blue",
    },
    {
      label: "View Timetable",
      description: "Check today's schedule",
      icon: CalendarDays,
      path: "/teacher/timetable",
      color: "gold",
    },
  ];

  if (loading) {
    return (
      <div className="teacher-dashboard-loading">
        <RefreshCw className="loading-icon" size={25} />
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="teacher-dashboard-error">
        <AlertCircle size={25} />
        <p>{error}</p>

        <button onClick={loadDashboard}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="teacher-dashboard">

      {/* PAGE HEADING */}
      <div className="teacher-dashboard-heading">
        <div>
          <span className="teacher-eyebrow">
            TEACHER OVERVIEW
          </span>

          <h1>Dashboard</h1>

          <p>
            Here's what's happening with your classes today.
          </p>
        </div>

        <div className="teacher-current-date">
          <CalendarDays size={17} />
          {getTodayDate()}
        </div>
      </div>

      {/* WELCOME BANNER */}
      <section className="teacher-welcome-banner">

        <div className="teacher-welcome-content">
          <span>WELCOME BACK</span>

          <h2>
            Hello, {dashboard?.name || "Teacher"}!
          </h2>

          <p>
            Every lesson makes a difference.
            Let's make today a great learning day.
          </p>

          <Link to="/teacher/lessons">
            Manage your lessons
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="teacher-welcome-art">
          <div className="teacher-art-circle">
            <GraduationCap size={75} />
          </div>
        </div>

      </section>

      {/* STATISTICS */}
      <section className="teacher-stats-grid">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Link
              to={stat.path}
              className="teacher-stat-card"
              key={stat.label}
            >
              <div className={`teacher-stat-icon ${stat.color}`}>
                <Icon size={23} />
              </div>

              <div className="teacher-stat-content">
                <span>{stat.label}</span>

                <h2>{stat.value}</h2>

                <small>{stat.description}</small>
              </div>

              <ArrowUpRight
                size={17}
                className="teacher-stat-arrow"
              />
            </Link>
          );
        })}

      </section>

      {/* MAIN DASHBOARD GRID */}
      <div className="teacher-dashboard-grid">

        {/* LEFT COLUMN */}
        <div className="teacher-dashboard-left">

          {/* ANALYTICS */}
          <section className="teacher-dashboard-card">

            <div className="teacher-card-heading">
              <div>
                <h3>Teaching Analytics</h3>
                <p>Your teaching and student performance overview.</p>
              </div>
            </div>

            <div className="teacher-analytics-empty">
              <div>
                <ChartIcon />
              </div>

              <h4>Performance analytics coming soon</h4>

              <p>
                Student performance charts will appear here
                when assessment and examination results are available.
              </p>
            </div>

          </section>

          {/* UPCOMING ASSIGNMENTS */}
          <section className="teacher-dashboard-card">

            <div className="teacher-card-heading">
              <div>
                <h3>Upcoming Assignments</h3>
                <p>Assignments with upcoming deadlines.</p>
              </div>

              <Link to="/teacher/assignments">
                View all <ArrowUpRight size={15} />
              </Link>
            </div>

            {upcomingAssignments.length === 0 ? (
              <div className="teacher-empty-state">
                <FileText size={30} />

                <p>No upcoming assignments.</p>
              </div>
            ) : (
              <div className="teacher-assignment-list">

                {upcomingAssignments.map((item) => (
                  <div
                    className="teacher-assignment-item"
                    key={item.id}
                  >
                    <div className="teacher-assignment-icon">
                      <BookOpen size={20} />
                    </div>

                    <div className="teacher-assignment-info">
                      <strong>{item.title}</strong>

                      <span>
                        {item.subject} · {item.className} {item.section}
                      </span>

                      <small>
                        <Clock size={13} />
                        Due {formatDate(item.dueDate)}
                      </small>
                    </div>

                    <span className="teacher-submission-count">
                      {item.submissionCount || 0} submissions
                    </span>
                  </div>
                ))}

              </div>
            )}

          </section>

          {/* RECENT ACTIVITY */}
          <section className="teacher-dashboard-card">

            <div className="teacher-card-heading">
              <div>
                <h3>Recent Activities</h3>
                <p>Your latest teaching activities.</p>
              </div>
            </div>

            <div className="teacher-empty-state">
              <Clock size={30} />

              <p>
                Activity tracking will be available
                when the activity module is implemented.
              </p>
            </div>

          </section>

        </div>

        {/* RIGHT COLUMN */}
        <div className="teacher-dashboard-right">

          {/* TODAY'S CLASSES */}
          <section className="teacher-dashboard-card">

            <div className="teacher-card-heading">
              <div>
                <h3>Today's Classes</h3>
                <p>Your teaching schedule.</p>
              </div>

              <CalendarDays size={19} />
            </div>

            {schedule.length === 0 ? (
              <div className="teacher-empty-state">
                <CalendarDays size={30} />
                <p>No classes scheduled for today.</p>
              </div>
            ) : (
              <div className="teacher-schedule-list">

                {schedule.map((item) => (
                  <div
                    className="teacher-schedule-item"
                    key={item.id}
                  >
                    <div className="teacher-schedule-time">
                      <strong>
                        {formatTime(item.startTime)}
                      </strong>

                      <span>
                        {formatTime(item.endTime)}
                      </span>
                    </div>

                    <div className="teacher-schedule-line" />

                    <div className="teacher-schedule-info">
                      <strong>{item.subject}</strong>

                      <span>
                        {item.className} - {item.section}
                      </span>

                      <small>
                        {item.room || "Room not assigned"}
                      </small>
                    </div>
                  </div>
                ))}

              </div>
            )}

          </section>

          {/* QUICK ACTIONS */}
          <section className="teacher-dashboard-card">

            <div className="teacher-card-heading">
              <div>
                <h3>Quick Actions</h3>
                <p>Access your teaching tools.</p>
              </div>

              <Plus size={19} />
            </div>

            <div className="teacher-quick-actions">

              {quickActions.map((action) => {
                const Icon = action.icon;

                return (
                  <Link
                    to={action.path}
                    className="teacher-quick-action"
                    key={action.label}
                  >
                    <div className={`quick-action-icon ${action.color}`}>
                      <Icon size={20} />
                    </div>

                    <div>
                      <strong>{action.label}</strong>
                      <span>{action.description}</span>
                    </div>

                    <ArrowUpRight size={16} />
                  </Link>
                );
              })}

            </div>

          </section>

          {/* INSTITUTION INFORMATION */}
          <section className="teacher-institution-card">

            <div className="institution-card-icon">
              <School size={23} />
            </div>

            <div>
              <span>YOUR INSTITUTION</span>

              <h3>{dashboard?.institution || "Institution"}</h3>

              <p>
                {dashboard?.department || "Teaching Department"}
              </p>
            </div>

          </section>

        </div>

      </div>

    </div>
  );
}

function ChartIcon() {
  return (
    <div className="teacher-chart-icon">
      <BookOpen size={27} />
    </div>
  );
}