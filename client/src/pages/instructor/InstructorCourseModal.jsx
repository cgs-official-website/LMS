import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  FileText,
  Film,
  FolderPlus,
  HelpCircle,
  Plus,
  Send,
  Trash2,
  Upload,
} from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import { resolveAssetUrl } from "../../services/api";
import { Modal } from "../../components/dashboard/DashboardShared";
import CourseResourcePreview from "../../components/common/CourseResourcePreview";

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

const UPLOAD_LIMITS = {
  image: {
    exts: ["png", "jpg", "jpeg", "webp", "gif"],
    maxBytes: 5 * 1024 * 1024,
    label: "Cover images must be PNG, JPG, WEBP, or GIF (max 5 MB).",
  },
  video: {
    exts: ["mp4", "webm", "mov", "m4v", "ogg"],
    maxBytes: 150 * 1024 * 1024,
    label: "Videos must be MP4, WEBM, MOV, M4V, or OGG (max 150 MB).",
  },
  document: {
    exts: ["pdf", "doc", "docx", "ppt", "pptx", "txt", "csv", "xls", "xlsx"],
    maxBytes: 25 * 1024 * 1024,
    label: "Documents must be PDF, DOC, DOCX, PPT, PPTX, TXT, CSV, or XLSX (max 25 MB).",
  },
};

function validateSelectedFile(file, kind) {
  if (!file) return "Select a file.";
  const ext = String(file.name || "").split(".").pop().toLowerCase();
  const rule = UPLOAD_LIMITS[kind] || UPLOAD_LIMITS.document;
  if (!rule.exts.includes(ext) || file.size > rule.maxBytes) {
    return rule.label;
  }
  return "";
}

const makeTempId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const createEmptyModule = (index) => ({
  tempId: makeTempId("mod"),
  title: `Module ${index}`,
  description: "",
  lessons: [], // Videos stored as lessons (type: "VIDEO")
  materials: [], // PDFs, DOC/DOCX, or additional Video materials
  assignments: [], // Assessments with instructions & questions
  quizzes: [], // Quizzes with questions, options, correctAnswer & marks
});

const emptyVideoDraft = () => ({
  editingId: null,
  title: "",
  videoUrl: "",
  durationMinutes: "10",
  content: "",
  isFreePreview: false,
});

const emptyDocDraft = () => ({
  editingId: null,
  name: "",
  fileType: "PDF",
  fileUrl: "",
});

const emptyAssessQuestion = () => ({
  id: makeTempId("aq"),
  question: "",
  instructions: "",
  marks: "10",
});

const emptyAssessmentDraft = () => ({
  editingId: null,
  title: "",
  description: "",
  maxMarks: "100",
  dueDate: "",
  attachmentUrl: "",
  questions: [],
});

const emptyQuizQuestionDraft = () => ({
  editingIndex: null,
  question: "",
  type: "MCQ",
  options: ["", "", "", ""],
  correctAnswer: "",
  marks: "2",
});

const emptyQuizDraft = () => ({
  editingId: null,
  title: "",
  description: "",
  durationMinutes: "15",
  passingPercent: "60",
  questions: [],
});

