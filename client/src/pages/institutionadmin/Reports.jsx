import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "../../styles/institution-theme.css";
import "../../styles/institution-reports.css";

import {
  Users,
  TrendingUp,
  ClipboardCheck,
  BookOpen,
  AlertTriangle,
  Download,
  Search,
  RefreshCw,
  BarChart3,
  GraduationCap,
  Activity,
  Filter,
  CheckCircle2,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const COLORS = ["#4C1D95", "#C23E73", "#E7A34B", "#5A9B87"];

const percentage = (value) =>
  value === null || value === undefined ? "—" : `${value}%`;

const average = (rows, key) => {
  const values = rows
    .map((row) => row[key])
    .filter((value) => value !== null && value !== undefined);

  if (!values.length) return 0;

  return Math.round(
    values.reduce((sum, value) => sum + value, 0) / values.length
  );
};

export default function Reports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("Overview");
  const [className, setClassName] = useState("");
  const [search, setSearch] = useState("");
  const [onlyAttention, setOnlyAttention] = useState(false);

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/institution/reports/learners");

      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load institutional reports."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const allRows = data?.rows || [];

  const classes = useMemo(
    () =>
      [...new Set(allRows.map((row) => row.className))].sort(),
    [allRows]
  );

  const rows = useMemo(() => {
    return allRows.filter((row) => {
      const matchesClass =
        !className || row.className === className;

      const matchesSearch =
        !search ||
        row.name.toLowerCase().includes(search.toLowerCase()) ||
        String(row.rollNumber)
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesAttention =
        !onlyAttention || row.needsAttention;

      return matchesClass && matchesSearch && matchesAttention;
    });
  }, [allRows, className, search, onlyAttention]);

  const stats = useMemo(() => {
    return {
      students: rows.length,
      progress: average(rows, "lessonPct"),
      attendance: average(rows, "attendancePct"),
      assessment: average(rows, "scorePct"),
      attention: rows.filter((row) => row.needsAttention).length,
    };
  }, [rows]);

  const classAnalytics = useMemo(() => {
    const grouped = {};

    rows.forEach((row) => {
      if (!grouped[row.className]) {
        grouped[row.className] = [];
      }

      grouped[row.className].push(row);
    });

    return Object.entries(grouped).map(([name, students]) => ({
      name,
      learners: students.length,
      progress: average(students, "lessonPct"),
      attendance: average(students, "attendancePct"),
      assessment: average(students, "scorePct"),
    }));
  }, [rows]);

  const attentionAnalytics = useMemo(() => {
    const onTrack = rows.filter(
      (row) => !row.needsAttention
    ).length;

    const needsAttention = rows.length - onTrack;

    return [
      { name: "On track", value: onTrack },
      { name: "Needs attention", value: needsAttention },
    ];
  }, [rows]);

  const downloadCSV = () => {
    const header = [
      "Roll Number",
      "Student Name",
      "Class",
      "Lesson Progress",
      "Attendance",
      "Assessment Score",
      "Learning Status",
    ];

    const escape = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const lines = rows.map((row) =>
      [
        row.rollNumber,
        row.name,
        row.className,
        row.lessonPct,
        row.attendancePct,
        row.scorePct,
        row.needsAttention ? "Needs Attention" : "On Track",
      ]
        .map(escape)
        .join(",")
    );

    const csv = [
      header.map(escape).join(","),
      ...lines,
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "institution-learning-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="ir-loading">
        <RefreshCw className="ir-spin" size={25} />
        <p>Preparing institutional reports...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ir-error">
        <AlertTriangle size={25} />
        <p>{error}</p>
        <button onClick={loadReports}>Try Again</button>
      </div>
    );
  }

  const cards = [
    {
      title: "Total Learners",
      value: stats.students,
      icon: Users,
      color: "purple",
      description: "Learners in selected view",
    },
    {
      title: "Learning Progress",
      value: percentage(stats.progress),
      icon: TrendingUp,
      color: "blue",
      description: "Average lesson progress",
    },
    {
      title: "Attendance",
      value: percentage(stats.attendance),
      icon: ClipboardCheck,
      color: "green",
      description: "Average recorded attendance",
    },
    {
      title: "Assessment Score",
      value: percentage(stats.assessment),
      icon: GraduationCap,
      color: "orange",
      description: "Average graded score",
    },
  ];

  const tabs = [
    "Overview",
    "Learner Performance",
    "Class Analytics",
  ];

  return (
    <div className="ia ir-page">

      {/* HEADER */}

      <div className="ir-header">
        <div>
          <span className="ir-eyebrow">
            INSTITUTIONAL INSIGHTS
          </span>

          <h1>Reports & Analytics</h1>

          <p>
            Monitor learner progress, academic engagement and
            institutional learning outcomes.
          </p>
        </div>

        <div className="ir-header-actions">
          <button
            className="ir-refresh"
            onClick={loadReports}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="ir-export"
            onClick={downloadCSV}
            disabled={!rows.length}
          >
            <Download size={16} />
            Export Report
          </button>
        </div>
      </div>

      {/* FILTER BAR */}

      <div className="ir-filter-bar">

        <div className="ir-search">
          <Search size={17} />

          <input
            placeholder="Search learner or roll number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="ir-class-filter">
          <Filter size={16} />

          <select
            value={className}
            onChange={(e) => setClassName(e.target.value)}
          >
            <option value="">All Classes</option>

            {classes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <label className="ir-attention-filter">
          <input
            type="checkbox"
            checked={onlyAttention}
            onChange={(e) =>
              setOnlyAttention(e.target.checked)
            }
          />

          Needs attention only
        </label>

      </div>

      {/* NAVIGATION */}

      <div className="ir-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}

      {activeTab === "Overview" && (
        <>

          <div className="ir-stats-grid">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div className="ir-stat-card" key={card.title}>

                  <div className={`ir-stat-icon ${card.color}`}>
                    <Icon size={23} />
                  </div>

                  <div>
                    <span>{card.title}</span>
                    <h2>{card.value}</h2>
                    <small>{card.description}</small>
                  </div>

                </div>
              );
            })}
          </div>

          <div className="ir-insight-grid">

            {/* CLASS PERFORMANCE */}

            <div className="ir-card ir-chart-card">

              <div className="ir-card-heading">
                <div>
                  <h2>Class Performance</h2>
                  <p>
                    Comparison of learning progress and attendance.
                  </p>
                </div>

                <BarChart3 size={21} />
              </div>

              {classAnalytics.length ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={classAnalytics}
                    margin={{
                      top: 15,
                      right: 10,
                      left: -20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11 }}
                    />

                    <Tooltip />

                    <Legend />

                    <Bar
                      dataKey="progress"
                      name="Learning progress"
                      fill="#4C1D95"
                      radius={[5, 5, 0, 0]}
                    />

                    <Bar
                      dataKey="attendance"
                      name="Attendance"
                      fill="#C23E73"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="ir-empty">
                  No class performance data available.
                </div>
              )}

            </div>

            {/* LEARNER STATUS */}

            <div className="ir-card ir-chart-card">

              <div className="ir-card-heading">
                <div>
                  <h2>Learner Status</h2>
                  <p>
                    Learners who are on track or need attention.
                  </p>
                </div>

                <Activity size={21} />
              </div>

              {rows.length ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={attentionAnalytics}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      innerRadius={55}
                      paddingAngle={4}
                    >
                      {attentionAnalytics.map((item, index) => (
                        <Cell
                          key={item.name}
                          fill={index === 0 ? "#5A9B87" : "#C23E73"}
                        />
                      ))}
                    </Pie>

                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="ir-empty">
                  No learner status data available.
                </div>
              )}

              <div className="ir-status-summary">
                <span>
                  <i className="on-track-dot" />
                  On track:{" "}
                  {attentionAnalytics[0].value}
                </span>

                <span>
                  <i className="attention-dot" />
                  Needs attention:{" "}
                  {attentionAnalytics[1].value}
                </span>
              </div>

            </div>

          </div>

          {/* ATTENTION LIST */}

          <div className="ir-card ir-attention-card">

            <div className="ir-card-heading">
              <div>
                <h2>Learners Requiring Attention</h2>
                <p>
                  Review learners who may need additional academic support.
                </p>
              </div>

              <AlertTriangle size={21} />
            </div>

            {rows.filter((row) => row.needsAttention).length ? (
              <div className="ir-attention-list">

                {rows
                  .filter((row) => row.needsAttention)
                  .slice(0, 5)
                  .map((row) => (
                    <div className="ir-attention-item" key={row.id}>

                      <div className="ir-student-avatar">
                        {row.name?.charAt(0)?.toUpperCase()}
                      </div>

                      <div className="ir-attention-student">
                        <strong>{row.name}</strong>
                        <small>
                          {row.rollNumber} · {row.className}
                        </small>
                      </div>

                      <span className="ir-warning-badge">
                        Needs attention
                      </span>

                    </div>
                  ))}

              </div>
            ) : (
              <div className="ir-success-message">
                <CheckCircle2 size={20} />
                No learners currently require attention.
              </div>
            )}

          </div>

        </>
      )}

      {/* LEARNER PERFORMANCE */}

      {activeTab === "Learner Performance" && (

        <div className="ir-card">

          <div className="ir-card-heading">
            <div>
              <h2>Learner Performance Report</h2>
              <p>
                Individual learning and academic performance.
              </p>
            </div>

            <Users size={21} />
          </div>

          <div className="ir-table-wrapper">

            <table className="ir-table">

              <thead>
                <tr>
                  <th>Roll Number</th>
                  <th>Learner</th>
                  <th>Class</th>
                  <th>Lessons</th>
                  <th>Attendance</th>
                  <th>Assessment</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {rows.map((row) => (
                  <tr key={row.id}>

                    <td>{row.rollNumber}</td>

                    <td>
                      <div className="ir-name-cell">
                        <div className="ir-student-avatar">
                          {row.name?.charAt(0)?.toUpperCase()}
                        </div>

                        <strong>{row.name}</strong>
                      </div>
                    </td>

                    <td>{row.className}</td>

                    <td>
                      <span className="ir-progress-value">
                        {percentage(row.lessonPct)}
                      </span>
                    </td>

                    <td>
                      {percentage(row.attendancePct)}
                    </td>

                    <td>
                      {percentage(row.scorePct)}
                    </td>

                    <td>
                      <span
                        className={
                          row.needsAttention
                            ? "ir-status attention"
                            : "ir-status good"
                        }
                      >
                        {row.needsAttention
                          ? "Needs attention"
                          : "On track"}
                      </span>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

            {!rows.length && (
              <div className="ir-empty">
                No learners found for the selected filters.
              </div>
            )}

          </div>

        </div>

      )}

      {/* CLASS ANALYTICS */}

      {activeTab === "Class Analytics" && (

        <div className="ir-card">

          <div className="ir-card-heading">
            <div>
              <h2>Class-wise Learning Analytics</h2>
              <p>
                Compare the learning outcomes of different classes.
              </p>
            </div>

            <GraduationCap size={22} />
          </div>

          <div className="ir-class-grid">

            {classAnalytics.map((item) => (

              <div className="ir-class-card" key={item.name}>

                <div className="ir-class-card-header">
                  <div className="ir-class-icon">
                    <BookOpen size={20} />
                  </div>

                  <div>
                    <h3>{item.name}</h3>
                    <span>{item.learners} learners</span>
                  </div>
                </div>

                <div className="ir-metric">
                  <div>
                    <span>Learning progress</span>
                    <strong>{percentage(item.progress)}</strong>
                  </div>

                  <div className="ir-progress-track">
                    <div
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>

                <div className="ir-metric">
                  <div>
                    <span>Attendance</span>
                    <strong>{percentage(item.attendance)}</strong>
                  </div>

                  <div className="ir-progress-track attendance">
                    <div
                      style={{ width: `${item.attendance}%` }}
                    />
                  </div>
                </div>

                <div className="ir-metric">
                  <div>
                    <span>Assessment score</span>
                    <strong>{percentage(item.assessment)}</strong>
                  </div>

                  <div className="ir-progress-track assessment">
                    <div
                      style={{ width: `${item.assessment}%` }}
                    />
                  </div>
                </div>

              </div>

            ))}

          </div>

          {!classAnalytics.length && (
            <div className="ir-empty">
              No class analytics available.
            </div>
          )}

        </div>

      )}

      {/* FOOTNOTE */}

      <div className="ir-footer-note">
        <Activity size={17} />

        <p>
          Learners are marked as needing attention when they have
          no recently completed lessons, attendance below 75%,
          or lesson progress below 40%.
        </p>
      </div>

    </div>
  );
}