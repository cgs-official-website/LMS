import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  ExternalLink,
  FileText,
  FolderPlus,
  HelpCircle,
  Lock,
  Megaphone,
  Paperclip,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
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
  const [uploadingLessonFile, setUploadingLessonFile] = useState(false);

  // Material (Documents & Videos) form state
  const [materialForm, setMaterialForm] = useState({
    name: "",
    fileType: "PDF",
    fileUrl: "",
    moduleId: "",
  });
  const [uploadingMaterial, setUploadingMaterial] = useState(false);
  const [savingMaterial, setSavingMaterial] = useState(false);

  // Quick-create Assignment & Quiz modals inside Course Builder
  const [assignModal, setAssignModal] = useState({
    open: false,
    title: "",
    description: "",
    maxMarks: "100",
    dueDate: "",
    attachmentUrl: "",
  });
  const [uploadingAssignFile, setUploadingAssignFile] = useState(false);
  const [quizModal, setQuizModal] = useState({
    open: false,
    title: "",
    description: "",
    durationMinutes: "15",
    passingPercent: "60",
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

  useEffect(() => {
    const handleRefresh = () => loadCourse();
    window.addEventListener("instructor:live-refresh", handleRefresh);
    return () => window.removeEventListener("instructor:live-refresh", handleRefresh);
  }, [loadCourse]);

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
        resourceUrl: "",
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

  const handleUploadLessonAsset = async (e, targetField, kind) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLessonFile(true);
    try {
      const uploaded = await instructorApi.uploadCourseFile(file, kind, courseId);
      setLessonModal((prev) => ({ ...prev, [targetField]: uploaded.fileUrl || "" }));
      showToast(`Uploaded ${file.name}.`);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to upload file.");
    } finally {
      setUploadingLessonFile(false);
      e.target.value = "";
    }
  };

  const handleUploadMaterialFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVid = file.type?.startsWith("video/");
    setUploadingMaterial(true);
    try {
      const uploaded = await instructorApi.uploadCourseFile(file, isVid ? "video" : "document", courseId);
      setMaterialForm((prev) => ({
        ...prev,
        name: prev.name || file.name,
        fileType: isVid ? "VIDEO" : (file.name.split(".").pop() || "DOCUMENT").toUpperCase(),
        fileUrl: uploaded.fileUrl || "",
      }));
      showToast(`Uploaded ${file.name}.`);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to upload file.");
    } finally {
      setUploadingMaterial(false);
      e.target.value = "";
    }
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    setSavingMaterial(true);
    try {
      await instructorApi.addMaterial(courseId, {
        ...materialForm,
        moduleId: materialForm.moduleId || null,
      });
      setMaterialForm({ name: "", fileType: "PDF", fileUrl: "", moduleId: "" });
      showToast("Course material added.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add material.");
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (materialId, name) => {
    if (!window.confirm(`Delete material "${name}"?`)) return;
    try {
      await instructorApi.deleteMaterial(materialId);
      showToast("Material removed.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete material.");
    }
  };

  const handleCreateQuickAssignment = async (e) => {
    e.preventDefault();
    try {
      await instructorApi.createAssignment({
        courseId,
        title: assignModal.title,
        description: assignModal.description,
        maxMarks: Number(assignModal.maxMarks) || 100,
        dueDate: assignModal.dueDate || null,
        attachmentUrl: assignModal.attachmentUrl || null,
      });
      setAssignModal({ open: false, title: "", description: "", maxMarks: "100", dueDate: "", attachmentUrl: "" });
      showToast("Assignment created for this course.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create assignment.");
    }
  };

  const handleCreateQuickQuiz = async (e) => {
    e.preventDefault();
    try {
      await instructorApi.createQuiz({
        courseId,
        title: quizModal.title,
        description: quizModal.description,
        durationMinutes: Number(quizModal.durationMinutes) || 15,
        passingPercent: Number(quizModal.passingPercent) || 60,
      });
      setQuizModal({ open: false, title: "", description: "", durationMinutes: "15", passingPercent: "60" });
      showToast("Quiz created. Open Quiz Management to add questions.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create quiz.");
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

  const isApproved = course.status === "PUBLISHED";
  const isPending = course.status === "PENDING";
  const isRejected = course.status === "REJECTED" || course.status === "CHANGES_REQUESTED";
  const canSubmit = ["DRAFT", "REJECTED", "CHANGES_REQUESTED"].includes(course.status);

  const renderLockedContentNotice = (sectionName) => (
    <div className="dash-card" style={{ textAlign: "center", padding: "36px 24px" }}>
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          background: isRejected ? "#FEF2F2" : "#FFFBEB",
          color: isRejected ? "#DC2626" : "#D97706",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 12,
        }}
      >
        <Lock size={22} />
      </div>
      <h3 style={{ margin: "0 0 6px" }}>{sectionName} Locked Pending Approval</h3>
      <p style={{ color: "#64748B", maxWidth: 520, margin: "0 auto 16px", fontSize: 13.5 }}>
        {isRejected
          ? "This course request was not approved yet. Review the Super Admin feedback below, update Course Details, and resubmit for approval."
          : isPending
          ? "Your course request is currently awaiting Super Admin approval. Once approved, you can add and manage lessons, videos, documents, quizzes, and assignments here."
          : "Submit this course for Super Admin approval to unlock lessons, videos, documents, quizzes, and assignments."}
      </p>
      {canSubmit && (
        <button type="button" className="dash-btn dash-btn-primary" onClick={handleSubmitForReview}>
          <Send size={15} /> {isRejected ? "Resubmit for Approval" : "Submit for Approval"}
        </button>
      )}
    </div>
  );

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
            <StatusBadge status={isApproved ? "APPROVED" : course.status} />
            <span className="dash-pill">{course.category}</span>
            <span className="dash-pill">{formatLevel(course.level)}</span>
            <span className="dash-pill accent">{formatCurrency(course.price)}</span>
            <small style={{ color: "#748096" }}>
              {course.moduleCount} modules · {course.lessonCount} lessons · {(course.materials || []).length} documents ·{" "}
              {(course.quizzes || []).length} quizzes · {(course.assignments || []).length} assignments
            </small>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {canSubmit && (
            <button
              type="button"
              className="dash-btn dash-btn-accent"
              onClick={handleSubmitForReview}
            >
              <Send size={15} /> {isRejected ? "Resubmit for Approval" : "Submit for Approval"}
            </button>
          )}
          {isApproved && (
            <button
              type="button"
              className="dash-btn dash-btn-primary"
              onClick={() => setModuleModal({ open: true, title: "", description: "" })}
            >
              <FolderPlus size={15} /> Add Module
            </button>
          )}
        </div>
      </div>

      {isPending && (
        <div
          className="dash-alert"
          style={{
            background: "#FFFBEB",
            border: "1px solid #FDE68A",
            color: "#92400E",
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 18,
          }}
        >
          <Clock size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Pending Super Admin Approval:</strong> Your course request has been submitted to Super Admin. Content
            management (lessons, videos, documents, quizzes, and assignments) will automatically unlock as soon as it
            is approved.
          </div>
        </div>
      )}

      {isRejected && (
        <div
          className="dash-alert error"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 14,
            flexWrap: "wrap",
            marginBottom: 18,
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>
                {course.status === "REJECTED"
                  ? "Course Rejected by Super Admin"
                  : "Modifications Requested by Super Admin"}
              </strong>
              <div style={{ marginTop: 4 }}>
                Reason: {course.reviewNote || "No reason specified by Super Admin."}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="dash-btn dash-btn-outline dash-btn-sm"
              onClick={() => setActiveTab("details")}
            >
              Edit Course Details
            </button>
            <button type="button" className="dash-btn dash-btn-primary dash-btn-sm" onClick={handleSubmitForReview}>
              <Send size={13} /> Resubmit
            </button>
          </div>
        </div>
      )}

      {isApproved && (
        <div
          className="dash-alert success"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 18,
          }}
        >
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Approved by Super Admin:</strong> This course is published and you can now manage its lessons,
            videos, documents, quizzes, and assignments.
          </div>
        </div>
      )}

      <div className="dash-toolbar">
        <div className="dash-tabs">
          {[
            { id: "curriculum", label: `Lessons & Videos (${course.lessonCount})` },
            { id: "materials", label: `Documents & Media (${(course.materials || []).length})` },
            { id: "quizzes", label: `Quizzes (${(course.quizzes || []).length})` },
            { id: "assignments", label: `Assignments (${(course.assignments || []).length})` },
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
        !isApproved ? (
          renderLockedContentNotice("Lessons & Videos")
        ) : (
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
        )
      )}

      {/* DOCUMENTS & MEDIA TAB */}
      {activeTab === "materials" && (
        !isApproved ? (
          renderLockedContentNotice("Documents & Media")
        ) : (
          <div className="dash-grid-main-side">
            <div className="dash-card">
              <div className="dash-card-header">
                <div>
                  <h3>Course Documents &amp; Videos</h3>
                  <p>Uploaded PDFs, slides, study guides, and video resources</p>
                </div>
              </div>
              {!(course.materials || []).length ? (
                <EmptyState
                  icon={FileText}
                  title="No documents or media yet"
                  description="Upload PDFs, presentations, or video files for learners enrolled in this approved course."
                />
              ) : (
                course.materials.map((mat) => (
                  <div className="inst-lesson-row" key={mat.id}>
                    <div className="inst-lesson-left">
                      <div className="inst-lesson-type-icon">
                        {mat.fileType === "VIDEO" ? <Video size={15} /> : <FileText size={15} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <strong>{mat.name}</strong>
                        <small>{mat.fileType}</small>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {mat.fileUrl && (
                        <a
                          href={mat.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="dash-btn dash-btn-outline dash-btn-sm"
                        >
                          <ExternalLink size={13} /> Open
                        </a>
                      )}
                      <button
                        type="button"
                        className="dash-icon-btn danger"
                        onClick={() => handleDeleteMaterial(mat.id, mat.name)}
                        title="Delete Material"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="dash-card">
              <div className="dash-card-header">
                <div>
                  <h3>Add Document or Video</h3>
                  <p>Upload a file or paste an external resource link</p>
                </div>
              </div>
              <form onSubmit={handleAddMaterial}>
                <div className="dash-field">
                  <label>Upload File (PDF, DOC, PPT, Video)</label>
                  <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer" }}>
                    <Upload size={14} /> {uploadingMaterial ? "Uploading..." : "Choose File to Upload"}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.csv,.xls,.xlsx,.mp4,.webm,.mov,.m4v"
                      style={{ display: "none" }}
                      onChange={handleUploadMaterialFile}
                      disabled={uploadingMaterial}
                    />
                  </label>
                </div>
                <div className="dash-field">
                  <label>Material Title *</label>
                  <input
                    className="dash-input"
                    placeholder="e.g., Week 1 Lecture Slides (PDF)"
                    value={materialForm.name}
                    onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="dash-field">
                  <label>Type</label>
                  <select
                    className="dash-select"
                    value={materialForm.fileType}
                    onChange={(e) => setMaterialForm({ ...materialForm, fileType: e.target.value })}
                  >
                    <option value="PDF">PDF Document</option>
                    <option value="DOCUMENT">Document / Slides</option>
                    <option value="VIDEO">Video</option>
                  </select>
                </div>
                {course.modules.length > 0 && (
                  <div className="dash-field">
                    <label>Module (optional)</label>
                    <select
                      className="dash-select"
                      value={materialForm.moduleId}
                      onChange={(e) => setMaterialForm({ ...materialForm, moduleId: e.target.value })}
                    >
                      <option value="">General Course Material</option>
                      {course.modules.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="dash-field">
                  <label>File / Resource URL *</label>
                  <input
                    className="dash-input"
                    placeholder="Uploaded automatically or paste URL"
                    value={materialForm.fileUrl}
                    onChange={(e) => setMaterialForm({ ...materialForm, fileUrl: e.target.value })}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="dash-btn dash-btn-primary"
                  disabled={savingMaterial || uploadingMaterial}
                >
                  <Plus size={15} /> {savingMaterial ? "Saving..." : "Add Material"}
                </button>
              </form>
            </div>
          </div>
        )
      )}

      {/* QUIZZES TAB */}
      {activeTab === "quizzes" && (
        !isApproved ? (
          renderLockedContentNotice("Quizzes")
        ) : (
          <div className="dash-card">
            <div className="dash-card-header">
              <div>
                <h3>Course Quizzes</h3>
                <p>Assess learner knowledge with timed quizzes and MCQ questions</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Link to="/instructor/quizzes" className="dash-btn dash-btn-outline dash-btn-sm">
                  Open Quiz Studio
                </Link>
                <button
                  type="button"
                  className="dash-btn dash-btn-primary dash-btn-sm"
                  onClick={() => setQuizModal({ ...quizModal, open: true })}
                >
                  <Plus size={14} /> New Quiz
                </button>
              </div>
            </div>
            {!(course.quizzes || []).length ? (
              <EmptyState
                icon={HelpCircle}
                title="No quizzes for this course yet"
                description="Create a quiz here and add questions in Quiz Management."
              />
            ) : (
              course.quizzes.map((q) => (
                <div className="inst-lesson-row" key={q.id}>
                  <div>
                    <strong style={{ color: "#1D356D" }}>{q.title}</strong>
                    <small style={{ display: "block", color: "#748096" }}>
                      {q.questionCount} questions · {q.totalMarks} marks · {q.durationMinutes} min · Pass{" "}
                      {q.passingPercent}% · {q.attemptCount} attempts
                    </small>
                  </div>
                  <Link to="/instructor/quizzes" className="dash-btn dash-btn-outline dash-btn-sm">
                    Manage Questions
                  </Link>
                </div>
              ))
            )}
          </div>
        )
      )}

      {/* ASSIGNMENTS TAB */}
      {activeTab === "assignments" && (
        !isApproved ? (
          renderLockedContentNotice("Assignments")
        ) : (
          <div className="dash-card">
            <div className="dash-card-header">
              <div>
                <h3>Course Assignments</h3>
                <p>Practical tasks, project briefs, and graded submissions</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Link to="/instructor/assignments" className="dash-btn dash-btn-outline dash-btn-sm">
                  Grade Submissions
                </Link>
                <button
                  type="button"
                  className="dash-btn dash-btn-primary dash-btn-sm"
                  onClick={() => setAssignModal({ ...assignModal, open: true })}
                >
                  <Plus size={14} /> New Assignment
                </button>
              </div>
            </div>
            {!(course.assignments || []).length ? (
              <EmptyState
                icon={ClipboardList}
                title="No assignments yet"
                description="Create assignments so enrolled learners can submit projects and work."
              />
            ) : (
              course.assignments.map((a) => (
                <div className="inst-lesson-row" key={a.id}>
                  <div>
                    <strong style={{ color: "#1D356D" }}>{a.title}</strong>
                    <small style={{ display: "block", color: "#748096" }}>
                      Max {a.maxMarks} marks · {a.submissionCount} submissions
                      {a.dueDate ? ` · Due ${formatDate(a.dueDate)}` : ""}
                    </small>
                  </div>
                  <Link to="/instructor/assignments" className="dash-btn dash-btn-outline dash-btn-sm">
                    View &amp; Grade
                  </Link>
                </div>
              ))
            )}
          </div>
        )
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
                <label>Video File Upload or Embed/Stream URL</label>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <input
                    className="dash-input"
                    style={{ flex: 1, minWidth: 200 }}
                    placeholder="https://www.youtube.com/embed/... or upload MP4/WEBM"
                    value={lessonModal.videoUrl}
                    onChange={(e) => setLessonModal({ ...lessonModal, videoUrl: e.target.value })}
                  />
                  <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                    <Upload size={13} /> {uploadingLessonFile ? "Uploading..." : "Upload Video"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/ogg"
                      style={{ display: "none" }}
                      onChange={(e) => handleUploadLessonAsset(e, "videoUrl", "video")}
                      disabled={uploadingLessonFile}
                    />
                  </label>
                </div>
              </div>
            )}

            <div className="dash-field full">
              <label>Resource / PDF / Document File or Link (optional)</label>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <input
                  className="dash-input"
                  style={{ flex: 1, minWidth: 200 }}
                  placeholder="https://... or upload PDF/DOC/PPT"
                  value={lessonModal.resourceUrl || ""}
                  onChange={(e) => setLessonModal({ ...lessonModal, resourceUrl: e.target.value })}
                />
                <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                  <Upload size={13} /> {uploadingLessonFile ? "Uploading..." : "Upload Doc"}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.csv,.xls,.xlsx"
                    style={{ display: "none" }}
                    onChange={(e) => handleUploadLessonAsset(e, "resourceUrl", "document")}
                    disabled={uploadingLessonFile}
                  />
                </label>
              </div>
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
            <button type="submit" className="dash-btn dash-btn-primary" disabled={uploadingLessonFile}>
              Add Lesson
            </button>
          </div>
        </form>
      </Modal>

      {/* QUICK CREATE ASSIGNMENT MODAL */}
      <Modal
        open={assignModal.open}
        onClose={() => setAssignModal({ ...assignModal, open: false })}
        title="Create Course Assignment"
      >
        <form onSubmit={handleCreateQuickAssignment}>
          <div className="dash-field">
            <label>Assignment Title *</label>
            <input
              className="dash-input"
              value={assignModal.title}
              onChange={(e) => setAssignModal({ ...assignModal, title: e.target.value })}
              required
            />
          </div>
          <div className="dash-field">
            <label>Instructions *</label>
            <textarea
              className="dash-textarea"
              value={assignModal.description}
              onChange={(e) => setAssignModal({ ...assignModal, description: e.target.value })}
              required
            />
          </div>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label>Max Marks</label>
              <input
                type="number"
                min="1"
                className="dash-input"
                value={assignModal.maxMarks}
                onChange={(e) => setAssignModal({ ...assignModal, maxMarks: e.target.value })}
              />
            </div>
            <div className="dash-field">
              <label>Due Date (optional)</label>
              <input
                type="date"
                className="dash-input"
                value={assignModal.dueDate}
                onChange={(e) => setAssignModal({ ...assignModal, dueDate: e.target.value })}
              />
            </div>
          </div>
          <div className="dash-field">
            <label>Brief Attachment (optional)</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input
                className="dash-input"
                style={{ flex: 1, minWidth: 180 }}
                placeholder="Attachment URL or upload PDF/Doc"
                value={assignModal.attachmentUrl}
                onChange={(e) => setAssignModal({ ...assignModal, attachmentUrl: e.target.value })}
              />
              <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                <Upload size={13} /> {uploadingAssignFile ? "Uploading..." : "Upload Brief"}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingAssignFile(true);
                    try {
                      const uploaded = await instructorApi.uploadCourseFile(file, "document", courseId);
                      setAssignModal((prev) => ({ ...prev, attachmentUrl: uploaded.fileUrl || "" }));
                    } catch (err) {
                      alert(err.response?.data?.message || "Failed to upload brief.");
                    } finally {
                      setUploadingAssignFile(false);
                      e.target.value = "";
                    }
                  }}
                />
              </label>
            </div>
          </div>
          <div className="dash-modal-actions">
            <button
              type="button"
              className="dash-btn dash-btn-outline"
              onClick={() => setAssignModal({ ...assignModal, open: false })}
            >
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={uploadingAssignFile}>
              Create Assignment
            </button>
          </div>
        </form>
      </Modal>

      {/* QUICK CREATE QUIZ MODAL */}
      <Modal
        open={quizModal.open}
        onClose={() => setQuizModal({ ...quizModal, open: false })}
        title="Create Course Quiz"
      >
        <form onSubmit={handleCreateQuickQuiz}>
          <div className="dash-field">
            <label>Quiz Title *</label>
            <input
              className="dash-input"
              value={quizModal.title}
              onChange={(e) => setQuizModal({ ...quizModal, title: e.target.value })}
              required
            />
          </div>
          <div className="dash-field">
            <label>Description</label>
            <textarea
              className="dash-textarea"
              value={quizModal.description}
              onChange={(e) => setQuizModal({ ...quizModal, description: e.target.value })}
            />
          </div>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label>Duration (Minutes)</label>
              <input
                type="number"
                min="1"
                className="dash-input"
                value={quizModal.durationMinutes}
                onChange={(e) => setQuizModal({ ...quizModal, durationMinutes: e.target.value })}
              />
            </div>
            <div className="dash-field">
              <label>Passing Score (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                className="dash-input"
                value={quizModal.passingPercent}
                onChange={(e) => setQuizModal({ ...quizModal, passingPercent: e.target.value })}
              />
            </div>
          </div>
          <div className="dash-modal-actions">
            <button
              type="button"
              className="dash-btn dash-btn-outline"
              onClick={() => setQuizModal({ ...quizModal, open: false })}
            >
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary">
              Create Quiz
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default InstructorCourseBuilder;
