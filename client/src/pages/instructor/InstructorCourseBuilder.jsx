import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderPlus,
  Globe,
  Megaphone,
  Paperclip,
  Plus,
  Save,
  Trash2,
  Video,
} from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  EmptyState,
  ErrorState,
  formatCurrency,
  formatDate,
  formatLevel,
  LoadingState,
  Modal,
  StarRating,
  StatusBadge,
} from "../../components/dashboard/DashboardShared";

const LESSON_ICON = {
  VIDEO: Video,
  ARTICLE: FileText,
  RESOURCE: Paperclip,
};

function InstructorCourseBuilder() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("curriculum");
  const [expandedModules, setExpandedModules] = useState({});
  const [toast, setToast] = useState("");

  // Course details form
  const [detailsForm, setDetailsForm] = useState(null);
  const [savingDetails, setSavingDetails] = useState(false);

  // Module modal
  const [moduleModal, setModuleModal] = useState({ open: false, title: "", description: "" });

  // Lesson modal
  const [lessonModal, setLessonModal] = useState({
    open: false,
    moduleId: null,
    title: "",
    type: "VIDEO",
    videoUrl: "",
    resourceUrl: "",
    content: "",
    durationMinutes: "10",
    isFreePreview: false,
  });

  // Announcement form
  const [annForm, setAnnForm] = useState({ title: "", message: "" });
  const [postingAnn, setPostingAnn] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await instructorApi.getCourseDetail(courseId);
      setCourse(data);
      setDetailsForm({
        title: data.title,
        subtitle: data.subtitle || "",
        description: data.description,
        category: data.category,
        level: data.level,
        price: String(data.price ?? 0),
        language: data.language || "English",
        durationHours: String(data.durationHours ?? 0),
        thumbnailUrl: data.thumbnailUrl || "",
        learningObjectivesText: (data.learningObjectives || []).join("\n"),
      });
      setExpandedModules((prev) => {
        const next = { ...prev };
        for (const m of data.modules) {
          if (next[m.id] === undefined) next[m.id] = true;
        }
        return next;
      });
    } catch (err) {
      setError(err.response?.data?.message || "Could not load course builder.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleStatusChange = async (status) => {
    try {
      await instructorApi.updateCourse(courseId, { status });
      showToast(`Course status updated to ${status.toLowerCase()}.`);
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update status.");
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSavingDetails(true);
    try {
      await instructorApi.updateCourse(courseId, {
        ...detailsForm,
        price: Number(detailsForm.price) || 0,
        durationHours: Number(detailsForm.durationHours) || 0,
        learningObjectives: (detailsForm.learningObjectivesText || "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      showToast("Course details saved successfully.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save details.");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleSubmitForReview = async () => {
    try {
      await instructorApi.submitForReview(courseId);
      showToast("Course submitted for Super Admin review!");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit course for review.");
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    try {
      await instructorApi.createModule(courseId, {
        title: moduleModal.title,
        description: moduleModal.description,
      });
      setModuleModal({ open: false, title: "", description: "" });
      showToast("Module added to curriculum.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add module.");
    }
  };

  const handleDeleteModule = async (moduleId, title) => {
    if (!window.confirm(`Delete module "${title}" and its lessons?`)) return;
    try {
      await instructorApi.deleteModule(moduleId);
      showToast("Module removed.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete module.");
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    try {
      await instructorApi.createLesson(lessonModal.moduleId, {
        title: lessonModal.title,
        type: lessonModal.type,
        videoUrl: lessonModal.videoUrl,
        resourceUrl: lessonModal.resourceUrl,
        content: lessonModal.content,
        durationMinutes: Number(lessonModal.durationMinutes) || 0,
        isFreePreview: lessonModal.isFreePreview,
      });
      setLessonModal({
        open: false,
        moduleId: null,
        title: "",
        type: "VIDEO",
        videoUrl: "",
        content: "",
        durationMinutes: "10",
        isFreePreview: false,
      });
      showToast("Lesson added successfully.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add lesson.");
    }
  };

  const handleDeleteLesson = async (lessonId, title) => {
    if (!window.confirm(`Delete lesson "${title}"?`)) return;
    try {
      await instructorApi.deleteLesson(lessonId);
      showToast("Lesson removed.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete lesson.");
    }
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    setPostingAnn(true);
    try {
      const res = await instructorApi.createAnnouncement(courseId, annForm);
      setAnnForm({ title: "", message: "" });
      showToast(`Announcement sent to ${res.notifiedCount} learner(s).`);
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to post announcement.");
    } finally {
      setPostingAnn(false);
    }
  };

  if (loading) return <LoadingState label="Opening course builder..." />;
  if (error) return <ErrorState message={error} onRetry={loadCourse} />;
  if (!course) return null;

  return (
    <div>
      {toast && <div className="dash-alert success">{toast}</div>}

      <div className="inst-builder-header">
        <div>
          <Link to="/instructor/courses" className="inst-builder-back">
            <ArrowLeft size={14} /> Back to My Courses
          </Link>
          <h1>{course.title}</h1>
          <div className="inst-builder-meta">
            <StatusBadge status={course.status} />
            {course.approvalStatus && course.approvalStatus !== "NOT_SUBMITTED" && (
              <span className="dash-badge badge-info">
                Approval: {course.approvalStatus.replace(/_/g, " ")}
              </span>
            )}
            <span className="dash-pill">{course.category}</span>
            <span className="dash-pill">{formatLevel(course.level)}</span>
            <span className="dash-pill accent">{formatCurrency(course.price)}</span>
            <small style={{ color: "#748096" }}>
              {course.moduleCount} modules · {course.lessonCount} lessons · {course.enrollmentCount} learners
            </small>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {course.approvalStatus !== "PENDING_REVIEW" && course.approvalStatus !== "APPROVED" && (
            <button
              type="button"
              className="dash-btn dash-btn-outline"
              onClick={handleSubmitForReview}
            >
              Submit for Approval
            </button>
          )}
          {course.status !== "PUBLISHED" ? (
            <button
              type="button"
              className="dash-btn dash-btn-accent"
              onClick={() => handleStatusChange("PUBLISHED")}
            >
              <Globe size={15} /> Publish Course
            </button>
          ) : (
            <button
              type="button"
              className="dash-btn dash-btn-outline"
              onClick={() => handleStatusChange("DRAFT")}
            >
              Unpublish to Draft
            </button>
          )}
          <button
            type="button"
            className="dash-btn dash-btn-primary"
            onClick={() => setModuleModal({ open: true, title: "", description: "" })}
          >
            <FolderPlus size={15} /> Add Module
          </button>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="dash-tabs">
          {[
            { id: "curriculum", label: `Curriculum (${course.lessonCount})` },
            { id: "details", label: "Course Details" },
            { id: "announcements", label: `Announcements (${course.announcements.length})` },
            { id: "reviews", label: `Reviews (${course.reviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`dash-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* CURRICULUM TAB */}
      {activeTab === "curriculum" && (
        <div>
          {course.modules.length === 0 ? (
            <EmptyState
              icon={FolderPlus}
              title="Your curriculum is empty"
              description="Start by adding your first module, then populate it with video lessons, articles, or resources."
              action={
                <button
                  type="button"
                  className="dash-btn dash-btn-primary"
                  onClick={() => setModuleModal({ open: true, title: "", description: "" })}
                >
                  <Plus size={15} /> Add First Module
                </button>
              }
            />
          ) : (
            course.modules.map((mod, mIdx) => {
              const expanded = Boolean(expandedModules[mod.id]);
              return (
                <div className="inst-module-card" key={mod.id}>
                  <div className="inst-module-head">
                    <button
                      type="button"
                      className="inst-module-toggle"
                      onClick={() =>
                        setExpandedModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                      }
                    >
                      {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      <span>
                        {mIdx + 1}. {mod.title}
                        <small>({mod.lessons.length} lessons)</small>
                      </span>
                    </button>

                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="dash-btn dash-btn-outline dash-btn-sm"
                        onClick={() =>
                          setLessonModal({
                            open: true,
                            moduleId: mod.id,
                            title: "",
                            type: "VIDEO",
                            videoUrl: "",
                            content: "",
                            durationMinutes: "10",
                            isFreePreview: false,
                          })
                        }
                      >
                        <Plus size={13} /> Add Lesson
                      </button>
                      <button
                        type="button"
                        className="dash-icon-btn danger"
                        onClick={() => handleDeleteModule(mod.id, mod.title)}
                        title="Delete Module"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="inst-lesson-list">
                      {mod.lessons.length === 0 ? (
                        <p style={{ color: "#8492A6", fontSize: 13, padding: "12px 6px", margin: 0 }}>
                          No lessons in this module yet. Click "Add Lesson" to create one.
                        </p>
                      ) : (
                        mod.lessons.map((lesson, lIdx) => {
                          const TypeIcon = LESSON_ICON[lesson.type] || FileText;
                          return (
                            <div className="inst-lesson-row" key={lesson.id}>
                              <div className="inst-lesson-left">
                                <div className="inst-lesson-type-icon">
                                  <TypeIcon size={15} />
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <strong>
                                    {lIdx + 1}. {lesson.title}
                                  </strong>
                                  <small>
                                    {lesson.type} · {lesson.durationMinutes || 0} min
                                    {lesson.isFreePreview ? " · Free Preview" : ""}
                                  </small>
                                </div>
                              </div>
                              <button
                                type="button"
                                className="dash-icon-btn danger"
                                onClick={() => handleDeleteLesson(lesson.id, lesson.title)}
                                title="Delete Lesson"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* DETAILS TAB */}
      {activeTab === "details" && detailsForm && (
        <div className="dash-card">
          <form onSubmit={handleSaveDetails}>
            <div className="dash-form-grid">
              <div className="dash-field full">
                <label>Course Title</label>
                <input
                  className="dash-input"
                  value={detailsForm.title}
                  onChange={(e) => setDetailsForm({ ...detailsForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="dash-field full">
                <label>Subtitle</label>
                <input
                  className="dash-input"
                  value={detailsForm.subtitle}
                  onChange={(e) => setDetailsForm({ ...detailsForm, subtitle: e.target.value })}
                />
              </div>
              <div className="dash-field full">
                <label>Description</label>
                <textarea
                  className="dash-textarea"
                  value={detailsForm.description}
                  onChange={(e) => setDetailsForm({ ...detailsForm, description: e.target.value })}
                  required
                />
              </div>
              <div className="dash-field">
                <label>Category</label>
                <input
                  className="dash-input"
                  value={detailsForm.category}
                  onChange={(e) => setDetailsForm({ ...detailsForm, category: e.target.value })}
                  required
                />
              </div>
              <div className="dash-field">
                <label>Level</label>
                <select
                  className="dash-select"
                  value={detailsForm.level}
                  onChange={(e) => setDetailsForm({ ...detailsForm, level: e.target.value })}
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                  <option value="ALL_LEVELS">All Levels</option>
                </select>
              </div>
              <div className="dash-field">
                <label>Price (USD)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="dash-input"
                  value={detailsForm.price}
                  onChange={(e) => setDetailsForm({ ...detailsForm, price: e.target.value })}
                />
              </div>
              <div className="dash-field">
                <label>Duration (Hours)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  className="dash-input"
                  value={detailsForm.durationHours}
                  onChange={(e) => setDetailsForm({ ...detailsForm, durationHours: e.target.value })}
                />
              </div>
              <div className="dash-field">
                <label>Language</label>
                <input
                  className="dash-input"
                  value={detailsForm.language}
                  onChange={(e) => setDetailsForm({ ...detailsForm, language: e.target.value })}
                />
              </div>
              <div className="dash-field full">
                <label>Cover Image URL</label>
                <input
                  className="dash-input"
                  value={detailsForm.thumbnailUrl}
                  onChange={(e) => setDetailsForm({ ...detailsForm, thumbnailUrl: e.target.value })}
                />
              </div>
              <div className="dash-field full">
                <label>Learning Objectives (one per line)</label>
                <textarea
                  className="dash-textarea"
                  placeholder={"Build full-stack web apps with React & Node.js\nDesign normalized PostgreSQL schemas\nDeploy production-ready APIs"}
                  value={detailsForm.learningObjectivesText || ""}
                  onChange={(e) =>
                    setDetailsForm({ ...detailsForm, learningObjectivesText: e.target.value })
                  }
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
              <button type="submit" className="dash-btn dash-btn-primary" disabled={savingDetails}>
                <Save size={15} /> {savingDetails ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {activeTab === "announcements" && (
        <div className="dash-grid-main-side">
          <div className="dash-card">
            <div className="dash-card-header">
              <div>
                <h3>Course Updates</h3>
                <p>Previously sent announcements</p>
              </div>
            </div>
            {course.announcements.length === 0 ? (
              <EmptyState
                icon={Megaphone}
                title="No announcements yet"
                description="Send your first update to notify all enrolled learners."
              />
            ) : (
              course.announcements.map((a) => (
                <div className="inst-announcement-item" key={a.id}>
                  <small style={{ color: "#748096" }}>{formatDate(a.createdAt)}</small>
                  <h4>{a.title}</h4>
                  <p>{a.message}</p>
                </div>
              ))
            )}
          </div>

          <div className="dash-card">
            <div className="dash-card-header">
              <div>
                <h3>Send Announcement</h3>
                <p>Notify {course.enrollmentCount} enrolled learner(s)</p>
              </div>
            </div>
            <form onSubmit={handlePostAnnouncement}>
              <div className="dash-field">
                <label>Subject</label>
                <input
                  className="dash-input"
                  placeholder="e.g., New bonus lesson published!"
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="dash-field">
                <label>Message</label>
                <textarea
                  className="dash-textarea"
                  placeholder="Write your update for learners..."
                  value={annForm.message}
                  onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="dash-btn dash-btn-accent" disabled={postingAnn}>
                <Megaphone size={15} /> {postingAnn ? "Sending..." : "Post Announcement"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REVIEWS TAB */}
      {activeTab === "reviews" && (
        <div className="dash-card">
          {course.reviews.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No learner reviews yet"
              description="Reviews will appear here once enrolled learners rate this course."
            />
          ) : (
            course.reviews.map((r) => (
              <div className="inst-review-item" key={r.id}>
                <div className="inst-review-head">
                  <div>
                    <strong style={{ color: "#1D356D" }}>{r.learnerName}</strong>
                    <div style={{ marginTop: 4 }}>
                      <StarRating value={r.rating} />
                    </div>
                  </div>
                  <small style={{ color: "#748096" }}>{formatDate(r.createdAt)}</small>
                </div>
                {r.comment && <p style={{ margin: 0, color: "#4A5670", fontSize: 13.5 }}>{r.comment}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {/* ADD MODULE MODAL */}
      <Modal
        open={moduleModal.open}
        onClose={() => setModuleModal({ open: false, title: "", description: "" })}
        title="Add Curriculum Module"
        subtitle="Group related lessons together in a section."
      >
        <form onSubmit={handleAddModule}>
          <div className="dash-field">
            <label>Module Title *</label>
            <input
              className="dash-input"
              placeholder="e.g., Module 1: Getting Started"
              value={moduleModal.title}
              onChange={(e) => setModuleModal({ ...moduleModal, title: e.target.value })}
              required
            />
          </div>
          <div className="dash-field">
            <label>Description (optional)</label>
            <textarea
              className="dash-textarea"
              placeholder="What will learners cover in this module?"
              value={moduleModal.description}
              onChange={(e) => setModuleModal({ ...moduleModal, description: e.target.value })}
            />
          </div>
          <div className="dash-modal-actions">
            <button
              type="button"
              className="dash-btn dash-btn-outline"
              onClick={() => setModuleModal({ open: false, title: "", description: "" })}
            >
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary">
              Add Module
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD LESSON MODAL */}
      <Modal
        open={lessonModal.open}
        onClose={() => setLessonModal({ ...lessonModal, open: false })}
        title="Add Lesson"
        subtitle="Add a video lecture, article, or resource item."
        width={600}
      >
        <form onSubmit={handleAddLesson}>
          <div className="dash-form-grid">
            <div className="dash-field full">
              <label>Lesson Title *</label>
              <input
                className="dash-input"
                placeholder="e.g., Understanding Hooks & State"
                value={lessonModal.title}
                onChange={(e) => setLessonModal({ ...lessonModal, title: e.target.value })}
                required
              />
            </div>

            <div className="dash-field">
              <label>Lesson Type</label>
              <select
                className="dash-select"
                value={lessonModal.type}
                onChange={(e) => setLessonModal({ ...lessonModal, type: e.target.value })}
              >
                <option value="VIDEO">Video Lesson</option>
                <option value="ARTICLE">Article / Reading</option>
                <option value="RESOURCE">Resource / Guide</option>
              </select>
            </div>

            <div className="dash-field">
              <label>Duration (Minutes)</label>
              <input
                type="number"
                min="0"
                className="dash-input"
                value={lessonModal.durationMinutes}
                onChange={(e) => setLessonModal({ ...lessonModal, durationMinutes: e.target.value })}
              />
            </div>

            {lessonModal.type === "VIDEO" && (
              <div className="dash-field full">
                <label>Video Embed / Stream URL</label>
                <input
                  type="url"
                  className="dash-input"
                  placeholder="https://www.youtube.com/embed/..."
                  value={lessonModal.videoUrl}
                  onChange={(e) => setLessonModal({ ...lessonModal, videoUrl: e.target.value })}
                />
              </div>
            )}

            <div className="dash-field full">
              <label>Resource / PDF / Presentation Link (optional)</label>
              <input
                type="url"
                className="dash-input"
                placeholder="https://drive.google.com/... or PDF URL"
                value={lessonModal.resourceUrl || ""}
                onChange={(e) => setLessonModal({ ...lessonModal, resourceUrl: e.target.value })}
              />
            </div>

            <div className="dash-field full">
              <label>Lesson Notes / Content</label>
              <textarea
                className="dash-textarea"
                placeholder="Write the lesson summary, reading material, or resource notes..."
                value={lessonModal.content}
                onChange={(e) => setLessonModal({ ...lessonModal, content: e.target.value })}
              />
            </div>

            <div className="dash-field full">
              <label className="dash-checkbox-row">
                <input
                  type="checkbox"
                  checked={lessonModal.isFreePreview}
                  onChange={(e) =>
                    setLessonModal({ ...lessonModal, isFreePreview: e.target.checked })
                  }
                />
                Allow free preview before enrollment
              </label>
            </div>
          </div>

          <div className="dash-modal-actions">
            <button
              type="button"
              className="dash-btn dash-btn-outline"
              onClick={() => setLessonModal({ ...lessonModal, open: false })}
            >
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary">
              Add Lesson
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default InstructorCourseBuilder;
