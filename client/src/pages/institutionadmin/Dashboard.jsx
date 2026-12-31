import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  GraduationCap,
  School,
  Building2,
  BookOpen,
  ClipboardList,
  FileText,
  Video,
  Award,
  ArrowUpRight,
  RefreshCw,
  CalendarDays,
  CheckCircle2,
  Clock3,
  AlertCircle,
  UserPlus,
  BookPlus,
  BarChart3,
  Wallet,
  Settings,
  Layers3,
  Activity,
  TrendingUp,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/institution-theme.css";
import "../../styles/institution-dashboard.css";

function formatAgo(date) {
  if (!date) return "";

  const minutes = Math.max(
    1,
    Math.floor((Date.now() - new Date(date).getTime()) / 60000)
  );

  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} hr ago`;

  return `${Math.floor(hours / 24)} days ago`;
}

function formatDate(date) {
  if (!date) return "Date not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function LineChart({ chart }) {
  if (!chart?.labels?.length) {
    return <div className="id-empty">No academic activity available yet.</div>;
  }

  const width = 650;
  const height = 245;
  const left = 38;
  const right = 15;
  const top = 20;
  const bottom = 35;

  const allValues = chart.series.flatMap((series) => series.values || []);
  const maxValue = Math.max(5, ...allValues);

  const x = (index) =>
    left +
    (index * (width - left - right)) /
      Math.max(1, chart.labels.length - 1);

  const y = (value) =>
    height -
    bottom -
    (value / maxValue) * (height - top - bottom);

  return (
    <div className="id-chart">
      <div className="id-chart-legend">
        {chart.series.map((series) => (
          <span key={series.name}>
            <i style={{ background: series.color }} />
            {series.name}
          </span>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Institution academic activity for the last six months"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const value = maxValue * fraction;

          return (
            <g key={fraction}>
              <line
                x1={left}
                x2={width - right}
                y1={y(value)}
                y2={y(value)}
                stroke="#ebe7f0"
                strokeDasharray="4 4"
              />
              <text
                x={left - 9}
                y={y(value) + 4}
                textAnchor="end"
                fontSize="10"
                fill="#9290a1"
              >
                {Math.round(value)}
              </text>
            </g>
          );
        })}

        {chart.labels.map((label, index) => (
          <text
            key={`${label}-${index}`}
            x={x(index)}
            y={height - 10}
            textAnchor="middle"
            fontSize="11"
            fill="#858398"
          >
            {label}
          </text>
        ))}

        {chart.series.map((series) => (
          <g key={series.name}>
            <polyline
              points={(series.values || [])
                .map((value, index) => `${x(index)},${y(value)}`)
                .join(" ")}
              fill="none"
              stroke={series.color}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {(series.values || []).map((value, index) => (
              <circle
                key={index}
                cx={x(index)}
                cy={y(value)}
                r="4"
                fill={series.color}
              />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}

function ProgressDonut({ split }) {
  const total =
    (split?.completed || 0) +
    (split?.inProgress || 0) +
    (split?.notStarted || 0);

  const percentage = total
    ? Math.round((split.completed / total) * 100)
    : 0;

  const completed = total
    ? (split.completed / total) * 100
    : 0;

  const inProgress = total
    ? (split.inProgress / total) * 100
    : 0;

  const second = completed + inProgress;

  return (
    <div className="id-progress-content">
      <div
        className="id-donut"
        style={{
          background: total
            ? `conic-gradient(
                #2E1065 0% ${completed}%,
                #C23E73 ${completed}% ${second}%,
                #EDE9FE ${second}% 100%
              )`
            : "#EDE9FE",
        }}
      >
        <div>
          <strong>{percentage}%</strong>
          <span>Completed</span>
        </div>
      </div>

      <div className="id-progress-legend">
        <div>
          <i className="completed" />
          <span>Completed</span>
          <strong>{split?.completed || 0}</strong>
        </div>

        <div>
          <i className="progress" />
          <span>In progress</span>
          <strong>{split?.inProgress || 0}</strong>
        </div>

        <div>
          <i className="not-started" />
          <span>Not started</span>
          <strong>{split?.notStarted || 0}</strong>
        </div>
      </div>
    </div>
  );
}

const statCards = [
  {
    key: "students",
    label: "Total Students",
    icon: GraduationCap,
    tone: "purple",
    link: "/institution/people",
  },
  {
    key: "teachers",
    label: "Total Teachers",
    icon: Users,
    tone: "blue",
    link: "/institution/people",
  },
  {
    key: "departments",
    label: "Departments",
    icon: Building2,
    tone: "pink",
    link: "/institution/setup",
  },
  {
    key: "sections",
    label: "Class Sections",
    icon: School,
    tone: "green",
    link: "/institution/setup",
  },
  {
    key: "academicCourses",
    label: "Academic Courses",
    icon: BookOpen,
    tone: "orange",
    link: "/institution/setup",
  },
  {
    key: "assessments",
    label: "Assessments",
    icon: ClipboardList,
    tone: "teal",
    link: "/institution/reports",
  },
];

const quickActions = [
  {
    label: "Add Students",
    description: "Register new learners",
    icon: UserPlus,
    link: "/institution/people",
  },
  {
    label: "Add Teachers",
    description: "Manage teaching staff",
    icon: Users,
    link: "/institution/people",
  },
  {
    label: "Academic Setup",
    description: "Classes, sections and subjects",
    icon: School,
    link: "/institution/setup",
  },
  {
    label: "Sponsored Courses",
    description: "Request additional courses",
    icon: BookPlus,
    link: "/institution/sponsored",
  },
  {
    label: "View Reports",
    description: "Explore institution analytics",
    icon: BarChart3,
    link: "/institution/reports",
  },
  {
    label: "Billing",
    description: "Review payments and requests",
    icon: Wallet,
    link: "/institution/billing",
  },
];

export default function InstitutionDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/institution/overview");
      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load institution dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="id-state">
        <RefreshCw className="id-spin" size={28} />
        <h3>Preparing your dashboard</h3>
        <p>Fetching your institution's latest information...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="id-state id-error">
        <AlertCircle size={30} />
        <h3>Dashboard unavailable</h3>
        <p>{error}</p>
        <button onClick={loadDashboard}>Try again</button>
      </div>
    );
  }

  if (!data) return null;

  const institution = data.institution || {};
  const stats = data.stats || {};

  return (
    <div className="ia-dashboard">
      {/* WELCOME BANNER */}
     <section className="dash-hero">
  <div className="dash-hero-content">
    <span className="dash-hero-tag">
      INSTITUTION ADMINISTRATION
    </span>

    <h1>
      Govern. <span className="ia-hero-rose">Connect.</span>{" "}
      <span className="ia-hero-violet">Excel.</span>
    </h1>

    <p className="dash-hero-description">
      Welcome back, <strong>{data.adminName || "Administrator"}</strong> — overseeing{" "}
      <strong>{data.institution?.name || "your institution"}</strong>'s departments,
      faculty operations, and student growth in one unified campus hub.
    </p>

    <Link className="ia-btn" to="/institution/reports">
      View reports
    </Link>
  </div>

  <div className="dash-hero-image">
    <img
      src="/institution-hero.png"
      alt="Institution campus"
    />
  </div>
</section>
      

      {/* PAGE HEADING */}

      <div className="id-page-heading">
        <div>
          <h2>Institution Overview</h2>
          <p>Here's what's happening across your institution.</p>
        </div>

        <button
          className="id-refresh"
          onClick={loadDashboard}
          title="Refresh dashboard"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* SUBSCRIPTION STATUS & LIMITS */}

      {data.subscription && data.subscription.status !== "NONE" && (
        <section
          className="id-panel"
          style={{
            marginBottom: 20,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <h3 style={{ margin: 0 }}>{data.subscription.planName}</h3>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 10px",
                  borderRadius: 999,
                  background: data.subscription.hasActiveSubscription ? "#dcfce7" : "#fef3c7",
                  color: data.subscription.hasActiveSubscription ? "#15803d" : "#b45309",
                }}
              >
                {data.subscription.status}
              </span>
            </div>
            <p style={{ margin: "0 0 8px", fontSize: 13, color: "#64748b" }}>
              Valid until <strong>{formatDate(data.subscription.expiryDate)}</strong> (
              {data.subscription.daysRemaining ?? 0} days remaining) ·{" "}
              {(data.subscription.enabledModules || []).length} allocated modules active
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: 12.5, color: "#334155" }}>
              <span>Students: <strong>{data.subscription.usage?.students ?? 0}/{data.subscription.limits?.students ?? 0}</strong></span>
              <span>Teachers: <strong>{data.subscription.usage?.teachers ?? 0}/{data.subscription.limits?.teachers ?? 0}</strong></span>
              <span>Courses: <strong>{data.subscription.usage?.courses ?? 0}/{data.subscription.limits?.courses ?? 0}</strong></span>
              <span>Storage: <strong>{data.subscription.usage?.storageGb ?? 0}/{data.subscription.limits?.storageGb ?? 0} GB</strong></span>
            </div>
          </div>
          {data.subscription.enabledModules?.some((m) => String(m).toLowerCase().includes("billing") || String(m).toLowerCase().includes("fees")) && (
            <Link className="ia-btn" to="/institution/billing">
              Manage / Upgrade Plan
            </Link>
          )}
        </section>
      )}

      {/* STATISTICS */}

      <section className="id-stat-grid">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <Link
              key={card.key}
              to={card.link}
              className="id-stat-card"
            >
              <div className={`id-stat-icon ${card.tone}`}>
                <Icon size={21} />
              </div>

              <div className="id-stat-info">
                <strong>{stats[card.key] ?? 0}</strong>
                <span>{card.label}</span>
              </div>

              <ArrowUpRight
                className="id-stat-arrow"
                size={17}
              />
            </Link>
          );
        })}
      </section>

      {/* SECONDARY METRICS */}

      <section className="id-metric-strip">
        <div>
          <BookOpen size={19} />
          <span>Lessons</span>
          <strong>{stats.lessons || 0}</strong>
        </div>

        <div>
          <FileText size={19} />
          <span>Assignments</span>
          <strong>{stats.assignments || 0}</strong>
        </div>

        <div>
          <Video size={19} />
          <span>Live Classes</span>
          <strong>{stats.liveClasses || 0}</strong>
        </div>

        <div>
          <Award size={19} />
          <span>Certificates</span>
          <strong>{stats.certificates || 0}</strong>
        </div>

        <div>
          <TrendingUp size={19} />
          <span>Sponsored Enrolments</span>
          <strong>{stats.sponsoredEnrollments || 0}</strong>
        </div>
      </section>

      {/* ANALYTICS */}

      <div className="id-section-heading">
        <div>
          <h2>Academic Analytics</h2>
          <p>Track learning activities and institutional progress.</p>
        </div>
      </div>

      <section className="id-analytics-grid">
        <div className="id-panel id-chart-panel">
          <div className="id-panel-heading">
            <div>
              <h3>Academic Activity</h3>
              <p>Activity trends over the last six months</p>
            </div>
            <Activity size={20} />
          </div>

          <LineChart chart={data.chart} />
        </div>

        <div className="id-panel">
          <div className="id-panel-heading">
            <div>
              <h3>Student Learning Progress</h3>
              <p>Based on institution lesson completion</p>
            </div>
            <GraduationCap size={20} />
          </div>

          <ProgressDonut split={data.split} />
        </div>
      </section>

      {/* ATTENDANCE */}

      <section className="id-attendance-card">
        <div className="id-attendance-icon">
          <CheckCircle2 size={24} />
        </div>

        <div className="id-attendance-copy">
          <h3>Overall Attendance</h3>
          <p>
            {data.attendance?.present || 0} present records out of{" "}
            {data.attendance?.total || 0} recorded attendance entries.
          </p>
        </div>

        <div className="id-attendance-value">
          <strong>{data.attendance?.percentage || 0}%</strong>
          <span>Attendance rate</span>
        </div>
      </section>

      {/* LOWER DASHBOARD */}

      <section className="id-lower-grid">
        <div className="id-panel">
          <div className="id-panel-heading">
            <div>
              <h3>Upcoming Activities</h3>
              <p>Upcoming assignments and live classes</p>
            </div>
            <CalendarDays size={20} />
          </div>

          <div className="id-upcoming-list">
            {(data.upcoming?.assignments || []).map((item) => (
              <div className="id-upcoming-item" key={item.id}>
                <div className="id-upcoming-icon assignment">
                  <ClipboardList size={18} />
                </div>

                <div className="id-upcoming-info">
                  <strong>{item.title}</strong>
                  <span>
                    {item.teaching?.subject?.name || "Subject"} ·{" "}
                    {item.teaching?.section?.classLevel?.name || ""}{" "}
                    {item.teaching?.section?.name || ""}
                  </span>
                </div>

                <small>{formatDate(item.dueDate)}</small>
              </div>
            ))}

            {(data.upcoming?.liveClasses || []).map((item) => (
              <div className="id-upcoming-item" key={item.id}>
                <div className="id-upcoming-icon live">
                  <Video size={18} />
                </div>

                <div className="id-upcoming-info">
                  <strong>{item.title}</strong>
                  <span>
                    {item.teaching?.subject?.name || "Subject"} ·{" "}
                    {item.teaching?.section?.classLevel?.name || ""}{" "}
                    {item.teaching?.section?.name || ""}
                  </span>
                </div>

                <small>{formatDate(item.scheduledAt)}</small>
              </div>
            ))}

            {!data.upcoming?.assignments?.length &&
              !data.upcoming?.liveClasses?.length && (
                <div className="id-empty">
                  <CalendarDays size={25} />
                  No upcoming activities.
                </div>
              )}
          </div>
        </div>

        <div className="id-panel">
          <div className="id-panel-heading">
            <div>
              <h3>Needs Your Attention</h3>
              <p>Items that may need administrator action</p>
            </div>
            <AlertCircle size={20} />
          </div>

          <div className="id-attention-list">
            {(data.insights || []).map((item, index) => (
              <Link
                key={`${item.text}-${index}`}
                to={item.to}
                className="id-attention-item"
              >
                <span>
                  <AlertCircle size={17} />
                </span>
                <strong>{item.text}</strong>
                <ArrowUpRight size={16} />
              </Link>
            ))}

            {!data.insights?.length && (
              <div className="id-empty success">
                <CheckCircle2 size={26} />
                <strong>Everything looks good!</strong>
                <span>No pending actions at the moment.</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* RECENT ACTIVITY AND QUICK ACTIONS */}

      <section className="id-lower-grid">
        <div className="id-panel">
          <div className="id-panel-heading">
            <div>
              <h3>Recent Activity</h3>
              <p>Latest updates from your institution</p>
            </div>
            <Clock3 size={20} />
          </div>

          <div className="id-activity-list">
            {(data.activity || []).map((item, index) => (
              <div
                className="id-activity-item"
                key={`${item.text}-${index}`}
              >
                <span className={`id-activity-dot ${item.type || ""}`} />
                <div>
                  <strong>{item.text}</strong>
                  <small>{formatAgo(item.at)}</small>
                </div>
              </div>
            ))}

            {!data.activity?.length && (
              <div className="id-empty">
                No recent activities available.
              </div>
            )}
          </div>
        </div>

        <div className="id-panel">
          <div className="id-panel-heading">
            <div>
              <h3>Quick Actions</h3>
              <p>Access frequently used modules</p>
            </div>
            <ArrowUpRight size={20} />
          </div>

          <div className="id-quick-grid">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  to={action.link}
                  key={action.label}
                  className="id-quick-action"
                >
                  <span>
                    <Icon size={19} />
                  </span>

                  <div>
                    <strong>{action.label}</strong>
                    <small>{action.description}</small>
                  </div>

                  <ArrowUpRight size={15} />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* INSTITUTION INFORMATION */}

      <section className="id-institution-info">
        <div className="id-institution-logo">
          {institution.logoUrl ? (
            <img
              src={institution.logoUrl}
              alt={institution.name}
            />
          ) : (
            <Building2 size={27} />
          )}
        </div>

        <div className="id-institution-details">
          <span>YOUR INSTITUTION</span>
          <h3>{institution.name || "Institution"}</h3>
          <p>
            Institution Code: {institution.code || "Not available"}
          </p>
          {institution.address && <p>{institution.address}</p>}
          {institution.contactEmail && (
            <p>{institution.contactEmail}</p>
          )}
        </div>

        <Link to="/institution/settings">
          <Settings size={17} />
          Institution Settings
          <ArrowUpRight size={16} />
        </Link>
      </section>
    </div>
  );
}