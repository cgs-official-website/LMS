import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  BookOpen,
  Edit3,
  Globe,
  Plus,
  Search,
  Star,
  Trash2,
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

const STATUS_TABS = ["ALL", "PUBLISHED", "DRAFT", "ARCHIVED"];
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
  status: "DRAFT",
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

  const handleTogglePublish = async (course) => {
    const nextStatus = course.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      await instructorApi.updateCourse(course.id, { status: nextStatus });
      loadCourses();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update course status.");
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
      <div className="dash-page-header">
        <div>
          <h1>My Courses</h1>
          <p>Manage your catalog, build curriculums, and publish to learners.</p>
        </div>
        <button type="button" className="dash-btn dash-btn-accent" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Create New Course
        </button>
      </div>

      <div className="dash-toolbar">
        <div className="dash-tabs" role="tablist">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`dash-tab ${statusFilter === tab ? "active" : ""}`}
              onClick={() => setStatusFilter(tab)}
            >
              {tab === "ALL" ? "All Courses" : tab.charAt(0) + tab.slice(1).toLowerCase()}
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
          {courses.map((course) => (
            <article className="dash-course-card" key={course.id}>
              <CourseThumbnail
                title={course.title}
                category={course.category}
                thumbnailUrl={course.thumbnailUrl}
                badge={<StatusBadge status={course.status} />}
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
                      <Edit3 size={13} /> Builder
                    </Link>
                    <button
                      type="button"
                      className="dash-icon-btn"
                      onClick={() => handleTogglePublish(course)}
                      title={course.status === "PUBLISHED" ? "Move to Draft" : "Publish Course"}
                    >
                      <Globe size={15} />
                    </button>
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
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Create a New Course"
        subtitle="Fill in the essentials. You can add modules and lessons right after."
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
              <label>Initial Status</label>
              <select
                className="dash-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="DRAFT">Save as Draft</option>
                <option value="PUBLISHED">Publish Immediately</option>
              </select>
            </div>

            <div className="dash-field full">
              <label>Cover Image URL (optional)</label>
              <input
                type="url"
                className="dash-input"
                placeholder="https://example.com/cover.jpg"
                value={form.thumbnailUrl}
                onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
              />
            </div>
          </div>

          <div className="dash-modal-actions">
            <button type="button" className="dash-btn dash-btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={submitting}>
              {submitting ? "Creating..." : "Create & Open Builder"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default InstructorCourses;
