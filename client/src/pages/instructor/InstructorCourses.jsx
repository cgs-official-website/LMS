import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  Users,
} from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import InstructorCourseModal from "./InstructorCourseModal";
import {
  CourseThumbnail,
  EmptyState,
  ErrorState,
  formatCurrency,
  formatLevel,
  LoadingState,
  StatusBadge,
} from "../../components/dashboard/DashboardShared";

const STATUS_TABS = [
  { key: "ALL", label: "All Courses" },
  { key: "PENDING", label: "Pending Approval" },
  { key: "PUBLISHED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
  { key: "CHANGES_REQUESTED", label: "Changes Requested" },
  { key: "DRAFT", label: "Draft" },
];

function InstructorCourses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(searchParams.get("create") === "1");
  const [actionToast, setActionToast] = useState("");

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const data = await instructorApi.listCourses(params);
      setCourses(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your courses.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  useEffect(() => {
    const handleRefresh = () => loadCourses();
    window.addEventListener("instructor:live-refresh", handleRefresh);
    return () => window.removeEventListener("instructor:live-refresh", handleRefresh);
  }, [loadCourses]);

  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setModalOpen(true);
    }
  }, [searchParams]);

  const closeModal = () => {
    setModalOpen(false);
    if (searchParams.get("create")) {
      const next = new URLSearchParams(searchParams);
      next.delete("create");
      setSearchParams(next, { replace: true });
    }
  };

  const handleSavedCourse = (created, targetStatus) => {
    closeModal();
    setActionToast(
      targetStatus === "PENDING"
        ? `"${created.title}" with all modules & resources was submitted to Super Admin for approval.`
        : `"${created.title}" saved as draft. You can continue adding content or submit for approval anytime.`
    );
    setTimeout(() => setActionToast(""), 5000);
    loadCourses();
    if (created?.id && targetStatus === "DRAFT") {
      navigate(`/instructor/courses/${created.id}`);
    }
  };

  const handleSubmitForApproval = async (course) => {
    try {
      await instructorApi.submitForReview(course.id);
      setActionToast(`"${course.title}" submitted to Super Admin for approval.`);
      setTimeout(() => setActionToast(""), 4000);
      loadCourses();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit course for approval.");
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete "${course.title}" and all its lessons? This cannot be undone.`)) {
      return;
    }
    try {
      await instructorApi.deleteCourse(course.id);
      loadCourses();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete course.");
    }
  };

  return (
    <div>
      {actionToast && <div className="dash-alert success">{actionToast}</div>}

      <div className="dash-page-header">
        <div>
          <h1>My Courses</h1>
          <p>
            Submit new course requests to Super Admin and manage lessons, videos, documents, quizzes, and assignments once approved.
          </p>
        </div>
        <button type="button" className="dash-btn dash-btn-accent" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Submit Course Request
        </button>
      </div>

      <div className="dash-toolbar">
        <div className="dash-tabs" role="tablist">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`dash-tab ${statusFilter === tab.key ? "active" : ""}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="dash-search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Filter by title or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading your courses..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCourses} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses found"
          description="Create your first course and start designing modules and lessons for learners."
          action={
            <button type="button" className="dash-btn dash-btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={15} /> Create Course
            </button>
          }
        />
      ) : (
        <div className="dash-course-grid">
          {courses.map((course) => {
            const isApproved = course.status === "PUBLISHED";
            const isRejected = course.status === "REJECTED" || course.status === "CHANGES_REQUESTED";
            const canSubmit = ["DRAFT", "REJECTED", "CHANGES_REQUESTED"].includes(course.status);
            return (
              <article className="dash-course-card" key={course.id}>
                <CourseThumbnail
                  title={course.title}
                  category={course.category}
                  thumbnailUrl={course.thumbnailUrl}
                  badge={<StatusBadge status={isApproved ? "APPROVED" : course.status} />}
                />
                <div className="dash-course-card-body">
                  <div className="dash-course-meta-row">
                    <span className="dash-pill">{course.category}</span>
                    <span className="dash-pill">{formatLevel(course.level)}</span>
                  </div>

                  <h3 className="dash-course-card-title">{course.title}</h3>
                  <p className="dash-course-card-sub">
                    {course.subtitle || course.description}
                  </p>

                  {course.status === "PENDING" && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "8px 10px",
                        borderRadius: 8,
                        background: "#FFFBEB",
                        border: "1px solid #FDE68A",
                        color: "#92400E",
                        fontSize: 12,
                        marginBottom: 10,
                      }}
                    >
                      <Clock size={14} style={{ flexShrink: 0 }} />
                      <span>Awaiting Super Admin approval to unlock content management.</span>
                    </div>
                  )}

                  {isApproved && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "8px 10px",
                        borderRadius: 8,
                        background: "#ECFDF5",
                        border: "1px solid #A7F3D0",
                        color: "#065F46",
                        fontSize: 12,
                        marginBottom: 10,
                      }}
                    >
                      <CheckCircle2 size={14} style={{ flexShrink: 0 }} />
                      <span>Approved — lessons, videos, documents, quizzes &amp; assignments unlocked.</span>
                    </div>
                  )}

                  {isRejected && (
                    <div
                      style={{
                        padding: "9px 11px",
                        borderRadius: 8,
                        background: "#FEF2F2",
                        border: "1px solid #FECACA",
                        color: "#991B1B",
                        fontSize: 12,
                        marginBottom: 10,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, marginBottom: 3 }}>
                        <AlertCircle size={14} />
                        <span>
                          {course.status === "REJECTED"
                            ? "Rejected by Super Admin"
                            : "Changes Requested by Super Admin"}
                        </span>
                      </div>
                      <div style={{ color: "#7F1D1D", lineHeight: 1.45 }}>
                        {course.reviewNote || "No reason provided."}
                      </div>
                    </div>
                  )}

                  <div className="dash-course-stats">
                    <span>
                      <BookOpen size={13} /> {course.lessonCount} lessons
                    </span>
                    <span>
                      <Users size={13} /> {course.enrollmentCount} learners
                    </span>
                    <span>
                      <Star size={13} color="#E5A53B" fill={course.averageRating ? "#E5A53B" : "transparent"} />{" "}
                      {course.averageRating || "New"}
                    </span>
                  </div>

                  <div className="dash-course-card-footer">
                    <span className={`inst-price-tag ${course.price === 0 ? "free" : ""}`}>
                      {formatCurrency(course.price)}
                    </span>

                    <div className="inst-course-actions">
                      <Link
                        to={`/instructor/courses/${course.id}`}
                        className="dash-btn dash-btn-primary dash-btn-sm"
                      >
                        <Edit3 size={13} /> {isApproved ? "Manage Content" : "Open Request"}
                      </Link>
                      {canSubmit && (
                        <button
                          type="button"
                          className="dash-icon-btn"
                          onClick={() => handleSubmitForApproval(course)}
                          title="Submit for Super Admin Approval"
                        >
                          <Send size={15} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="dash-icon-btn danger"
                        onClick={() => handleDelete(course)}
                        title="Delete Course"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <InstructorCourseModal
        open={modalOpen}
        onClose={closeModal}
        onSaved={handleSavedCourse}
      />
    </div>
  );
}

export default InstructorCourses;
