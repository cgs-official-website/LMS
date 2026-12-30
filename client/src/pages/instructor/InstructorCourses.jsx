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
  Upload,
  Users,
} from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  CourseThumbnail,
  EmptyState,
  ErrorState,
  formatCurrency,
  formatLevel,
  LoadingState,
  Modal,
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
const CATEGORIES = [
  "Web Development",
  "Data Science",
  "Design",
  "Business",
  "AI & Machine Learning",
  "Marketing",
  "Photography",
  "Personal Growth",
];

const emptyForm = {
  title: "",
  subtitle: "",
  description: "",
  category: "Web Development",
  level: "BEGINNER",
  price: "0",
  language: "English",
  durationHours: "4",
  thumbnailUrl: "",
  status: "PENDING",
};

function InstructorCourses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(searchParams.get("create") === "1");
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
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
    setFormError("");
    setForm(emptyForm);
    if (searchParams.get("create")) {
      const next = new URLSearchParams(searchParams);
      next.delete("create");
      setSearchParams(next, { replace: true });
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const created = await instructorApi.createCourse({
        ...form,
        price: Number(form.price) || 0,
        durationHours: Number(form.durationHours) || 0,
      });
      closeModal();
      navigate(`/instructor/courses/${created.id}`);
    } catch (err) {
      setFormError(err.response?.data?.message || "Could not create course.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError("");
    setUploadingCover(true);
    try {
      const uploaded = await instructorApi.uploadCourseFile(file, "image");
      setForm((prev) => ({ ...prev, thumbnailUrl: uploaded.fileUrl || "" }));
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to upload cover image.");
    } finally {
      setUploadingCover(false);
      e.target.value = "";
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

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Submit New Course Request"
        subtitle="New courses are reviewed by Super Admin before lessons, videos, documents, quizzes, and assignments unlock."
        width={640}
      >
        {formError && <div className="dash-alert error">{formError}</div>}
        <form onSubmit={handleCreate}>
          <div className="dash-form-grid">
            <div className="dash-field full">
              <label>Course Title *</label>
              <input
                className="dash-input"
                placeholder="e.g., Full-Stack React & Node.js Bootcamp"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>

            <div className="dash-field full">
              <label>Short Subtitle</label>
              <input
                className="dash-input"
                placeholder="A compelling one-line promise for learners"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              />
            </div>

            <div className="dash-field full">
              <label>Description *</label>
              <textarea
                className="dash-textarea"
                placeholder="Describe what learners will build, achieve, and master..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>

            <div className="dash-field">
              <label>Category *</label>
              <select
                className="dash-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="dash-field">
              <label>Level</label>
              <select
                className="dash-select"
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
                <option value="ALL_LEVELS">All Levels</option>
              </select>
            </div>

            <div className="dash-field">
              <label>Price (USD — 0 for Free)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="dash-input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>

            <div className="dash-field">
              <label>Estimated Duration (Hours)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                className="dash-input"
                value={form.durationHours}
                onChange={(e) => setForm({ ...form, durationHours: e.target.value })}
              />
            </div>

            <div className="dash-field">
              <label>Language</label>
              <input
                className="dash-input"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
              />
            </div>

            <div className="dash-field">
              <label>Request Mode</label>
              <select
                className="dash-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="PENDING">Submit for Approval (Pending)</option>
                <option value="DRAFT">Save as Draft</option>
              </select>
            </div>

            <div className="dash-field full">
              <label>Cover Image URL or Upload (optional)</label>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <input
                  className="dash-input"
                  style={{ flex: 1, minWidth: 200 }}
                  placeholder="https://example.com/cover.jpg or upload an image"
                  value={form.thumbnailUrl}
                  onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                />
                <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                  <Upload size={14} /> {uploadingCover ? "Uploading..." : "Upload Image"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    style={{ display: "none" }}
                    onChange={handleCoverUpload}
                    disabled={uploadingCover}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="dash-modal-actions">
            <button type="button" className="dash-btn dash-btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button
              type="submit"
              className="dash-btn dash-btn-primary"
              disabled={submitting || uploadingCover}
            >
              {submitting
                ? "Submitting..."
                : form.status === "DRAFT"
                ? "Save Draft"
                : "Submit Course Request"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default InstructorCourses;
