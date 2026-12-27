import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Play,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAuth } from "../../context/AuthContext";
import { learnerApi } from "../../services/learnerApi";
import {
  CourseThumbnail,
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
  StatCard,
} from "../../components/dashboard/DashboardShared";

function LearnerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await learnerApi.getDashboard();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your learner dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState label="Preparing your learning hub..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const { stats, continueLearning, progressChart, recentCertificates, recentNotifications } = data;

  return (
    <div>
      {/* Hero Banner */}
      <section className="dash-hero-banner">
        <div>
          <span className="dash-hero-eyebrow">
            <Sparkles size={12} /> Individual Learner Workspace
          </span>
          <h1>Welcome back, {user?.firstName || user?.name || "Learner"}!</h1>
          <p>
            You are enrolled in <strong>{stats.totalEnrolled}</strong>{" "}
            {stats.totalEnrolled === 1 ? "course" : "courses"}, completed{" "}
            <strong>{stats.completedCourses}</strong>, and earned{" "}
            <strong>{stats.certificatesCount}</strong>{" "}
            {stats.certificatesCount === 1 ? "certificate" : "certificates"}. Keep going!
          </p>
        </div>
        <div className="dash-hero-actions">
          <Link to="/learner/my-courses" className="dash-btn dash-btn-mint">
            <Play size={15} /> Continue Learning
          </Link>
          <Link to="/learner/explore" className="dash-btn dash-btn-ghost-light">
            Explore Courses <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="dash-stats-grid">
        <StatCard
          icon={BookOpen}
          label="Enrolled Courses"
          value={stats.totalEnrolled}
          subtext={`${stats.inProgressCourses} currently active`}
          tone="navy"
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed Courses"
          value={stats.completedCourses}
          subtext={`${stats.averageProgress}% average progress`}
          tone="emerald"
        />
        <StatCard
          icon={Award}
          label="Certificates Earned"
          value={stats.certificatesCount}
          subtext="Downloadable credentials"
          tone="pink"
        />
        <StatCard
          icon={Clock}
          label="Hours Learned"
          value={`${stats.hoursLearned}h`}
          subtext="Completed lesson time"
          tone="plum"
        />
      </section>

      {/* Continue Learning */}
      <section className="dash-card" style={{ marginBottom: 24 }}>
        <div className="dash-card-header">
          <div>
            <h3>Continue Learning</h3>
            <p>Pick up right where you left off</p>
          </div>
          <Link to="/learner/my-courses" className="dash-btn dash-btn-outline dash-btn-sm">
            My Learning
          </Link>
        </div>

        {continueLearning.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="Start your next course"
            description="Browse courses published by independent instructors and enroll to begin learning."
            action={
              <Link to="/learner/explore" className="dash-btn dash-btn-primary dash-btn-sm">
                <Compass size={14} /> Explore Catalog
              </Link>
            }
          />
        ) : (
          <div className="lrn-continue-grid">
            {continueLearning.map((item) => (
              <article className="lrn-continue-card" key={item.enrollmentId}>
                <CourseThumbnail
                  title={item.title}
                  category={item.category}
                  thumbnailUrl={item.thumbnailUrl}
                  height="100%"
                />
                <div className="lrn-continue-body">
                  <div>
                    <span className="dash-pill" style={{ marginBottom: 6 }}>
                      {item.category}
                    </span>
                    <h4>{item.title}</h4>
                    <div className="lrn-continue-next">Next: {item.nextLessonTitle}</div>
                  </div>

                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 5 }}>
                      <span style={{ color: "#748096" }}>
                        {item.completedLessons}/{item.totalLessons} lessons
                      </span>
                      <strong style={{ color: "#1D356D" }}>{item.progressPercent}%</strong>
                    </div>
                    <div className="dash-progress-track">
                      <div
                        className="dash-progress-fill"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="lrn-continue-foot">
                    <span>By {item.instructorName}</span>
                    <Link
                      to={`/learner/courses/${item.courseId}`}
                      className="dash-btn dash-btn-primary dash-btn-sm"
                    >
                      Resume <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Progress Chart + Certificates / Updates */}
      <section className="dash-grid-main-side">
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Course Progress Overview</h3>
              <p>Completion percentage across your enrolled courses</p>
            </div>
          </div>

          {progressChart.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No progress data yet"
              description="Enroll in a course and complete lessons to visualize your learning progress."
            />
          ) : (
            <div style={{ width: "100%", height: 270 }}>
              <ResponsiveContainer>
                <BarChart data={progressChart} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F7" vertical={false} />
                  <XAxis dataKey="course" tick={{ fill: "#748096", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: "#748096", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v) => `${v}%`}
                    contentStyle={{ borderRadius: 12, border: "1px solid #E6EAF2" }}
                  />
                  <Bar dataKey="progress" name="Completion" fill="#1D356D" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="dash-card">
            <div className="dash-card-header">
              <div>
                <h3>Latest Certificates</h3>
                <p>Earned credentials</p>
              </div>
              <Link to="/learner/certificates" className="dash-btn dash-btn-outline dash-btn-sm">
                View All
              </Link>
            </div>
            {recentCertificates.length === 0 ? (
              <p style={{ color: "#748096", fontSize: 13, margin: 0 }}>
                Complete 100% of any course to unlock your official certificate.
              </p>
            ) : (
              recentCertificates.map((cert) => (
                <div
                  key={cert.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 0",
                    borderBottom: "1px solid #F1F4F9",
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: "#FEF4DF",
                      color: "#B47B14",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Award size={19} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong style={{ display: "block", fontSize: 13, color: "#1D356D" }}>
                      {cert.courseTitle}
                    </strong>
                    <small style={{ color: "#7E8A9F" }}>
                      {cert.certificateNumber} · {formatDate(cert.issuedAt)}
                    </small>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="dash-card">
            <div className="dash-card-header">
              <div>
                <h3>Recent Updates</h3>
                <p>Announcements & milestones</p>
              </div>
              <Link to="/learner/announcements" className="dash-btn dash-btn-outline dash-btn-sm">
                All
              </Link>
            </div>
            {recentNotifications.length === 0 ? (
              <p style={{ color: "#748096", fontSize: 13, margin: 0 }}>No updates yet.</p>
            ) : (
              recentNotifications.slice(0, 3).map((n) => (
                <div
                  key={n.id}
                  style={{
                    display: "flex",
                    gap: 10,
                    padding: "10px 0",
                    borderBottom: "1px solid #F1F4F9",
                  }}
                >
                  <Bell size={16} color={n.isRead ? "#94A3B8" : "#C23E73"} style={{ marginTop: 2, flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: "block", fontSize: 12.5, color: "#1D356D" }}>
                      {n.title}
                    </strong>
                    <small style={{ color: "#7E8A9F" }}>{formatDate(n.createdAt)}</small>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default LearnerDashboard;