function UploadProgressBar({ progress, label }) {
  if (progress === null || progress === undefined) return null;
  return (
    <div className="inst-upload-progress" role="status" aria-live="polite">
      <div className="inst-upload-progress-top">
        <span>{label || "Uploading file..."}</span>
        <strong>{progress}%</strong>
      </div>
      <div className="inst-upload-progress-track">
        <div className="inst-upload-progress-fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

export default function InstructorCourseModal({ open, onClose, onSaved }) {
  const [step, setStep] = useState("details");
  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    description: "",
    category: "Web Development",
    level: "BEGINNER",
    price: "0",
    language: "English",
    durationHours: "4",
    thumbnailUrl: "",
  });

  const [modules, setModules] = useState([createEmptyModule(1)]);
  const [activeModId, setActiveModId] = useState(null);
  const [activeSection, setActiveSection] = useState("videos"); // videos | docs | assessments | quizzes
  const [editingModuleId, setEditingModuleId] = useState(null);
  const [moduleForm, setModuleForm] = useState({ title: "", description: "" });

  // Sub-item drafts per active module
  const [videoDraft, setVideoDraft] = useState(emptyVideoDraft);
  const [docDraft, setDocDraft] = useState(emptyDocDraft);
  const [assessDraft, setAssessDraft] = useState(emptyAssessmentDraft);
  const [assessQDraft, setAssessQDraft] = useState(emptyAssessQuestion);
  const [editingAssessQIdx, setEditingAssessQIdx] = useState(null);

  const [quizDraft, setQuizDraft] = useState(emptyQuizDraft);
  const [quizQDraft, setQuizQDraft] = useState(emptyQuizQuestionDraft);

  const [uploadState, setUploadState] = useState({ target: "", progress: null, label: "" });
  const [previewItem, setPreviewItem] = useState(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const currentModule = useMemo(() => {
    return modules.find((m) => m.tempId === activeModId) || modules[0] || null;
  }, [modules, activeModId]);

  const counts = useMemo(() => {
    return modules.reduce(
      (acc, m) => {
        acc.modules += 1;
        acc.videos += m.lessons.length;
        acc.docs += m.materials.length;
        acc.assessments += m.assignments.length;
        acc.quizzes += m.quizzes.length;
        return acc;
      },
      { modules: 0, videos: 0, docs: 0, assessments: 0, quizzes: 0 }
    );
  }, [modules]);

  const resetAll = () => {
    const first = createEmptyModule(1);
    setStep("details");
    setForm({
      title: "",
      subtitle: "",
      description: "",
      category: "Web Development",
      level: "BEGINNER",
      price: "0",
      language: "English",
      durationHours: "4",
      thumbnailUrl: "",
    });
    setModules([first]);
    setActiveModId(first.tempId);
    setActiveSection("videos");
    setEditingModuleId(null);
    setModuleForm({ title: "", description: "" });
    setVideoDraft(emptyVideoDraft());
    setDocDraft(emptyDocDraft());
    setAssessDraft(emptyAssessmentDraft());
    setAssessQDraft(emptyAssessQuestion());
    setEditingAssessQIdx(null);
    setQuizDraft(emptyQuizDraft());
    setQuizQDraft(emptyQuizQuestionDraft());
    setUploadState({ target: "", progress: null, label: "" });
    setPreviewItem(null);
    setFormError("");
    setSubmitting(false);
  };

  const handleClose = () => {
    if (submitting) return;
    resetAll();
    onClose?.();
  };

  const validateDetails = () => {
    if (String(form.title || "").trim().length < 3) {
      return "Course title must be at least 3 characters.";
    }
    if (String(form.description || "").trim().length < 15) {
      return "Course description must be at least 15 characters.";
    }
    return "";
  };

  const goToContentStep = () => {
    const err = validateDetails();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError("");
    if (!currentModule && modules.length > 0) {
      setActiveModId(modules[0].tempId);
    }
    setStep("content");
  };

  const runUpload = async (file, kind, targetKey, onSuccess) => {
    const err = validateSelectedFile(file, kind);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError("");
    setUploadState({ target: targetKey, progress: 5, label: `Uploading ${file.name}...` });
    try {
      const uploaded = await instructorApi.uploadCourseFile(file, kind, "", (pct) => {
        setUploadState({ target: targetKey, progress: pct, label: `Uploading ${file.name}...` });
      });
      await onSuccess(uploaded);
    } catch (ex) {
      setFormError(ex.response?.data?.message || ex.message || `Failed to upload ${file.name}.`);
    } finally {
      setUploadState({ target: "", progress: null, label: "" });
    }
  };

  const updateCurrentModule = (updater) => {
    if (!currentModule) return;
    setModules((prev) =>
      prev.map((m) => (m.tempId === currentModule.tempId ? updater(m) : m))
    );
  };

  // Module CRUD
  const handleSaveModule = () => {
    const title = String(moduleForm.title || "").trim();
    if (!title) {
      setFormError("Module title is required.");
      return;
    }
    setFormError("");
    if (editingModuleId) {
      setModules((prev) =>
        prev.map((m) =>
          m.tempId === editingModuleId
            ? { ...m, title, description: moduleForm.description.trim() }
            : m
        )
      );
      setEditingModuleId(null);
      setModuleForm({ title: "", description: "" });
      return;
    }
    const added = {
      ...createEmptyModule(modules.length + 1),
      title,
      description: moduleForm.description.trim(),
    };
    setModules((prev) => [...prev, added]);
    setActiveModId(added.tempId);
    setModuleForm({ title: "", description: "" });
  };

  const handleEditModule = (mod) => {
    setEditingModuleId(mod.tempId);
    setModuleForm({ title: mod.title, description: mod.description || "" });
    setActiveModId(mod.tempId);
  };

  const handleDeleteModule = (modId) => {
    if (modules.length <= 1) {
      setFormError("At least one module is required. Edit this module instead.");
      return;
    }
    const remaining = modules.filter((m) => m.tempId !== modId);
    setModules(remaining);
    if (activeModId === modId) {
      setActiveModId(remaining[0]?.tempId || null);
    }
    if (editingModuleId === modId) {
      setEditingModuleId(null);
      setModuleForm({ title: "", description: "" });
    }
  };

  // Video CRUD
  const handleSaveVideo = () => {
    const title = String(videoDraft.title || "").trim();
    const videoUrl = String(videoDraft.videoUrl || "").trim();
    if (!title) {
      setFormError("Video title is required.");
      return;
    }
    if (!videoUrl) {
      setFormError("Upload a video file or paste a video link.");
      return;
    }
    setFormError("");
    const entry = {
      tempId: videoDraft.editingId || makeTempId("vid"),
      title,
      type: "VIDEO",
      videoUrl,
      durationMinutes: Math.max(0, Number(videoDraft.durationMinutes || 0)),
      content: videoDraft.content.trim(),
      isFreePreview: Boolean(videoDraft.isFreePreview),
    };
    updateCurrentModule((m) => ({
      ...m,
      lessons: videoDraft.editingId
        ? m.lessons.map((l) => (l.tempId === videoDraft.editingId ? entry : l))
        : [...m.lessons, entry],
    }));
    setVideoDraft(emptyVideoDraft());
  };

  // PDF / DOC / DOCX CRUD
  const handleMultiDocUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    for (const file of files) {
      await runUpload(file, "document", "doc", (uploaded) => {
        const ext = String(file.name.split(".").pop() || "DOCUMENT").toUpperCase();
        const fileType = ext === "PDF" ? "PDF" : ext === "DOC" || ext === "DOCX" ? ext : "DOCUMENT";
        const entry = {
          tempId: makeTempId("mat"),
          name: file.name,
          fileType,
          fileUrl: uploaded.fileUrl,
        };
        updateCurrentModule((m) => ({
          ...m,
          materials: [...m.materials, entry],
        }));
      });
    }
  };

  const handleSaveDoc = () => {
    const name = String(docDraft.name || "").trim();
    const fileUrl = String(docDraft.fileUrl || "").trim();
    if (!name || !fileUrl) {
      setFormError("Document title and file upload or URL are required.");
      return;
    }
    setFormError("");
    const entry = {
      tempId: docDraft.editingId || makeTempId("mat"),
      name,
      fileType: docDraft.fileType || "PDF",
      fileUrl,
    };
    updateCurrentModule((m) => ({
      ...m,
      materials: docDraft.editingId
        ? m.materials.map((mat) => (mat.tempId === docDraft.editingId ? entry : mat))
        : [...m.materials, entry],
    }));
    setDocDraft(emptyDocDraft());
  };

  // Assessment Questions + Assessment CRUD
  const handleAddOrUpdateAssessQuestion = () => {
    const prompt = String(assessQDraft.question || "").trim();
    if (!prompt) {
      setFormError("Assessment question prompt is required.");
      return;
    }
    setFormError("");
    const nextQ = {
      id: assessQDraft.id || makeTempId("aq"),
      question: prompt,
      instructions: assessQDraft.instructions.trim(),
      marks: Math.max(1, Number(assessQDraft.marks || 5)),
    };
    setAssessDraft((prev) => {
      const next = [...prev.questions];
      if (editingAssessQIdx !== null && editingAssessQIdx >= 0) {
        next[editingAssessQIdx] = nextQ;
      } else {
        next.push(nextQ);
      }
      return { ...prev, questions: next };
    });
    setEditingAssessQIdx(null);
    setAssessQDraft(emptyAssessQuestion());
  };

  const handleSaveAssessment = () => {
    const title = String(assessDraft.title || "").trim();
    const description = String(assessDraft.description || "").trim();
    if (!title) {
      setFormError("Assessment title is required.");
      return;
    }
    if (!description && assessDraft.questions.length === 0) {
      setFormError("Provide assessment instructions or at least one question.");
      return;
    }
    setFormError("");
    const entry = {
      tempId: assessDraft.editingId || makeTempId("asm"),
      title,
      description,
      maxMarks: Math.max(1, Number(assessDraft.maxMarks || 100)),
      dueDate: assessDraft.dueDate || "",
      attachmentUrl: assessDraft.attachmentUrl.trim(),
      questions: assessDraft.questions,
    };
    updateCurrentModule((m) => ({
      ...m,
      assignments: assessDraft.editingId
        ? m.assignments.map((a) => (a.tempId === assessDraft.editingId ? entry : a))
        : [...m.assignments, entry],
    }));
    setAssessDraft(emptyAssessmentDraft());
    setAssessQDraft(emptyAssessQuestion());
    setEditingAssessQIdx(null);
  };

  // Quiz Questions + Quiz CRUD
  const handleAddOrUpdateQuizQuestion = () => {
    const question = String(quizQDraft.question || "").trim();
    if (!question) {
      setFormError("Quiz question text is required.");
      return;
    }
    const qType = quizQDraft.type || "MCQ";
    const opts =
      qType === "TRUE_FALSE"
        ? ["True", "False"]
        : qType === "DESCRIPTIVE"
        ? []
        : quizQDraft.options.map((o) => o.trim()).filter(Boolean);
    const correctAnswer =
      qType === "TRUE_FALSE"
        ? ["True", "False"].includes(quizQDraft.correctAnswer)
          ? quizQDraft.correctAnswer
          : "True"
        : quizQDraft.correctAnswer.trim();

    if (qType === "MCQ") {
      if (opts.length < 2) {
        setFormError("Provide at least 2 answer options for an MCQ question.");
        return;
      }
      if (!correctAnswer || !opts.includes(correctAnswer)) {
        setFormError("Select the correct answer option for this MCQ question.");
        return;
      }
    }

    setFormError("");
    const nextQ = {
      id: makeTempId("qq"),
      question,
      type: qType,
      options: opts,
      correctAnswer: qType === "DESCRIPTIVE" ? quizQDraft.correctAnswer.trim() : correctAnswer,
      marks: Math.max(0.5, Number(quizQDraft.marks || 1)),
    };
    setQuizDraft((prev) => {
      const next = [...prev.questions];
      if (quizQDraft.editingIndex !== null && quizQDraft.editingIndex >= 0) {
        next[quizQDraft.editingIndex] = nextQ;
      } else {
        next.push(nextQ);
      }
      return { ...prev, questions: next };
    });
    setQuizQDraft(emptyQuizQuestionDraft());
  };

  const handleSaveQuiz = () => {
    const title = String(quizDraft.title || "").trim();
    if (!title) {
      setFormError("Quiz title is required.");
      return;
    }
    if (quizDraft.questions.length === 0) {
      setFormError("Add at least one question to this quiz before saving it.");
      return;
    }
    setFormError("");
    const totalMarks = quizDraft.questions.reduce((sum, qq) => sum + Number(qq.marks || 1), 0);
    const entry = {
      tempId: quizDraft.editingId || makeTempId("quiz"),
      title,
      description: quizDraft.description.trim(),
      durationMinutes: Math.max(1, Number(quizDraft.durationMinutes || 15)),
      passingPercent: Math.min(100, Math.max(1, Number(quizDraft.passingPercent || 60))),
      questions: quizDraft.questions,
      totalMarks,
    };
    updateCurrentModule((m) => ({
      ...m,
      quizzes: quizDraft.editingId
        ? m.quizzes.map((q) => (q.tempId === quizDraft.editingId ? entry : q))
        : [...m.quizzes, entry],
    }));
    setQuizDraft(emptyQuizDraft());
    setQuizQDraft(emptyQuizQuestionDraft());
  };

  const handlePersistCourse = async (targetStatus) => {
    const err = validateDetails();
    if (err) {
      setStep("details");
      setFormError(err);
      return;
    }
    if (targetStatus === "PENDING") {
      if (!modules.length || modules.some((m) => !m.title.trim())) {
        setStep("content");
        setFormError("Every module needs a title before submitting for approval.");
        return;
      }
    }

    setFormError("");
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price) || 0,
        durationHours: Number(form.durationHours) || 0,
        status: targetStatus,
        modules: modules.map((m) => ({
          title: m.title.trim(),
          description: m.description.trim(),
          lessons: m.lessons.map((l) => ({
            title: l.title,
            type: l.type || "VIDEO",
            videoUrl: l.videoUrl,
            durationMinutes: Number(l.durationMinutes) || 0,
            content: l.content || "",
            isFreePreview: Boolean(l.isFreePreview),
          })),
          materials: m.materials.map((mat) => ({
            name: mat.name,
            fileType: mat.fileType,
            fileUrl: mat.fileUrl,
          })),
          assignments: m.assignments.map((a) => ({
            title: a.title,
            description: a.description,
            maxMarks: Number(a.maxMarks) || 100,
            dueDate: a.dueDate || null,
            attachmentUrl: a.attachmentUrl || null,
            questions: a.questions,
          })),
          quizzes: m.quizzes.map((q) => ({
            title: q.title,
            description: q.description,
            durationMinutes: Number(q.durationMinutes) || 15,
            passingPercent: Number(q.passingPercent) || 60,
            questions: q.questions,
          })),
        })),
      };

      const created = await instructorApi.createCourse(payload);
      resetAll();
      onSaved?.(created, targetStatus);
    } catch (ex) {
      setFormError(ex.response?.data?.message || ex.message || "Failed to save course.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create Course & Submit for Approval"
      subtitle="Add course details, multiple modules, videos, PDFs, DOC/DOCX documents, assessments, and quizzes, then preview everything before submitting."
      width={940}
    >
      {/* Top Step Switcher & Counters */}
      <div className="inst-wizard-bar">
        <div className="inst-wizard-steps">
          <button
            type="button"
            className={`inst-step-btn ${step === "details" ? "active" : ""}`}
            onClick={() => {
              setFormError("");
              setStep("details");
            }}
          >
            1. Course Info
          </button>
          <button
            type="button"
            className={`inst-step-btn ${step === "content" ? "active" : ""}`}
            onClick={goToContentStep}
          >
            2. Modules, Resources &amp; Assessments
          </button>
        </div>
        <div className="inst-wizard-counts">
          <span>{counts.modules} Modules</span>
          <span>{counts.videos} Videos</span>
          <span>{counts.docs} PDFs/Docs</span>
          <span>{counts.assessments} Assessments</span>
          <span>{counts.quizzes} Quizzes</span>
        </div>
      </div>

      {formError && (
        <div className="dash-alert error" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <AlertCircle size={16} />
          <span>{formError}</span>
        </div>
      )}

      {step === "details" && (
        <div className="dash-form-grid">
          <div className="dash-field full">
            <label>Course Title *</label>
            <input
              className="dash-input"
              placeholder="e.g., Full-Stack React & Node.js Bootcamp"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="dash-field full">
            <label>Short Subtitle</label>
            <input
              className="dash-input"
              placeholder="A concise summary shown under the title"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            />
          </div>

          <div className="dash-field full">
            <label>Course Description *</label>
            <textarea
              className="dash-textarea"
              placeholder="Describe curriculum outcomes, prerequisites, and key projects (min 15 characters)..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
                <option key={cat} value={cat}>{cat}</option>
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

          <div className="dash-field full">
            <label>Language</label>
            <input
              className="dash-input"
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
            />
          </div>

          <div className="dash-field full">
            <label>Course Cover Image (Upload or Paste URL)</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input
                className="dash-input"
                style={{ flex: 1, minWidth: 220 }}
                placeholder="https://example.com/cover.jpg or upload an image"
                value={form.thumbnailUrl}
                onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
              />
              <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                <Upload size={14} /> Upload Image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  style={{ display: "none" }}
                  disabled={Boolean(uploadState.target)}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) {
                      runUpload(file, "image", "cover", (up) =>
                        setForm((prev) => ({ ...prev, thumbnailUrl: up.fileUrl || "" }))
                      );
                    }
                  }}
                />
              </label>
            </div>
            {uploadState.target === "cover" && (
              <UploadProgressBar progress={uploadState.progress} label={uploadState.label} />
            )}
            {form.thumbnailUrl && (
              <img
                src={resolveAssetUrl(form.thumbnailUrl)}
                alt="Cover preview"
                style={{ marginTop: 8, maxHeight: 110, borderRadius: 10, border: "1px solid #e2e8f0" }}
              />
            )}
          </div>
        </div>
      )}

      {step === "content" && (
        <div className="inst-content-studio">
          {/* Left sidebar: Modules list + add/edit module */}
          <div className="inst-studio-sidebar">
            <div className="inst-studio-box">
              <h4><FolderPlus size={15} /> {editingModuleId ? "Edit Module" : "Add Module"}</h4>
              <input
                className="dash-input"
                placeholder="Module title *"
                value={moduleForm.title}
                onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
              />
              <textarea
                className="dash-textarea"
                rows={2}
                placeholder="Module description (topics covered)..."
                value={moduleForm.description}
                onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
                style={{ marginTop: 8, minHeight: 62 }}
              />
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <button
                  type="button"
                  className="dash-btn dash-btn-primary dash-btn-sm"
                  style={{ flex: 1 }}
                  onClick={handleSaveModule}
                >
                  <Plus size={14} /> {editingModuleId ? "Update Module" : "Add Module"}
                </button>
                {editingModuleId && (
                  <button
                    type="button"
                    className="dash-btn dash-btn-outline dash-btn-sm"
                    onClick={() => {
                      setEditingModuleId(null);
                      setModuleForm({ title: "", description: "" });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

            <div className="inst-mod-nav-list">
              {modules.map((m, idx) => {
                const isSelected = currentModule?.tempId === m.tempId;
                return (
                  <div
                    key={m.tempId}
                    className={`inst-mod-nav-item ${isSelected ? "active" : ""}`}
                    onClick={() => setActiveModId(m.tempId)}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <strong>{idx + 1}. {m.title}</strong>
                      {m.description && <small className="inst-mod-desc-cut">{m.description}</small>}
                      <small>
                        {m.lessons.length} vid · {m.materials.length} doc · {m.assignments.length} asm ·{" "}
                        {m.quizzes.length} quiz
                      </small>
                    </div>
                    <div className="inst-mod-nav-acts" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="dash-icon-btn"
                        title="Edit Module"
                        onClick={() => handleEditModule(m)}
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        className="dash-icon-btn danger"
                        title="Delete Module"
                        onClick={() => handleDeleteModule(m.tempId)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right workspace: Content for the selected module */}
          <div className="inst-studio-main">
            {currentModule && (
              <>
                <div className="inst-studio-mod-banner">
                  <div>
                    <strong>{currentModule.title}</strong>
                    {currentModule.description && <p>{currentModule.description}</p>}
                  </div>
                </div>

                <div className="inst-subtabs">
                  {[
                    ["videos", `Videos (${currentModule.lessons.length})`, Film],
                    ["docs", `PDFs & DOC/DOCX (${currentModule.materials.length})`, FileText],
                    ["assessments", `Assessments (${currentModule.assignments.length})`, ClipboardList],
                    ["quizzes", `Quizzes (${currentModule.quizzes.length})`, HelpCircle],
                  ].map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      className={`inst-subtab ${activeSection === id ? "active" : ""}`}
                      onClick={() => {
                        setActiveSection(id);
                        setFormError("");
                      }}
                    >
                      <Icon size={14} /> {label}
                    </button>
                  ))}
                </div>

                {/* VIDEOS TAB */}
                {activeSection === "videos" && (
                  <div className="inst-studio-panel">
                    <div className="dash-form-grid">
                      <div className="dash-field">
                        <label>Video Title *</label>
                        <input
                          className="dash-input"
                          placeholder="e.g., 1. Introduction & Setup"
                          value={videoDraft.title}
                          onChange={(e) => setVideoDraft({ ...videoDraft, title: e.target.value })}
                        />
                      </div>
                      <div className="dash-field">
                        <label>Duration (Minutes)</label>
                        <input
                          type="number"
                          min="0"
                          className="dash-input"
                          value={videoDraft.durationMinutes}
                          onChange={(e) => setVideoDraft({ ...videoDraft, durationMinutes: e.target.value })}
                        />
                      </div>
                      <div className="dash-field full">
                        <label>Upload Video File or Paste Video URL *</label>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                          <input
                            className="dash-input"
                            style={{ flex: 1, minWidth: 220 }}
                            placeholder="https://youtube.com/... or upload MP4/WEBM/MOV"
                            value={videoDraft.videoUrl}
                            onChange={(e) => setVideoDraft({ ...videoDraft, videoUrl: e.target.value })}
                          />
                          <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                            <Upload size={14} /> Upload Video
                            <input
                              type="file"
                              accept=".mp4,.webm,.mov,.m4v,.ogg,video/*"
                              style={{ display: "none" }}
                              disabled={Boolean(uploadState.target)}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) {
                                  runUpload(file, "video", "video", (up) =>
                                    setVideoDraft((prev) => ({
                                      ...prev,
                                      title: prev.title || file.name.replace(/\.[^.]+$/, ""),
                                      videoUrl: up.fileUrl || "",
                                    }))
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                        {uploadState.target === "video" && (
                          <UploadProgressBar progress={uploadState.progress} label={uploadState.label} />
                        )}
                      </div>
                      <div className="dash-field full">
                        <label>Video Notes (optional)</label>
                        <input
                          className="dash-input"
                          placeholder="Key takeaways or summary..."
                          value={videoDraft.content}
                          onChange={(e) => setVideoDraft({ ...videoDraft, content: e.target.value })}
                        />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                      <button
                        type="button"
                        className="dash-btn dash-btn-primary dash-btn-sm"
                        disabled={Boolean(uploadState.target)}
                        onClick={handleSaveVideo}
                      >
                        <Plus size={14} /> {videoDraft.editingId ? "Update Video" : "Add Video to Module"}
                      </button>
                      {videoDraft.editingId && (
                        <button
                          type="button"
                          className="dash-btn dash-btn-outline dash-btn-sm"
                          onClick={() => setVideoDraft(emptyVideoDraft())}
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <div className="inst-item-stack">
                      {currentModule.lessons.map((v, idx) => (
                        <div className="inst-lesson-row" key={v.tempId}>
                          <div className="inst-lesson-left">
                            <div className="inst-lesson-type-icon"><Film size={15} /></div>
                            <div style={{ minWidth: 0 }}>
                              <strong>{idx + 1}. {v.title}</strong>
                              <small>{v.durationMinutes || 0} min · {v.videoUrl}</small>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="dash-btn dash-btn-outline dash-btn-sm"
                              onClick={() =>
                                setPreviewItem({
                                  name: v.title,
                                  subtitle: `${currentModule.title} · Video`,
                                  fileType: "VIDEO",
                                  fileUrl: v.videoUrl,
                                  kind: "video",
                                })
                              }
                            >
                              <Eye size={13} /> Preview
                            </button>
                            <button
                              type="button"
                              className="dash-icon-btn"
                              title="Edit Video"
                              onClick={() =>
                                setVideoDraft({
                                  editingId: v.tempId,
                                  title: v.title,
                                  videoUrl: v.videoUrl,
                                  durationMinutes: String(v.durationMinutes || 0),
                                  content: v.content || "",
                                  isFreePreview: Boolean(v.isFreePreview),
                                })
                              }
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="dash-icon-btn danger"
                              title="Delete Video"
                              onClick={() =>
                                updateCurrentModule((m) => ({
                                  ...m,
                                  lessons: m.lessons.filter((item) => item.tempId !== v.tempId),
                                }))
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* PDFs & DOC/DOCX TAB */}
                {activeSection === "docs" && (
                  <div className="inst-studio-panel">
                    <div className="inst-multi-drop">
                      <div>
                        <strong>Upload Multiple PDFs &amp; DOC / DOCX Files</strong>
                        <small>Select one or more PDF, DOC, DOCX, PPT, or TXT files (max 25 MB each)</small>
                      </div>
                      <label className="dash-btn dash-btn-primary dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                        <Upload size={14} /> Upload Files
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.csv,.xls,.xlsx"
                          style={{ display: "none" }}
                          disabled={Boolean(uploadState.target)}
                          onChange={handleMultiDocUpload}
                        />
                      </label>
                    </div>
                    {uploadState.target === "doc" && (
                      <UploadProgressBar progress={uploadState.progress} label={uploadState.label} />
                    )}

                    <div className="dash-form-grid" style={{ marginTop: 12 }}>
                      <div className="dash-field">
                        <label>Document Title *</label>
                        <input
                          className="dash-input"
                          placeholder="e.g., Week 1 Study Guide"
                          value={docDraft.name}
                          onChange={(e) => setDocDraft({ ...docDraft, name: e.target.value })}
                        />
                      </div>
                      <div className="dash-field">
                        <label>File Type</label>
                        <select
                          className="dash-select"
                          value={docDraft.fileType}
                          onChange={(e) => setDocDraft({ ...docDraft, fileType: e.target.value })}
                        >
                          <option value="PDF">PDF</option>
                          <option value="DOCX">DOCX (Word)</option>
                          <option value="DOC">DOC (Word)</option>
                          <option value="DOCUMENT">Other Document</option>
                        </select>
                      </div>
                      <div className="dash-field full">
                        <label>Document URL *</label>
                        <input
                          className="dash-input"
                          placeholder="https://... (or use Upload Files above)"
                          value={docDraft.fileUrl}
                          onChange={(e) => setDocDraft({ ...docDraft, fileUrl: e.target.value })}
                        />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                      <button
                        type="button"
                        className="dash-btn dash-btn-outline dash-btn-sm"
                        onClick={handleSaveDoc}
                      >
                        <Plus size={14} /> {docDraft.editingId ? "Update Document" : "Add Document Link"}
                      </button>
                      {docDraft.editingId && (
                        <button
                          type="button"
                          className="dash-btn dash-btn-outline dash-btn-sm"
                          onClick={() => setDocDraft(emptyDocDraft())}
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <div className="inst-item-stack">
                      {currentModule.materials.map((mat) => (
                        <div className="inst-lesson-row" key={mat.tempId}>
                          <div className="inst-lesson-left">
                            <div className="inst-lesson-type-icon"><FileText size={15} /></div>
                            <div style={{ minWidth: 0 }}>
                              <strong>{mat.name}</strong>
                              <small>{mat.fileType} · {mat.fileUrl}</small>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="dash-btn dash-btn-outline dash-btn-sm"
                              onClick={() =>
                                setPreviewItem({
                                  name: mat.name,
                                  subtitle: `${currentModule.title} · ${mat.fileType}`,
                                  fileType: mat.fileType,
                                  fileUrl: mat.fileUrl,
                                  kind: "document",
                                })
                              }
                            >
                              <Eye size={13} /> Preview
                            </button>
                            <button
                              type="button"
                              className="dash-icon-btn"
                              title="Edit Document"
                              onClick={() =>
                                setDocDraft({
                                  editingId: mat.tempId,
                                  name: mat.name,
                                  fileType: mat.fileType,
                                  fileUrl: mat.fileUrl,
                                })
                              }
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="dash-icon-btn danger"
                              title="Delete Document"
                              onClick={() =>
                                updateCurrentModule((m) => ({
                                  ...m,
                                  materials: m.materials.filter((item) => item.tempId !== mat.tempId),
                                }))
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ASSESSMENTS TAB */}
                {activeSection === "assessments" && (
                  <div className="inst-studio-panel">
                    <div className="dash-form-grid">
                      <div className="dash-field">
                        <label>Assessment Title *</label>
                        <input
                          className="dash-input"
                          placeholder="e.g., Module 1 Case Study Assessment"
                          value={assessDraft.title}
                          onChange={(e) => setAssessDraft({ ...assessDraft, title: e.target.value })}
                        />
                      </div>
                      <div className="dash-field">
                        <label>Max Marks</label>
                        <input
                          type="number"
                          min="1"
                          className="dash-input"
                          value={assessDraft.maxMarks}
                          onChange={(e) => setAssessDraft({ ...assessDraft, maxMarks: e.target.value })}
                        />
                      </div>
                      <div className="dash-field full">
                        <label>Instructions *</label>
                        <textarea
                          className="dash-textarea"
                          placeholder="Provide clear submission instructions and grading criteria..."
                          value={assessDraft.description}
                          onChange={(e) => setAssessDraft({ ...assessDraft, description: e.target.value })}
                        />
                      </div>
                      <div className="dash-field">
                        <label>Due Date (optional)</label>
                        <input
                          type="date"
                          className="dash-input"
                          value={assessDraft.dueDate}
                          onChange={(e) => setAssessDraft({ ...assessDraft, dueDate: e.target.value })}
                        />
                      </div>
                      <div className="dash-field">
                        <label>Brief File (PDF/DOCX, optional)</label>
                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <input
                            className="dash-input"
                            style={{ flex: 1 }}
                            placeholder="Attachment URL or upload"
                            value={assessDraft.attachmentUrl}
                            onChange={(e) => setAssessDraft({ ...assessDraft, attachmentUrl: e.target.value })}
                          />
                          <label className="dash-btn dash-btn-outline dash-btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                            <Upload size={13} /> Upload
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                              style={{ display: "none" }}
                              disabled={Boolean(uploadState.target)}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) {
                                  runUpload(file, "document", "assess", (up) =>
                                    setAssessDraft((prev) => ({ ...prev, attachmentUrl: up.fileUrl || "" }))
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                        {uploadState.target === "assess" && (
                          <UploadProgressBar progress={uploadState.progress} label={uploadState.label} />
                        )}
                      </div>
                    </div>

                    {/* Assessment Questions sub-builder */}
                    <div className="inst-subbuilder">
                      <h5>Assessment Questions ({assessDraft.questions.length})</h5>
                      <div className="dash-form-grid">
                        <div className="dash-field full">
                          <label>Question Prompt</label>
                          <input
                            className="dash-input"
                            placeholder="Enter assessment question..."
                            value={assessQDraft.question}
                            onChange={(e) => setAssessQDraft({ ...assessQDraft, question: e.target.value })}
                          />
                        </div>
                        <div className="dash-field">
                          <label>Question Instructions (optional)</label>
                          <input
                            className="dash-input"
                            placeholder="Word count, rubric, or steps"
                            value={assessQDraft.instructions}
                            onChange={(e) => setAssessQDraft({ ...assessQDraft, instructions: e.target.value })}
                          />
                        </div>
                        <div className="dash-field">
                          <label>Marks</label>
                          <input
                            type="number"
                            min="1"
                            className="dash-input"
                            value={assessQDraft.marks}
                            onChange={(e) => setAssessQDraft({ ...assessQDraft, marks: e.target.value })}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="dash-btn dash-btn-outline dash-btn-sm"
                        onClick={handleAddOrUpdateAssessQuestion}
                      >
                        <Plus size={13} /> {editingAssessQIdx !== null ? "Update Question" : "Add Question"}
                      </button>

                      {assessDraft.questions.length > 0 && (
                        <ol className="inst-mini-qlist">
                          {assessDraft.questions.map((qq, idx) => (
                            <li key={qq.id || idx}>
                              <span>
                                <b>{qq.question}</b> <small>({qq.marks} marks)</small>
                                {qq.instructions && <small style={{ display: "block" }}>{qq.instructions}</small>}
                              </span>
                              <div style={{ display: "flex", gap: 4 }}>
                                <button
                                  type="button"
                                  className="dash-icon-btn"
                                  onClick={() => {
                                    setEditingAssessQIdx(idx);
                                    setAssessQDraft({
                                      id: qq.id,
                                      question: qq.question,
                                      instructions: qq.instructions || "",
                                      marks: String(qq.marks || 5),
                                    });
                                  }}
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="dash-icon-btn danger"
                                  onClick={() =>
                                    setAssessDraft((prev) => ({
                                      ...prev,
                                      questions: prev.questions.filter((_, i) => i !== idx),
                                    }))
                                  }
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
                      <button
                        type="button"
                        className="dash-btn dash-btn-primary dash-btn-sm"
                        onClick={handleSaveAssessment}
                      >
                        <Plus size={14} /> {assessDraft.editingId ? "Update Assessment" : "Add Assessment to Module"}
                      </button>
                      {assessDraft.editingId && (
                        <button
                          type="button"
                          className="dash-btn dash-btn-outline dash-btn-sm"
                          onClick={() => {
                            setAssessDraft(emptyAssessmentDraft());
                            setAssessQDraft(emptyAssessQuestion());
                            setEditingAssessQIdx(null);
                          }}
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <div className="inst-item-stack">
                      {currentModule.assignments.map((a) => (
                        <div className="inst-lesson-row" key={a.tempId}>
                          <div className="inst-lesson-left">
                            <div className="inst-lesson-type-icon"><ClipboardList size={15} /></div>
                            <div>
                              <strong>{a.title}</strong>
                              <small>
                                Max {a.maxMarks} marks · {a.questions.length} questions
                                {a.attachmentUrl ? " · Brief attached" : ""}
                              </small>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="dash-btn dash-btn-outline dash-btn-sm"
                              onClick={() =>
                                setPreviewItem({
                                  name: a.title,
                                  kind: "assessment",
                                  attachmentUrl: a.attachmentUrl,
                                  assessment: a,
                                })
                              }
                            >
                              <Eye size={13} /> Preview
                            </button>
                            <button
                              type="button"
                              className="dash-icon-btn"
                              onClick={() => setAssessDraft({ ...a, editingId: a.tempId })}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="dash-icon-btn danger"
                              onClick={() =>
                                updateCurrentModule((m) => ({
                                  ...m,
                                  assignments: m.assignments.filter((item) => item.tempId !== a.tempId),
                                }))
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* QUIZZES TAB */}
                {activeSection === "quizzes" && (
                  <div className="inst-studio-panel">
                    <div className="dash-form-grid">
                      <div className="dash-field">
                        <label>Quiz Title *</label>
                        <input
                          className="dash-input"
                          placeholder="e.g., Module 1 Knowledge Check"
                          value={quizDraft.title}
                          onChange={(e) => setQuizDraft({ ...quizDraft, title: e.target.value })}
                        />
                      </div>
                      <div className="dash-field">
                        <label>Duration (Minutes) / Pass (%)</label>
                        <div style={{ display: "flex", gap: 8 }}>
                          <input
                            type="number"
                            min="1"
                            className="dash-input"
                            placeholder="Minutes"
                            value={quizDraft.durationMinutes}
                            onChange={(e) => setQuizDraft({ ...quizDraft, durationMinutes: e.target.value })}
                          />
                          <input
                            type="number"
                            min="1"
                            max="100"
                            className="dash-input"
                            placeholder="Pass %"
                            value={quizDraft.passingPercent}
                            onChange={(e) => setQuizDraft({ ...quizDraft, passingPercent: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="dash-field full">
                        <label>Quiz Instructions (optional)</label>
                        <input
                          className="dash-input"
                          placeholder="Topics covered or grading rules..."
                          value={quizDraft.description}
                          onChange={(e) => setQuizDraft({ ...quizDraft, description: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Quiz Questions sub-builder */}
                    <div className="inst-subbuilder">
                      <h5>Quiz Questions ({quizDraft.questions.length})</h5>
                      <div className="dash-form-grid">
                        <div className="dash-field full">
                          <label>Question *</label>
                          <input
                            className="dash-input"
                            placeholder="Enter quiz question..."
                            value={quizQDraft.question}
                            onChange={(e) => setQuizQDraft({ ...quizQDraft, question: e.target.value })}
                          />
                        </div>
                        <div className="dash-field">
                          <label>Type</label>
                          <select
                            className="dash-select"
                            value={quizQDraft.type}
                            onChange={(e) =>
                              setQuizQDraft({
                                ...quizQDraft,
                                type: e.target.value,
                                correctAnswer: e.target.value === "TRUE_FALSE" ? "True" : "",
                              })
                            }
                          >
                            <option value="MCQ">Multiple Choice (MCQ)</option>
                            <option value="TRUE_FALSE">True / False</option>
                            <option value="DESCRIPTIVE">Descriptive</option>
                          </select>
                        </div>
                        <div className="dash-field">
                          <label>Marks *</label>
                          <input
                            type="number"
                            min="0.5"
                            step="0.5"
                            className="dash-input"
                            value={quizQDraft.marks}
                            onChange={(e) => setQuizQDraft({ ...quizQDraft, marks: e.target.value })}
                          />
                        </div>

                        {quizQDraft.type === "MCQ" && (
                          <>
                            {quizQDraft.options.map((opt, idx) => (
                              <div className="dash-field" key={idx}>
                                <label>Option {idx + 1}</label>
                                <input
                                  className="dash-input"
                                  placeholder={`Option ${idx + 1}`}
                                  value={opt}
                                  onChange={(e) => {
                                    const nextOpts = [...quizQDraft.options];
                                    nextOpts[idx] = e.target.value;
                                    setQuizQDraft({ ...quizQDraft, options: nextOpts });
                                  }}
                                />
                              </div>
                            ))}
                            <div className="dash-field full">
                              <label>Correct Answer *</label>
                              <select
                                className="dash-select"
                                value={quizQDraft.correctAnswer}
                                onChange={(e) => setQuizQDraft({ ...quizQDraft, correctAnswer: e.target.value })}
                              >
                                <option value="">Select correct option</option>
                                {quizQDraft.options
                                  .map((o) => o.trim())
                                  .filter(Boolean)
                                  .map((o, i) => (
                                    <option key={`${o}-${i}`} value={o}>{o}</option>
                                  ))}
                              </select>
                            </div>
                          </>
                        )}

                        {quizQDraft.type === "TRUE_FALSE" && (
                          <div className="dash-field full">
                            <label>Correct Answer *</label>
                            <select
                              className="dash-select"
                              value={quizQDraft.correctAnswer || "True"}
                              onChange={(e) => setQuizQDraft({ ...quizQDraft, correctAnswer: e.target.value })}
                            >
                              <option value="True">True</option>
                              <option value="False">False</option>
                            </select>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        className="dash-btn dash-btn-outline dash-btn-sm"
                        onClick={handleAddOrUpdateQuizQuestion}
                      >
                        <Plus size={13} /> {quizQDraft.editingIndex !== null ? "Update Question" : "Add Question"}
                      </button>

                      {quizDraft.questions.length > 0 && (
                        <ol className="inst-mini-qlist">
                          {quizDraft.questions.map((qq, idx) => (
                            <li key={qq.id || idx}>
                              <span>
                                <b>{qq.question}</b>{" "}
                                <small>({qq.type} · {qq.marks} marks · Ans: {qq.correctAnswer || "Manual"})</small>
                              </span>
                              <div style={{ display: "flex", gap: 4 }}>
                                <button
                                  type="button"
                                  className="dash-icon-btn"
                                  onClick={() =>
                                    setQuizQDraft({
                                      editingIndex: idx,
                                      question: qq.question,
                                      type: qq.type,
                                      options: qq.type === "MCQ" ? [...qq.options, "", "", "", ""].slice(0, 4) : ["", "", "", ""],
                                      correctAnswer: qq.correctAnswer || "",
                                      marks: String(qq.marks || 1),
                                    })
                                  }
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="dash-icon-btn danger"
                                  onClick={() =>
                                    setQuizDraft((prev) => ({
                                      ...prev,
                                      questions: prev.questions.filter((_, i) => i !== idx),
                                    }))
                                  }
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
                      <button
                        type="button"
                        className="dash-btn dash-btn-primary dash-btn-sm"
                        onClick={handleSaveQuiz}
                      >
                        <Plus size={14} /> {quizDraft.editingId ? "Update Quiz" : "Add Quiz to Module"}
                      </button>
                      {quizDraft.editingId && (
                        <button
                          type="button"
                          className="dash-btn dash-btn-outline dash-btn-sm"
                          onClick={() => {
                            setQuizDraft(emptyQuizDraft());
                            setQuizQDraft(emptyQuizQuestionDraft());
                          }}
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <div className="inst-item-stack">
                      {currentModule.quizzes.map((q) => (
                        <div className="inst-lesson-row" key={q.tempId}>
                          <div className="inst-lesson-left">
                            <div className="inst-lesson-type-icon"><HelpCircle size={15} /></div>
                            <div>
                              <strong>{q.title}</strong>
                              <small>
                                {q.questions.length} questions · {q.totalMarks} marks · {q.durationMinutes} min
                              </small>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="dash-btn dash-btn-outline dash-btn-sm"
                              onClick={() =>
                                setPreviewItem({
                                  name: q.title,
                                  kind: "quiz",
                                  quiz: q,
                                })
                              }
                            >
                              <Eye size={13} /> Preview
                            </button>
                            <button
                              type="button"
                              className="dash-icon-btn"
                              onClick={() => setQuizDraft({ ...q, editingId: q.tempId })}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="dash-icon-btn danger"
                              onClick={() =>
                                updateCurrentModule((m) => ({
                                  ...m,
                                  quizzes: m.quizzes.filter((item) => item.tempId !== q.tempId),
                                }))
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewItem && (
                  <div style={{ marginTop: 14 }}>
                    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 6 }}>
                      <button
                        type="button"
                        className="dash-btn dash-btn-outline dash-btn-sm"
                        onClick={() => setPreviewItem(null)}
                      >
                        Close Preview
                      </button>
                    </div>
                    <CourseResourcePreview item={previewItem} theme="instructor" />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <div className="dash-modal-actions" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <div>
          {step === "content" && (
            <button
              type="button"
              className="dash-btn dash-btn-outline"
              onClick={() => setStep("details")}
              disabled={submitting}
            >
              ← Course Details
            </button>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="dash-btn dash-btn-outline" onClick={handleClose} disabled={submitting}>
            Cancel
          </button>
          {step === "details" ? (
            <>
              <button
                type="button"
                className="dash-btn dash-btn-outline"
                disabled={submitting || Boolean(uploadState.target)}
                onClick={() => handlePersistCourse("DRAFT")}
              >
                Save Draft
              </button>
              <button
                type="button"
                className="dash-btn dash-btn-primary"
                disabled={submitting || Boolean(uploadState.target)}
                onClick={goToContentStep}
              >
                Next: Add Modules &amp; Content →
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="dash-btn dash-btn-outline"
                disabled={submitting || Boolean(uploadState.target)}
                onClick={() => handlePersistCourse("DRAFT")}
              >
                {submitting ? "Saving..." : "Save as Draft"}
              </button>
              <button
                type="button"
                className="dash-btn dash-btn-primary"
                disabled={submitting || Boolean(uploadState.target)}
                onClick={() => handlePersistCourse("PENDING")}
              >
                <Send size={14} /> {submitting ? "Submitting..." : "Submit for Approval"}
              </button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
