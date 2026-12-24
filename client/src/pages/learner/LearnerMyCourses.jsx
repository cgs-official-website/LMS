import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BookOpen, Compass, Play } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  CourseThumbnail,
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
  StatusBadge,
} from "../../components/dashboard/DashboardShared";

const STATUS_TABS = [
  { id: "ALL", label: "All Enrolled" },
  { id: "ACTIVE", label: "In Progress" },
  { id: "COMPLETED", label: "Completed" },
];

function LearnerMyCourses() {
  const [enrollments, setEnrollments] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEnrollments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = statusFilter !== "ALL" ? { status: statusFilter } : {};
      const data = await learnerApi.listMyEnrollments(params);
      setEnrollments(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your courses.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadEnrollments();
  }, [loadEnrollments]);

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>My Learning</h1>
          <p>Resume active lessons, track completion, and revisit completed courses.</p>
        </div>
        <Link to="/learner/explore" className="dash-btn dash-btn-primary">
          <Compass size={15} /> Find More Courses
        </Link>
      </div>

      <div className="dash-toolbar">
        <div className="dash-tabs">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`dash-tab ${statusFilter === tab.id ? "active" : ""}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading your enrolled courses..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadEnrollments} />
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses in this list yet"
          description="Explore the catalog and enroll in courses to build your personal learning library."
          action={
            <Link to="/learner/explore" className="dash-btn dash-btn-accent dash-btn-sm">
              <Compass size={14} /> Explore Courses
            </Link>
          }
        />
      ) : (
        <div className="dash-course-grid">
          {enrollments.map((item) => (
            <article className="dash-course-card" key={item.enrollmentId}>
              <CourseThumbnail
                title={item.title}
                category={item.category}
                thumbnailUrl={item.thumbnailUrl}
                badge={<StatusBadge status={item.status} />}
              />
              <div className="dash-course-card-body">
                <div className="dash-course-meta-row">
                  <span className="dash-pill">{item.category}</span>
                  <small style={{ color: "#7E8A9F" }}>
                    Active {formatDate(item.lastAccessedAt)}
                  </small>
                </div>

                <h3 className="dash-course-card-title">{item.title}</h3>
                <p className="dash-course-card-sub" style={{ marginBottom: 10 }}>
                  By {item.instructorName}
                </p>

                <div style={{ marginTop: "auto" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}>
                    <span style={{ color: "#6B768B" }}>
                      {item.completedLessons}/{item.totalLessons} lessons done
                    </span>
                    <strong style={{ color: item.progressPercent >= 100 ? "#21865D" : "#1D356D" }}>
                      {item.progressPercent}%
                    </strong>
                  </div>
                  <div className="dash-progress-track">
                    <div
                      className={`dash-progress-fill ${item.progressPercent >= 100 ? "complete" : ""}`}
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="dash-course-card-footer">
                  <Link
                    to={`/learner/courses/${item.courseId}`}
                    className="dash-btn dash-btn-primary dash-btn-sm"
                  >
                    <Play size={13} /> {item.status === "COMPLETED" ? "Review Course" : "Continue"}
                  </Link>
                  {item.certificateNumber && (
                    <Link
                      to="/learner/certificates"
                      className="dash-btn dash-btn-outline dash-btn-sm"
                    >
                      <Award size={13} /> Certificate
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default LearnerMyCourses;
