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
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  FolderPlus,
  HelpCircle,
  Megaphone,
  Paperclip,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
  Video,
} from "lucide-react";

import CourseResourcePreview from "../../components/common/CourseResourcePreview";
import { resolveAssetUrl } from "../../services/api";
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
  const [moduleModal, setModuleModal] = useState({ open: false, id: null, title: "", description: "" });

  // Lesson modal
  const [lessonModal, setLessonModal] = useState({
    open: false,
    id: null,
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
    id: null,
    name: "",
    fileType: "PDF",
    fileUrl: "",
    moduleId: "",
  });
  const [uploadingMaterial, setUploadingMaterial] = useState(false);
  const [savingMaterial, setSavingMaterial] = useState(false);

  // Quick-create/edit Assignment & Quiz modals inside Course Builder
  const [assignModal, setAssignModal] = useState({
    open: false,
    id: null,
    moduleId: "",
    title: "",
    description: "",
    maxMarks: "100",
    dueDate: "",
    attachmentUrl: "",
    questions: [],
  });
  const [uploadingAssignFile, setUploadingAssignFile] = useState(false);
  const [quizModal, setQuizModal] = useState({
    open: false,
    id: null,
    moduleId: "",
    title: "",
    description: "",
    durationMinutes: "15",
    passingPercent: "60",
    questions: [],
  });
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);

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

  const handleSaveModule = async (e) => {
    e.preventDefault();
    try {
      if (moduleModal.id) {
        await instructorApi.updateModule(moduleModal.id, {
          title: moduleModal.title,
          description: moduleModal.description,
        });
        showToast("Module updated.");
      } else {
        await instructorApi.createModule(courseId, {
          title: moduleModal.title,
          description: moduleModal.description,
        });
        showToast("Module added to curriculum.");
      }
      setModuleModal({ open: false, id: null, title: "", description: "" });
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save module.");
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

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: lessonModal.title,
        type: lessonModal.type,
        videoUrl: lessonModal.videoUrl,
        resourceUrl: lessonModal.resourceUrl,
        content: lessonModal.content,
        durationMinutes: Number(lessonModal.durationMinutes) || 0,
        isFreePreview: lessonModal.isFreePreview,
      };
      if (lessonModal.id) {
        await instructorApi.updateLesson(lessonModal.id, payload);
        showToast("Lesson updated.");
      } else {
        await instructorApi.createLesson(lessonModal.moduleId, payload);
        showToast("Lesson added successfully.");
      }
      setLessonModal({
        open: false,
        id: null,
        moduleId: null,
        title: "",
        type: "VIDEO",
        videoUrl: "",
        resourceUrl: "",
        content: "",
        durationMinutes: "10",
        isFreePreview: false,
      });
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save lesson.");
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
    setUploadProgress({ label: `Uploading ${file.name}...`, percent: 0 });
    try {
      const uploaded = await instructorApi.uploadCourseFile(file, kind, courseId, (pct) => {
        setUploadProgress({ label: `Uploading ${file.name}...`, percent: pct });
      });
      setLessonModal((prev) => ({ ...prev, [targetField]: uploaded.fileUrl || "" }));
      showToast(`Uploaded ${file.name}.`);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to upload file.");
    } finally {
      setUploadingLessonFile(false);
      setUploadProgress(null);
      e.target.value = "";
    }
  };

  const handleUploadMaterialFile = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingMaterial(true);
    try {
      if (files.length === 1) {
        const file = files[0];
        const isVid = file.type?.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogg)$/i.test(file.name);
        setUploadProgress({ label: `Uploading ${file.name}...`, percent: 0 });
        const uploaded = await instructorApi.uploadCourseFile(file, isVid ? "video" : "document", courseId, (pct) => {
          setUploadProgress({ label: `Uploading ${file.name}...`, percent: pct });
        });
        setMaterialForm((prev) => ({
          ...prev,
          name: prev.name || file.name,
          fileType: isVid ? "VIDEO" : (file.name.split(".").pop() || "DOCUMENT").toUpperCase(),
          fileUrl: uploaded.fileUrl || "",
        }));
        showToast(`Uploaded ${file.name}. Click Add Material to save.`);
      } else {
        for (const file of files) {
          const isVid = file.type?.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogg)$/i.test(file.name);
          setUploadProgress({ label: `Uploading ${file.name}...`, percent: 0 });
          const uploaded = await instructorApi.uploadCourseFile(file, isVid ? "video" : "document", courseId, (pct) => {
            setUploadProgress({ label: `Uploading ${file.name}...`, percent: pct });
          });
          await instructorApi.addMaterial(courseId, {
            name: file.name,
            fileType: isVid ? "VIDEO" : (file.name.split(".").pop() || "DOCUMENT").toUpperCase(),
            fileUrl: uploaded.fileUrl || "",
            moduleId: materialForm.moduleId || null,
          });
        }
        showToast(`Uploaded and saved ${files.length} files.`);
        loadCourse();
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to upload file.");
    } finally {
      setUploadingMaterial(false);
      setUploadProgress(null);
      e.target.value = "";
    }
  };

  const handleSaveMaterial = async (e) => {
    e.preventDefault();
    setSavingMaterial(true);
    try {
      const payload = {
        name: materialForm.name,
        fileType: materialForm.fileType,
        fileUrl: materialForm.fileUrl,
        moduleId: materialForm.moduleId || null,
      };
      if (materialForm.id) {
        await instructorApi.updateMaterial(materialForm.id, payload);
        showToast("Material updated.");
      } else {
        await instructorApi.addMaterial(courseId, payload);
        showToast("Course material added.");
      }
      setMaterialForm({ id: null, name: "", fileType: "PDF", fileUrl: "", moduleId: "" });
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save material.");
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

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        courseId,
        moduleId: assignModal.moduleId || null,
        title: assignModal.title,
        description: assignModal.description,
        maxMarks: Number(assignModal.maxMarks) || 100,
        dueDate: assignModal.dueDate || null,
        attachmentUrl: assignModal.attachmentUrl || null,
        questions: (assignModal.questions || [])
          .filter((q) => String(q.question || "").trim())
          .map((q) => ({
            question: String(q.question || "").trim(),
            instructions: String(q.instructions || "").trim(),
            marks: Number(q.marks) || 10,
          })),
      };
      if (assignModal.id) {
        await instructorApi.updateAssignment(assignModal.id, payload);
        showToast("Assessment updated.");
      } else {
        await instructorApi.createAssignment(payload);
        showToast("Assessment created for this course.");
      }
      setAssignModal({
        open: false,
        id: null,
        moduleId: "",
        title: "",
        description: "",
        maxMarks: "100",
        dueDate: "",
        attachmentUrl: "",
        questions: [],
      });
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save assessment.");
    }
  };

  const handleDeleteAssignment = async (assignmentId, title) => {
    if (!window.confirm(`Delete assessment "${title}"?`)) return;
    try {
      await instructorApi.deleteAssignment(assignmentId);
      showToast("Assessment removed.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete assessment.");
    }
  };

  const handleSaveQuiz = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        courseId,
        moduleId: quizModal.moduleId || null,
        title: quizModal.title,
        description: quizModal.description,
        durationMinutes: Number(quizModal.durationMinutes) || 15,
        passingPercent: Number(quizModal.passingPercent) || 60,
        questions: (quizModal.questions || [])
          .filter((q) => String(q.question || "").trim())
          .map((q) => ({
            question: String(q.question || "").trim(),
            type: q.type || "MCQ",
            options: q.type === "MCQ" ? (q.options || []).map((o) => String(o).trim()).filter(Boolean) : [],
            correctAnswer: String(q.correctAnswer || "").trim(),
            marks: Number(q.marks) || 1,
          })),
      };
      if (quizModal.id) {
        await instructorApi.updateQuiz(quizModal.id, payload);
        showToast("Quiz updated.");
      } else {
        await instructorApi.createQuiz(payload);
        showToast("Quiz created with questions.");
      }
      setQuizModal({
        open: false,
        id: null,
        moduleId: "",
        title: "",
        description: "",
        durationMinutes: "15",
        passingPercent: "60",
        questions: [],
      });
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save quiz.");
    }
  };

  const handleDeleteQuiz = async (quizId, title) => {
    if (!window.confirm(`Delete quiz "${title}"?`)) return;
    try {
      await instructorApi.deleteQuiz(quizId);
      showToast("Quiz removed.");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete quiz.");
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
  const modTitle = (mId) => course.modules.find((m) => m.id === mId)?.title || "Course General";

  return (
    <div>
      {toast && <div className="dash-alert success">{toast}</div>}
      {uploadProgress && (
        <div className="inst-upload-progress">
          <div className="inst-upload-progress-top">
            <span>{uploadProgress.label}</span>
            <span>{uploadProgress.percent}%</span>
          </div>
          <div className="inst-upload-progress-track">
            <div className="inst-upload-progress-fill" style={{ width: `${uploadProgress.percent}%` }} />
          </div>
        </div>
      )}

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
          <button
            type="button"
            className="dash-btn dash-btn-primary"
            onClick={() => setModuleModal({ open: true, id: null, title: "", description: "" })}
          >
            <FolderPlus size={15} /> Add Module
          </button>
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
            <strong>Pending Super Admin Approval:</strong> Your course and all uploaded modules, videos, PDFs,
            documents, assessments, and quizzes are currently under Super Admin review.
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
        <div>
          {course.modules.length === 0 ? (
            <EmptyState
              icon={FolderPlus}
              title="Your curriculum is empty"
              description="Start by adding your first module, then populate it with video lessons, PDFs, DOC/DOCX resources, assessments, and quizzes."
              action={
                <button
                  type="button"
                  className="dash-btn dash-btn-primary"
                  onClick={() => setModuleModal({ open: true, id: null, title: "", description: "" })}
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
                            id: null,
                            moduleId: mod.id,
                            title: "",
                            type: "VIDEO",
                            videoUrl: "",
                            resourceUrl: "",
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
                        className="dash-icon-btn"
                        onClick={() =>
                          setModuleModal({
                            open: true,
                            id: mod.id,
                            title: mod.title || "",
                            description: mod.description || "",
                          })
                        }
                        title="Edit Module"
                      >
                        <Edit3 size={14} />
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
                  {mod.description && (
                    <p style={{ margin: "0 16px 10px", fontSize: 13, color: "#64748B" }}>{mod.description}</p>
                  )}

                  {expanded && (
                    <div className="inst-lesson-list">
                      {mod.lessons.length === 0 ? (
                        <p style={{ color: "#8492A6", fontSize: 13, padding: "12px 6px", margin: 0 }}>
                          No lessons in this module yet. Click "Add Lesson" to create one.
                        </p>
                      ) : (
                        mod.lessons.map((lesson, lIdx) => {
                          const TypeIcon = LESSON_ICON[lesson.type] || FileText;
                          const canPreview = Boolean(lesson.videoUrl || lesson.resourceUrl || lesson.content);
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
                              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                {canPreview && (
                                  <button
                                    type="button"
                                    className="dash-btn dash-btn-outline dash-btn-sm"
                                    onClick={() =>
                                      setPreviewItem({
                                        name: lesson.title,
                                        subtitle: `${mod.title} · ${lesson.type}`,
                                        kind: lesson.videoUrl ? "video" : "document",
                                        fileUrl: lesson.videoUrl || lesson.resourceUrl || "",
                                        description: lesson.content || "",
                                      })
                                    }
                                  >
                                    <Eye size={13} /> Preview
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="dash-icon-btn"
                                  onClick={() =>
                                    setLessonModal({
                                      open: true,
                                      id: lesson.id,
                                      moduleId: mod.id,
                                      title: lesson.title || "",
                                      type: lesson.type || "VIDEO",
                                      videoUrl: lesson.videoUrl || "",
                                      resourceUrl: lesson.resourceUrl || "",
                                      content: lesson.content || "",
                                      durationMinutes: String(lesson.durationMinutes ?? 10),
                                      isFreePreview: Boolean(lesson.isFreePreview),
                                    })
                                  }
                                  title="Edit Lesson"
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="dash-icon-btn danger"
                                  onClick={() => handleDeleteLesson(lesson.id, lesson.title)}
                                  title="Delete Lesson"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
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

      {/* DOCUMENTS & MEDIA TAB */}
      {activeTab === "materials" && (
        <div className="dash-grid-main-side">
          <div className="dash-card">
            <div className="dash-card-header">
              <div>
                <h3>Course Videos, PDFs &amp; Documents</h3>
                <p>Uploaded PDFs, DOC/DOCX guides, slides, and video files</p>
              </div>
            </div>
            {!(course.materials || []).length ? (
              <EmptyState
                icon={FileText}
                title="No documents or media yet"
                description="Upload PDFs, DOC/DOCX documents, presentations, or videos using the form."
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
                      <small>{modTitle(mat.moduleId)} · {mat.fileType}</small>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                    {mat.fileUrl && (
                      <button
                        type="button"
                        className="dash-btn dash-btn-outline dash-btn-sm"
                        onClick={() =>
                          setPreviewItem({
                            name: mat.name,
                            subtitle: `${modTitle(mat.moduleId)} · ${mat.fileType}`,
                            fileType: mat.fileType,
                            fileUrl: mat.fileUrl,
                            kind: String(mat.fileType).toUpperCase() === "VIDEO" ? "video" : "document",
                          })
                        }
                      >
                        <Eye size={13} /> Preview
                      </button>
                    )}
                    {mat.fileUrl && (
                      <a
                        href={resolveAssetUrl(mat.fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="dash-btn dash-btn-outline dash-btn-sm"
                      >
                        <ExternalLink size={13} /> Open
                      </a>
                    )}
                    <button
                      type="button"
                      className="dash-icon-btn"
                      onClick={() =>
                        setMaterialForm({
                          id: mat.id,
                          name: mat.name || "",
                          fileType: mat.fileType || "PDF",
                          fileUrl: mat.fileUrl || "",
                          moduleId: mat.moduleId || "",
                        })
                      }
                      title="Edit Material"
                    >
                      <Edit3 size={14} />
                    </button>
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
                <h3>{materialForm.id ? "Edit Document / Video" : "Add Videos, PDFs or DOC/DOCX"}</h3>
                <p>Select one or multiple files to upload with progress tracking</p>
              </div>
            </div>
            <form onSubmit={handleSaveMaterial}>
              <div className="dash-field">
                <label>Module (optional)</label>
                <select
                  className="dash-select"
                  value={materialForm.moduleId}
                  onChange={(e) => setMaterialForm({ ...materialForm, moduleId: e.target.value })}
                >
                  <option value="">General Course Material</option>
                  {course.modules.map((m) => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
              </div>
              <div className="dash-field">
                <label>Upload File(s) (PDF, DOC, DOCX, PPT, Video)</label>
                <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer" }}>
                  <Upload size={14} /> {uploadingMaterial ? "Uploading..." : "Choose File(s) to Upload"}
                  <input
                    type="file"
                    multiple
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
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  {materialForm.id && (
                    <button
                      type="button"
                      className="dash-btn dash-btn-outline"
                      onClick={() => setMaterialForm({ id: null, name: "", fileType: "PDF", fileUrl: "", moduleId: "" })}
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    className="dash-btn dash-btn-primary"
                    disabled={savingMaterial || uploadingMaterial}
                  >
                    <Plus size={15} /> {savingMaterial ? "Saving..." : materialForm.id ? "Update Material" : "Add Material"}
                  </button>
                </div>
              </form>
            </div>
          </div>
      )}

      {/* QUIZZES TAB */}
      {activeTab === "quizzes" && (
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Course Quizzes</h3>
              <p>Create quizzes with MCQ, True/False, and Descriptive questions with marks</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Link to="/instructor/quizzes" className="dash-btn dash-btn-outline dash-btn-sm">
                Open Quiz Studio
              </Link>
              <button
                type="button"
                className="dash-btn dash-btn-primary dash-btn-sm"
                onClick={() =>
                  setQuizModal({
                    open: true,
                    id: null,
                    moduleId: "",
                    title: "",
                    description: "",
                    durationMinutes: "15",
                    passingPercent: "60",
                    questions: [
                      { question: "", type: "MCQ", options: ["", "", "", ""], correctAnswer: "", marks: 1 },
                    ],
                  })
                }
              >
                <Plus size={14} /> New Quiz
              </button>
            </div>
          </div>
          {!(course.quizzes || []).length ? (
            <EmptyState
              icon={HelpCircle}
              title="No quizzes for this course yet"
              description="Create a quiz with questions, options, correct answers, and marks before submitting."
            />
          ) : (
            course.quizzes.map((q) => (
              <div className="inst-lesson-row" key={q.id}>
                <div>
                  <strong style={{ color: "#1D356D" }}>{q.title}</strong>
                  <small style={{ display: "block", color: "#748096" }}>
                    {modTitle(q.moduleId)} · {q.questionCount} questions · {q.totalMarks} marks · {q.durationMinutes} min · Pass{" "}
                    {q.passingPercent}% · {q.attemptCount} attempts
                  </small>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    className="dash-btn dash-btn-outline dash-btn-sm"
                    onClick={() =>
                      setPreviewItem({
                        name: q.title,
                        subtitle: `${modTitle(q.moduleId)} · ${q.questionCount} questions · ${q.totalMarks} marks`,
                        kind: "quiz",
                        description: q.description || "",
                        questions: q.questions || [],
                      })
                    }
                  >
                    <Eye size={13} /> Preview
                  </button>
                  <button
                    type="button"
                    className="dash-icon-btn"
                    onClick={() =>
                      setQuizModal({
                        open: true,
                        id: q.id,
                        moduleId: q.moduleId || "",
                        title: q.title || "",
                        description: q.description || "",
                        durationMinutes: String(q.durationMinutes ?? 15),
                        passingPercent: String(q.passingPercent ?? 60),
                        questions: (q.questions || []).map((qq) => ({
                          question: qq.question || "",
                          type: qq.type || "MCQ",
                          options: Array.isArray(qq.options) && qq.options.length ? [...qq.options] : ["", "", "", ""],
                          correctAnswer: qq.correctAnswer || "",
                          marks: qq.marks ?? 1,
                        })),
                      })
                    }
                    title="Edit Quiz"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    className="dash-icon-btn danger"
                    onClick={() => handleDeleteQuiz(q.id, q.title)}
                    title="Delete Quiz"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ASSIGNMENTS TAB */}
      {activeTab === "assignments" && (
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Course Assessments &amp; Assignments</h3>
              <p>Add instructions, question prompts, marks, and optional PDF/DOC briefs</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Link to="/instructor/assignments" className="dash-btn dash-btn-outline dash-btn-sm">
                Grade Submissions
              </Link>
              <button
                type="button"
                className="dash-btn dash-btn-primary dash-btn-sm"
                onClick={() =>
                  setAssignModal({
                    open: true,
                    id: null,
                    moduleId: "",
                    title: "",
                    description: "",
                    maxMarks: "100",
                    dueDate: "",
                    attachmentUrl: "",
                    questions: [{ question: "", instructions: "", marks: 10 }],
                  })
                }
              >
                <Plus size={14} /> New Assessment
              </button>
            </div>
          </div>
          {!(course.assignments || []).length ? (
            <EmptyState
              icon={ClipboardList}
              title="No assessments or assignments yet"
              description="Create assessments with instructions, structured questions, and downloadable briefs."
            />
          ) : (
            course.assignments.map((a) => (
              <div className="inst-lesson-row" key={a.id}>
                <div>
                  <strong style={{ color: "#1D356D" }}>{a.title}</strong>
                  <small style={{ display: "block", color: "#748096" }}>
                    {modTitle(a.moduleId)} · Max {a.maxMarks} marks · {(a.questions || []).length} questions · {a.submissionCount} submissions
                    {a.dueDate ? ` · Due ${formatDate(a.dueDate)}` : ""}
                  </small>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    className="dash-btn dash-btn-outline dash-btn-sm"
                    onClick={() =>
                      setPreviewItem({
                        name: a.title,
                        subtitle: `${modTitle(a.moduleId)} · Max ${a.maxMarks} marks`,
                        kind: "assessment",
                        description: a.description || "",
                        questions: a.questions || [],
                        fileUrl: a.attachmentUrl || "",
                      })
                    }
                  >
                    <Eye size={13} /> Preview
                  </button>
                  <button
                    type="button"
                    className="dash-icon-btn"
                    onClick={() =>
                      setAssignModal({
                        open: true,
                        id: a.id,
                        moduleId: a.moduleId || "",
                        title: a.title || "",
                        description: a.description || "",
                        maxMarks: String(a.maxMarks ?? 100),
                        dueDate: a.dueDate ? String(a.dueDate).slice(0, 10) : "",
                        attachmentUrl: a.attachmentUrl || "",
                        questions: Array.isArray(a.questions) ? a.questions : [],
                      })
                    }
                    title="Edit Assessment"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    className="dash-icon-btn danger"
                    onClick={() => handleDeleteAssignment(a.id, a.title)}
                    title="Delete Assessment"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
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
                <label>Course Cover Image URL or Upload</label>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <input
                    className="dash-input"
                    style={{ flex: 1, minWidth: 200 }}
                    value={detailsForm.thumbnailUrl}
                    onChange={(e) => setDetailsForm({ ...detailsForm, thumbnailUrl: e.target.value })}
                  />
                  <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                    <Upload size={13} /> {uploadingCover ? "Uploading..." : "Upload Cover"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      style={{ display: "none" }}
                      disabled={uploadingCover}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setUploadingCover(true);
                        setUploadProgress({ label: `Uploading ${file.name}...`, percent: 0 });
                        try {
                          const uploaded = await instructorApi.uploadCourseFile(file, "image", courseId, (pct) => {
                            setUploadProgress({ label: `Uploading ${file.name}...`, percent: pct });
                          });
                          setDetailsForm((prev) => ({ ...prev, thumbnailUrl: uploaded.fileUrl || "" }));
                          showToast("Cover image uploaded.");
                        } catch (err) {
                          alert(err.response?.data?.message || "Failed to upload cover.");
                        } finally {
                          setUploadingCover(false);
                          setUploadProgress(null);
                        }
                      }}
                    />
                  </label>
                </div>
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

      {/* ADD/EDIT MODULE MODAL */}
      <Modal
        open={moduleModal.open}
        onClose={() => setModuleModal({ open: false, id: null, title: "", description: "" })}
        title={moduleModal.id ? "Edit Curriculum Module" : "Add Curriculum Module"}
        subtitle="Group related lessons, files, assessments, and quizzes together."
      >
        <form onSubmit={handleSaveModule}>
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
              onClick={() => setModuleModal({ open: false, id: null, title: "", description: "" })}
            >
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary">
              {moduleModal.id ? "Save Module" : "Add Module"}
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD/EDIT LESSON MODAL */}
      <Modal
        open={lessonModal.open}
        onClose={() => setLessonModal({ ...lessonModal, open: false })}
        title={lessonModal.id ? "Edit Lesson" : "Add Lesson"}
        subtitle="Add or update a video lecture, article, or resource item."
        width={620}
      >
        <form onSubmit={handleSaveLesson}>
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
              {lessonModal.id ? "Save Lesson" : "Add Lesson"}
            </button>
          </div>
        </form>
      </Modal>

      {/* CREATE/EDIT ASSESSMENT MODAL */}
      <Modal
        open={assignModal.open}
        onClose={() => setAssignModal({ ...assignModal, open: false })}
        title={assignModal.id ? "Edit Course Assessment" : "Create Course Assessment"}
        width={720}
      >
        <form onSubmit={handleSaveAssignment}>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label>Module (optional)</label>
              <select
                className="dash-select"
                value={assignModal.moduleId || ""}
                onChange={(e) => setAssignModal({ ...assignModal, moduleId: e.target.value })}
              >
                <option value="">General Course Assessment</option>
                {course.modules.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
            <div className="dash-field">
              <label>Assessment Title *</label>
              <input
                className="dash-input"
                value={assignModal.title}
                onChange={(e) => setAssignModal({ ...assignModal, title: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="dash-field">
            <label>Overall Instructions *</label>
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
            <label>Brief Attachment (PDF / DOC / DOCX, optional)</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input
                className="dash-input"
                style={{ flex: 1, minWidth: 180 }}
                placeholder="Attachment URL or upload PDF/DOC/DOCX"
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
                    setUploadProgress({ label: `Uploading ${file.name}...`, percent: 0 });
                    try {
                      const uploaded = await instructorApi.uploadCourseFile(file, "document", courseId, (pct) => {
                        setUploadProgress({ label: `Uploading ${file.name}...`, percent: pct });
                      });
                      setAssignModal((prev) => ({ ...prev, attachmentUrl: uploaded.fileUrl || "" }));
                    } catch (err) {
                      alert(err.response?.data?.message || "Failed to upload brief.");
                    } finally {
                      setUploadingAssignFile(false);
                      setUploadProgress(null);
                      e.target.value = "";
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div className="inst-subbuilder">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h4 style={{ margin: 0 }}>Assessment Questions ({(assignModal.questions || []).length})</h4>
              <button
                type="button"
                className="dash-btn dash-btn-outline dash-btn-sm"
                onClick={() =>
                  setAssignModal((prev) => ({
                    ...prev,
                    questions: [...(prev.questions || []), { question: "", instructions: "", marks: 10 }],
                  }))
                }
              >
                <Plus size={13} /> Add Question
              </button>
            </div>
            {(assignModal.questions || []).map((aq, idx) => (
              <div key={idx} className="inst-lesson-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>Question {idx + 1}</strong>
                  <button
                    type="button"
                    className="dash-icon-btn danger"
                    onClick={() =>
                      setAssignModal((prev) => ({
                        ...prev,
                        questions: prev.questions.filter((_, j) => j !== idx),
                      }))
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <input
                  className="dash-input"
                  placeholder="Question prompt..."
                  value={aq.question || ""}
                  onChange={(e) =>
                    setAssignModal((prev) => ({
                      ...prev,
                      questions: prev.questions.map((item, j) => (j === idx ? { ...item, question: e.target.value } : item)),
                    }))
                  }
                />
                <div className="dash-form-grid">
                  <input
                    className="dash-input"
                    placeholder="Specific instructions (optional)"
                    value={aq.instructions || ""}
                    onChange={(e) =>
                      setAssignModal((prev) => ({
                        ...prev,
                        questions: prev.questions.map((item, j) => (j === idx ? { ...item, instructions: e.target.value } : item)),
                      }))
                    }
                  />
                  <input
                    type="number"
                    min="1"
                    className="dash-input"
                    placeholder="Marks"
                    value={aq.marks ?? 10}
                    onChange={(e) =>
                      setAssignModal((prev) => ({
                        ...prev,
                        questions: prev.questions.map((item, j) => (j === idx ? { ...item, marks: e.target.value } : item)),
                      }))
                    }
                  />
                </div>
              </div>
            ))}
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
              {assignModal.id ? "Save Assessment" : "Create Assessment"}
            </button>
          </div>
        </form>
      </Modal>

      {/* CREATE/EDIT QUIZ MODAL */}
      <Modal
        open={quizModal.open}
        onClose={() => setQuizModal({ ...quizModal, open: false })}
        title={quizModal.id ? "Edit Course Quiz" : "Create Course Quiz"}
        width={760}
      >
        <form onSubmit={handleSaveQuiz}>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label>Module (optional)</label>
              <select
                className="dash-select"
                value={quizModal.moduleId || ""}
                onChange={(e) => setQuizModal({ ...quizModal, moduleId: e.target.value })}
              >
                <option value="">General Course Quiz</option>
                {course.modules.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
            <div className="dash-field">
              <label>Quiz Title *</label>
              <input
                className="dash-input"
                value={quizModal.title}
                onChange={(e) => setQuizModal({ ...quizModal, title: e.target.value })}
                required
              />
            </div>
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

          <div className="inst-subbuilder">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h4 style={{ margin: 0 }}>Quiz Questions ({(quizModal.questions || []).length})</h4>
              <button
                type="button"
                className="dash-btn dash-btn-outline dash-btn-sm"
                onClick={() =>
                  setQuizModal((prev) => ({
                    ...prev,
                    questions: [
                      ...(prev.questions || []),
                      { question: "", type: "MCQ", options: ["", "", "", ""], correctAnswer: "", marks: 1 },
                    ],
                  }))
                }
              >
                <Plus size={13} /> Add Question
              </button>
            </div>

            {(quizModal.questions || []).map((qq, idx) => (
              <div key={idx} className="inst-lesson-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong>Q{idx + 1}</strong>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <select
                      className="dash-select"
                      value={qq.type || "MCQ"}
                      onChange={(e) =>
                        setQuizModal((prev) => ({
                          ...prev,
                          questions: prev.questions.map((item, j) =>
                            j === idx
                              ? {
                                  ...item,
                                  type: e.target.value,
                                  options: e.target.value === "MCQ" ? ["", "", "", ""] : [],
                                  correctAnswer: e.target.value === "TRUE_FALSE" ? "True" : "",
                                }
                              : item
                          ),
                        }))
                      }
                    >
                      <option value="MCQ">Multiple Choice</option>
                      <option value="TRUE_FALSE">True / False</option>
                      <option value="DESCRIPTIVE">Descriptive</option>
                    </select>
                    <input
                      type="number"
                      min="1"
                      style={{ width: 82 }}
                      className="dash-input"
                      title="Marks"
                      value={qq.marks ?? 1}
                      onChange={(e) =>
                        setQuizModal((prev) => ({
                          ...prev,
                          questions: prev.questions.map((item, j) => (j === idx ? { ...item, marks: e.target.value } : item)),
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="dash-icon-btn danger"
                      onClick={() =>
                        setQuizModal((prev) => ({
                          ...prev,
                          questions: prev.questions.filter((_, j) => j !== idx),
                        }))
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <input
                  className="dash-input"
                  placeholder="Enter question text..."
                  value={qq.question || ""}
                  onChange={(e) =>
                    setQuizModal((prev) => ({
                      ...prev,
                      questions: prev.questions.map((item, j) => (j === idx ? { ...item, question: e.target.value } : item)),
                    }))
                  }
                />
                {qq.type === "MCQ" && (
                  <>
                    <div className="dash-form-grid">
                      {(qq.options || ["", "", "", ""]).map((opt, oi) => (
                        <input
                          key={oi}
                          className="dash-input"
                          placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                          value={opt}
                          onChange={(e) =>
                            setQuizModal((prev) => ({
                              ...prev,
                              questions: prev.questions.map((item, j) =>
                                j === idx
                                  ? { ...item, options: item.options.map((o, k) => (k === oi ? e.target.value : o)) }
                                  : item
                              ),
                            }))
                          }
                        />
                      ))}
                    </div>
                    <select
                      className="dash-select"
                      value={qq.correctAnswer || ""}
                      onChange={(e) =>
                        setQuizModal((prev) => ({
                          ...prev,
                          questions: prev.questions.map((item, j) => (j === idx ? { ...item, correctAnswer: e.target.value } : item)),
                        }))
                      }
                    >
                      <option value="">Select correct answer</option>
                      {(qq.options || [])
                        .map((o) => String(o).trim())
                        .filter(Boolean)
                        .map((o, oi) => (
                          <option key={`${o}-${oi}`} value={o}>{o}</option>
                        ))}
                    </select>
                  </>
                )}
                {qq.type === "TRUE_FALSE" && (
                  <select
                    className="dash-select"
                    value={qq.correctAnswer || "True"}
                    onChange={(e) =>
                      setQuizModal((prev) => ({
                        ...prev,
                        questions: prev.questions.map((item, j) => (j === idx ? { ...item, correctAnswer: e.target.value } : item)),
                      }))
                    }
                  >
                    <option value="True">True</option>
                    <option value="False">False</option>
                  </select>
                )}
                {qq.type === "DESCRIPTIVE" && (
                  <input
                    className="dash-input"
                    placeholder="Reference answer / grading key (optional)"
                    value={qq.correctAnswer || ""}
                    onChange={(e) =>
                      setQuizModal((prev) => ({
                        ...prev,
                        questions: prev.questions.map((item, j) => (j === idx ? { ...item, correctAnswer: e.target.value } : item)),
                      }))
                    }
                  />
                )}
              </div>
            ))}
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
              {quizModal.id ? "Save Quiz" : "Create Quiz"}
            </button>
          </div>
        </form>
      </Modal>

      {/* RESOURCE PREVIEW MODAL */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.name || "Resource Preview"}
        subtitle={previewItem?.subtitle || ""}
        width={820}
      >
        <CourseResourcePreview item={previewItem} theme="instructor" />
        <div className="dash-modal-actions" style={{ marginTop: 14 }}>
          <button type="button" className="dash-btn dash-btn-primary" onClick={() => setPreviewItem(null)}>
            Close Preview
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default InstructorCourseBuilder;
