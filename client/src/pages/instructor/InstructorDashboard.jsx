import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  DollarSign,
  Plus,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAuth } from "../../context/AuthContext";
import { instructorApi } from "../../services/instructorApi";
import {
  AvatarInitials,
  EmptyState,
  ErrorState,
  formatCurrency,
  formatDate,
  formatMoney,
  LoadingState,
  StatCard,
  StatusBadge,
} from "../../components/dashboard/DashboardShared";

function InstructorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await instructorApi.getDashboard();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load instructor dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const handleRefresh = () => loadDashboard();
    window.addEventListener("instructor:live-refresh", handleRefresh);
    return () => window.removeEventListener("instructor:live-refresh", handleRefresh);
  }, [loadDashboard]);

  if (loading) return <LoadingState label="Loading your Instructor Studio..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const { stats, monthlyTrend, topCourses, recentEnrollments } = data;

  return (
    <div>
      {/* Hero Banner */}
      <section className="dash-hero-banner">
        <div>
          <span className="dash-hero-eyebrow">
            <Sparkles size={12} /> Independent Instructor Studio
          </span>
          <h1>Welcome back, {user?.firstName || user?.name || "Instructor"}!</h1>
          <p>
            You have <strong>{stats.publishedCourses}</strong> published{" "}
            {stats.publishedCourses === 1 ? "course" : "courses"} reaching{" "}
            <strong>{stats.totalLearners}</strong>{" "}
            {stats.totalLearners === 1 ? "learner" : "learners"} with an average completion rate of{" "}
            <strong>{stats.completionRate}%</strong>.
          </p>
        </div>
        <div className="dash-hero-actions">
          <Link to="/instructor/courses?create=1" className="dash-btn dash-btn-mint">
            <Plus size={16} /> Create New Course
          </Link>
          <Link to="/instructor/courses" className="dash-btn dash-btn-ghost-light">
            Manage Courses <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="dash-stats-grid">
        <StatCard
          icon={BookOpen}
          label="Total Courses"
          value={stats.totalCourses}
          subtext={`${stats.publishedCourses} published · ${stats.draftCourses} drafts`}
          tone="navy"
        />
        <StatCard
          icon={Users}
          label="Enrolled Learners"
          value={stats.totalLearners}
          subtext={`${stats.totalEnrollments} total enrollments`}
          tone="plum"
        />
        <StatCard
          icon={Star}
          label="Average Rating"
          value={stats.totalReviews ? `${stats.averageRating} / 5` : "—"}
          subtext={`${stats.totalReviews} learner review${stats.totalReviews === 1 ? "" : "s"}`}
          tone="amber"
        />
        <StatCard
          icon={DollarSign}
          label="Total Revenue"
          value={formatMoney(stats.totalRevenue)}
          subtext="Gross earnings across courses"
          tone="emerald"
        />
      </section>

      {/* Charts */}
      <section className="dash-grid-main-side">
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Enrollment & Revenue Trend</h3>
              <p>Last 6 months of course activity</p>
            </div>
            <Link to="/instructor/earnings" className="dash-btn dash-btn-outline dash-btn-sm">
              View Earnings
            </Link>
          </div>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={monthlyTrend} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="instRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D356D" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#1D356D" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="instEnrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C23E73" stopOpacity={0.26} />
                    <stop offset="95%" stopColor="#C23E73" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F7" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "#748096", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#748096", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #E6EAF2",
                    boxShadow: "0 10px 25px rgba(20,36,76,0.1)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="enrollments"
                  name="Enrollments"
                  stroke="#C23E73"
                  strokeWidth={2.5}
                  fill="url(#instEnrGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue ($)"
                  stroke="#1D356D"
                  strokeWidth={2.5}
                  fill="url(#instRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Top Courses</h3>
              <p>Highest enrollment & ratings</p>
            </div>
            <Link to="/instructor/courses" className="dash-btn dash-btn-outline dash-btn-sm">
              All
            </Link>
          </div>

          {topCourses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No courses yet"
              description="Publish your first course to start tracking performance."
              action={
                <Link to="/instructor/courses?create=1" className="dash-btn dash-btn-primary dash-btn-sm">
                  <Plus size={14} /> Create Course
                </Link>
              }
            />
          ) : (
            <div className="inst-top-course-list">
              {topCourses.map((course, idx) => (
                <Link
                  key={course.id}
                  to={`/instructor/courses/${course.id}`}
                  className="inst-top-course-item"
                >
                  <span className="inst-rank-badge">{idx + 1}</span>
                  <div className="inst-top-course-info">
                    <strong>{course.title}</strong>
                    <span>
                      {course.enrollmentCount} learners · {course.averageRating || "—"}★
                    </span>
                  </div>
                  <div className="inst-top-course-rev">
                    <div>{formatCurrency(course.price)}</div>
                    <small style={{ color: "#748096", fontWeight: 500 }}>
                      {formatMoney(course.revenue)}
                    </small>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Bar chart + Recent Enrollments */}
      <section className="dash-grid-main-side">
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Recent Enrollments</h3>
              <p>Latest learners who joined your courses</p>
            </div>
            <Link to="/instructor/learners" className="dash-btn dash-btn-outline dash-btn-sm">
              View All Learners
            </Link>
          </div>

          {recentEnrollments.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No learners enrolled yet"
              description="Share your published courses with learners to see enrollments here."
            />
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Learner</th>
                    <th>Course</th>
                    <th>Progress</th>
                    <th>Status</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEnrollments.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="dash-user-cell">
                          <AvatarInitials name={item.learnerName} size={34} />
                          <div>
                            <strong>{item.learnerName}</strong>
                            <small>{item.learnerEmail}</small>
                          </div>
                        </div>
                      </td>
                      <td>{item.courseTitle}</td>
                      <td style={{ minWidth: 130 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div className="dash-progress-track">
                            <div
                              className={`dash-progress-fill ${item.progressPercent >= 100 ? "complete" : ""}`}
                              style={{ width: `${Math.round(item.progressPercent)}%` }}
                            />
                          </div>
                          <small style={{ fontWeight: 700, color: "#1D356D" }}>
                            {Math.round(item.progressPercent)}%
                          </small>
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td>{formatDate(item.enrolledAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Enrollments by Course</h3>
              <p>Distribution across your top courses</p>
            </div>
          </div>
          {topCourses.length === 0 ? (
            <EmptyState icon={BookOpen} title="No chart data" description="Add courses to view comparisons." />
          ) : (
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <BarChart
                  data={topCourses.map((c) => ({
                    name: c.title.length > 14 ? `${c.title.slice(0, 14)}…` : c.title,
                    learners: c.enrollmentCount,
                  }))}
                  margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F7" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: "#748096", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: "#748096", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #E6EAF2",
                    }}
                  />
                  <Bar dataKey="learners" name="Learners" fill="#52366F" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default InstructorDashboard;
