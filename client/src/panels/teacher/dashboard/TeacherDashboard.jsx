import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";

import {
  Users,
  School,
  BookOpen,
  ClipboardCheck,
  CalendarDays,
  Clock,
  GraduationCap,
  FileText,
  RefreshCw,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Brain,
  ClipboardList,
  TrendingUp,
  Activity,
  Target,
  Plus,
} from "lucide-react";

import api from "../../../services/api";
import "../../../styles/dashboard.css";

function formatTime(value) {
  if (!value) return "--:--";
  return String(value).slice(0, 5);
}

function formatDate(value) {
  if (!value) return "No deadline";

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

function StatCard({
  label,
  value,
  description,
  icon: Icon,
  color,
  path,
}) {
  const content = (
    <>
      <div className={`td-stat-icon ${color}`}>
        <Icon size={22} />
      </div>

      <div className="td-stat-content">
        <span>{label}</span>
        <h2>{value ?? 0}</h2>
        <small>{description}</small>
      </div>

      {path && (
        <ArrowUpRight className="td-stat-arrow" size={17} />
      )}
    </>
  );

  return path ? (
    <Link to={path} className="td-stat-card">
      {content}
    </Link>
  ) : (
    <div className="td-stat-card">
      {content}
    </div>
  );
}

function ProgressBar({ value, color = "purple" }) {
  const percentage = Math.min(
    100,
    Math.max(0, Number(value) || 0)
  );

  return (
    <div className="td-progress-track">
      <div
        className={`td-progress-fill ${color}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

export default function TeacherDashboard() {
  const {
    moduleAccess = {},
    permissionLoading,
    hasTeachingAssignment,
  } = useOutletContext();

  const [dashboard, setDashboard] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const hasModule = (module) =>
    moduleAccess[module] === true;

  /*
  |--------------------------------------------------------------------------
  | LOAD DASHBOARD DATA
  |--------------------------------------------------------------------------
  */

  const loadDashboard = useCallback(async () => {
    if (!hasTeachingAssignment) {
      setDashboard(null);
      setSchedule([]);
      setLoading(false);
      setError("");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [dashboardRes, scheduleRes] = await Promise.all([
        api.get("/teacher/dashboard"),
        api.get("/teacher/schedule/today"),
      ]);

      setDashboard(dashboardRes.data);

      setSchedule(
        Array.isArray(scheduleRes.data)
          ? scheduleRes.data
          : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [hasTeachingAssignment]);

  useEffect(() => {
    if (permissionLoading) return;

    loadDashboard();
  }, [permissionLoading, loadDashboard]);

  /*
  |--------------------------------------------------------------------------
  | PERMISSION LOADING
  |--------------------------------------------------------------------------
  */

  if (permissionLoading || hasTeachingAssignment === null) {
    return (
      <div className="td-loading">
        <RefreshCw size={27} className="td-spin" />
        <h3>Checking your teaching access</h3>
        <p>Please wait while we load your permissions...</p>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | NO CLASS OR SUBJECT ASSIGNMENT
  |--------------------------------------------------------------------------
  */

  if (!hasTeachingAssignment) {
    return (
      <div className="teacher-dashboard td-dashboard">
        <header className="td-heading">
          <div>
            <span className="td-eyebrow">
              TEACHER WORKSPACE
            </span>

            <h1>Good day, Teacher!</h1>

            <p>
              Welcome to your Unified LMS teaching workspace.
            </p>
          </div>

          <div className="td-date">
            <CalendarDays size={17} />
            {getTodayDate()}
          </div>
        </header>

        <section className="td-card">
          <div className="td-card-heading">
            <div>
              <h3>Teaching Assignment Pending</h3>

              <p>
                Your teaching workspace is ready.
              </p>
            </div>

            <div className="td-heading-icon">
              <GraduationCap size={23} />
            </div>
          </div>

          <div className="td-empty">
            <School size={36} />

            <h4>No classes or subjects assigned yet</h4>

            <p>
              Your Institution Admin needs to assign you a
              class or subject before your teaching modules
              become available.
            </p>
          </div>
        </section>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | DASHBOARD LOADING
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <div className="td-loading">
        <RefreshCw size={27} className="td-spin" />

        <h3>Preparing your teaching workspace</h3>

        <p>
          Loading your classes and performance information...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="td-error">
        <AlertCircle size={30} />

        <h3>Dashboard unavailable</h3>

        <p>{error}</p>

        <button onClick={loadDashboard}>
          Try again
        </button>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | STATISTICS
  |--------------------------------------------------------------------------
  */

  const stats = [
    {
      label: "Total Students",
      value: dashboard?.studentCount,
      description: "Students in your classes",
      icon: Users,
      color: "blue",
      path: null,
    },
    {
      label: "My Classes",
      value: dashboard?.sectionCount,
      description: "Assigned class sections",
      icon: School,
      color: "purple",
      path: null,
    },
    {
      label: "My Subjects",
      value: dashboard?.subjectCount,
      description: "Subjects you teach",
      icon: BookOpen,
      color: "berry",
      path: null,
    },
  ];

  if (hasModule("assessments")) {
    stats.push({
      label: "Pending Evaluations",
      value: dashboard?.pendingEvaluations,
      description: "Submissions awaiting grading",
      icon: ClipboardCheck,
      color: "gold",
      path: "/teacher/assignments",
    });
  }

  /*
  |--------------------------------------------------------------------------
  | QUICK ACTIONS
  |--------------------------------------------------------------------------
  */

  const quickActions = [
    {
      label: "Create Course",
      description: "Build a new learning course",
      icon: BookOpen,
      path: "/teacher/create-course",
      moduleKey: "createCourse",
    },
    {
      label: "Create Assessment",
      description: "Evaluate student learning",
      icon: ClipboardList,
      path: "/teacher/assessments",
      moduleKey: "assessments",
    },
    {
      label: "Upload Study Material",
      description: "Share learning resources",
      icon: FileText,
      path: "/teacher/resources",
      moduleKey: "resources",
    },
    {
      label: "View Gradebook",
      description: "Review student marks",
      icon: ClipboardCheck,
      path: "/teacher/gradebook",
      moduleKey: "gradebook",
    },
  ].filter((action) => hasModule(action.moduleKey));

  const performance = dashboard?.assessmentAverage;
  const assignmentAverage = dashboard?.assignmentAverage;
  const attendance = dashboard?.attendancePercentage;

  return (
    <div className="teacher-dashboard td-dashboard">
      {/* HEADER */}

      <header className="td-heading">
        <div>
          <span className="td-eyebrow">
            TEACHER WORKSPACE
          </span>

          <h1>
            Good day, {dashboard?.name || "Teacher"}!
          </h1>

          <p>
            Manage your teaching activities and monitor your
            students' learning progress.
          </p>
        </div>

        <div className="td-date">
          <CalendarDays size={17} />
          {getTodayDate()}
        </div>
      </header>

      {/* WELCOME BANNER */}

      <section className="td-welcome clario-welcome">
        <div className="td-welcome-text">
          <span>YOUR TEACHING JOURNEY</span>

          <h2>
            Teach. <em>Inspire.</em> Make a Difference.
          </h2>

          <p>
            Create engaging learning experiences and track
            your students' progress.
          </p>

          {hasModule("createCourse") && (
            <Link to="/teacher/create-course">
              Create New Course
              <ArrowUpRight size={17} />
            </Link>
          )}
        </div>

        <div className="td-welcome-art clario-welcome-art">
          <img
            src="teacher-hero.png"
            alt="Teacher presenting an online lesson"
          />
        </div>
      </section>

      {/* STATISTICS */}

      <section>
        <div className="td-section-heading">
          <div>
            <h2>Your Teaching Overview</h2>

            <p>
              A quick look at your teaching responsibilities.
            </p>
          </div>
        </div>

        <div className="td-stats-grid">
          {stats.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </div>
      </section>

      {/* MAIN CONTENT */}

      <div className="td-main-grid">
        <div className="td-left-column">
          {/* PERFORMANCE */}

          {(hasModule("analytics") ||
            hasModule("performance")) && (
            <section className="td-card">
              <div className="td-card-heading">
                <div>
                  <h3>Student Performance</h3>

                  <p>
                    Based on available assessment results.
                  </p>
                </div>

                <div className="td-heading-icon">
                  <TrendingUp size={21} />
                </div>
              </div>

              <div className="td-performance-grid">
                {hasModule("analytics") && (
                  <div className="td-performance-item">
                    <div className="td-performance-top">
                      <div className="td-mini-icon purple">
                        <Target size={19} />
                      </div>

                      <span>Assessment Average</span>
                    </div>

                    <h2>
                      {performance !== null &&
                      performance !== undefined
                        ? `${performance}%`
                        : "--"}
                    </h2>

                    <ProgressBar value={performance} />

                    <small>
                      {performance == null
                        ? "No completed assessment results yet"
                        : "Average marks in submitted assessments"}
                    </small>
                  </div>
                )}

                {hasModule("performance") && (
                  <>
                    <div className="td-performance-item">
                      <div className="td-performance-top">
                        <div className="td-mini-icon berry">
                          <ClipboardCheck size={19} />
                        </div>

                        <span>Assignment Average</span>
                      </div>

                      <h2>
                        {assignmentAverage !== null &&
                        assignmentAverage !== undefined
                          ? assignmentAverage
                          : "--"}
                      </h2>

                      <ProgressBar
                        value={assignmentAverage}
                        color="berry"
                      />

                      <small>
                        {assignmentAverage == null
                          ? "No graded assignment results yet"
                          : "Average awarded marks (out of 100)"}
                      </small>
                    </div>

                    <div className="td-performance-item">
                      <div className="td-performance-top">
                        <div className="td-mini-icon blue">
                          <Activity size={19} />
                        </div>

                        <span>Attendance Rate</span>
                      </div>

                      <h2>
                        {attendance !== null &&
                        attendance !== undefined
                          ? `${attendance}%`
                          : "--"}
                      </h2>

                      <ProgressBar
                        value={attendance}
                        color="blue"
                      />

                      <small>
                        {attendance == null
                          ? "Attendance has not been recorded"
                          : "Based on recorded attendance"}
                      </small>
                    </div>
                  </>
                )}
              </div>

              <div className="td-performance-footer">
                {hasModule("assessments") && (
                  <div>
                    <strong>
                      {dashboard?.completedAssessments ?? 0}
                    </strong>

                    <span>Completed assessment attempts</span>
                  </div>
                )}

                {hasModule("gradebook") && (
                  <div>
                    <strong>
                      {dashboard?.totalSubmissions ?? 0}
                    </strong>

                    <span>Assignment submissions</span>
                  </div>
                )}

                {hasModule("createCourse") && (
                  <div>
                    <strong>
                      {dashboard?.lessonCount ?? 0}
                    </strong>

                    <span>Published lessons</span>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* UPCOMING ASSIGNMENTS */}

          {hasModule("assessments") && (
            <section className="td-card">
              <div className="td-card-heading">
                <div>
                  <h3>Upcoming Assignments</h3>

                  <p>
                    Keep track of your assignment deadlines.
                  </p>
                </div>

                <Link to="/teacher/assignments">
                  View all <ArrowUpRight size={15} />
                </Link>
              </div>

              {dashboard?.upcomingAssignments?.length > 0 ? (
                <div className="td-assignment-list">
                  {dashboard.upcomingAssignments.map((item) => (
                    <div className="td-assignment" key={item.id}>
                      <div className="td-assignment-icon">
                        <FileText size={21} />
                      </div>

                      <div className="td-assignment-info">
                        <strong>{item.title}</strong>

                        <span>
                          {item.subject} · {item.className} -{" "}
                          {item.section}
                        </span>

                        <small>
                          <Clock size={13} />
                          Due {formatDate(item.dueDate)}
                        </small>
                      </div>

                      <div className="td-assignment-status">
                        <strong>{item.pendingCount}</strong>
                        <span>To evaluate</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="td-empty">
                  <CheckCircle2 size={31} />

                  <h4>You're all caught up!</h4>

                  <p>
                    No upcoming assignment deadlines.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* ASSESSMENTS */}

          {hasModule("assessments") && (
            <section className="td-card">
              <div className="td-card-heading">
                <div>
                  <h3>Assessment Overview</h3>

                  <p>
                    Recently created assessments.
                  </p>
                </div>

                <Link to="/teacher/assessments">
                  View all <ArrowUpRight size={15} />
                </Link>
              </div>

              {dashboard?.assessmentOverview?.length > 0 ? (
                <div className="td-assessment-list">
                  {dashboard.assessmentOverview.map((item) => (
                    <div
                      className="td-assessment-row"
                      key={item.id}
                    >
                      <div className="td-assessment-icon">
                        <ClipboardList size={20} />
                      </div>

                      <div className="td-assessment-info">
                        <strong>{item.title}</strong>
                        <span>{item.subject}</span>
                      </div>

                      <div
                        className={`td-status ${String(
                          item.status
                        ).toLowerCase()}`}
                      >
                        {item.status}
                      </div>

                      <span className="td-attempt-count">
                        {item.attempts} attempts
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="td-empty">
                  <ClipboardList size={30} />

                  <p>No assessments created yet.</p>

                  <Link to="/teacher/assessments">
                    Create your first assessment
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* RECENT ACTIVITIES */}

          <section className="td-card">
            <div className="td-card-heading">
              <div>
                <h3>Recent Teaching Activities</h3>

                <p>
                  Your latest created learning activities.
                </p>
              </div>

              <Activity size={20} />
            </div>

            {dashboard?.recentActivities?.length > 0 ? (
              <div className="td-activity-list">
                {dashboard.recentActivities.map((item) => (
                  <div
                    className="td-activity"
                    key={`${item.type}-${item.id}`}
                  >
                    <div className="td-activity-dot">
                      {item.type === "ASSIGNMENT" ? (
                        <FileText size={16} />
                      ) : (
                        <ClipboardList size={16} />
                      )}
                    </div>

                    <div>
                      <strong>{item.title}</strong>
                      <span>{formatDate(item.date)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="td-empty">
                <Activity size={28} />

                <p>
                  Your recent teaching activities will appear here.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN */}

        <aside className="td-right-column">
          {/* TODAY'S CLASSES */}

          <section className="td-card">
            <div className="td-card-heading">
              <div>
                <h3>Today's Classes</h3>

                <p>Your teaching timetable.</p>
              </div>

              <CalendarDays size={20} />
            </div>

            {schedule.length > 0 ? (
              <div className="td-schedule-list">
                {schedule.map((item) => (
                  <div
                    className="td-schedule-item"
                    key={item.id}
                  >
                    <div className="td-schedule-time">
                      <strong>
                        {formatTime(item.startTime)}
                      </strong>

                      <span>
                        {formatTime(item.endTime)}
                      </span>
                    </div>

                    <div className="td-schedule-line" />

                    <div className="td-schedule-info">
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
            ) : (
              <div className="td-empty">
                <CalendarDays size={30} />

                <p>No classes scheduled for today.</p>
              </div>
            )}
          </section>

          {/* QUICK ACTIONS */}

          {quickActions.length > 0 && (
            <section className="td-card">
              <div className="td-card-heading">
                <div>
                  <h3>Quick Actions</h3>

                  <p>
                    Frequently used teaching tools.
                  </p>
                </div>

                <Plus size={20} />
              </div>

              <div className="td-quick-actions">
                {quickActions.map((action) => {
                  const Icon = action.icon;

                  return (
                    <Link
                      to={action.path}
                      className="td-quick-action"
                      key={action.label}
                    >
                      <div>
                        <Icon size={19} />
                      </div>

                      <span>{action.label}</span>

                      <ArrowUpRight size={15} />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* STUDENT SUPPORT */}

          <section className="td-support-card">
            <div className="td-support-icon">
              <Brain size={25} />
            </div>

            <h3>Student Support</h3>

            <p>
              Access student support information for your
              assigned classes.
            </p>

            <div className="td-support-number">
              {dashboard?.remedialCount ?? 0}

              <span>Pending support tasks</span>
            </div>

            <Link to="/teacher/remedial-learning">
              Manage student support
              <ArrowUpRight size={16} />
            </Link>
          </section>

          {/* INSTITUTION */}

          <section className="td-institution-card">
            <div className="td-institution-icon">
              <School size={23} />
            </div>

            <div>
              <span>YOUR INSTITUTION</span>

              <h3>
                {dashboard?.institution || "Institution"}
              </h3>

              <p>
                {dashboard?.department || "Teaching Department"}
              </p>
            </div>
          </section>

          {/* PROFILE */}

          <Link
            to="/teacher/profile"
            className="td-profile-link"
          >
            <div>
              <GraduationCap size={20} />
            </div>

            <span>
              <strong>My Teacher Profile</strong>

              <small>
                View your professional details
              </small>
            </span>

            <ArrowUpRight size={16} />
          </Link>
        </aside>
      </div>

      <button
        className="td-refresh-button"
        onClick={loadDashboard}
      >
        <RefreshCw size={15} />
        Refresh dashboard
      </button>
    </div>
  );
}
