import { useEffect, useMemo, useState } from "react";

import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Search,
  FileText,
  Video,
  Users,
  CheckCircle2,
  X,
  Eye,
  EyeOff,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/teacher/lesson-management.css";

const emptyForm = {
  teachingId: "",
  title: "",
  chapter: "",
  content: "",
  resourceUrl: "",
  videoUrl: "",
  isPublished: true,
};

function getError(error) {
  return (
    error.response?.data?.message ||
    "Something went wrong. Please try again."
  );
}

export default function TeacherLessonsPage() {
  const [lessons, setLessons] = useState([]);
  const [classes, setClasses] = useState([]);

  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [lessonResponse, classResponse] =
        await Promise.all([
          api.get("/teacher/lessons"),
          api.get("/teacher/classes"),
        ]);

      setLessons(lessonResponse.data);
      setClasses(classResponse.data);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredLessons = useMemo(() => {
    return lessons.filter((lesson) => {
      const searchMatch = [
        lesson.title,
        lesson.chapter,
        lesson.subject,
        lesson.className,
        lesson.section,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const classMatch =
        classFilter === "ALL" ||
        lesson.teachingId === classFilter;

      const statusMatch =
        statusFilter === "ALL" ||
        (statusFilter === "PUBLISHED" &&
          lesson.isPublished) ||
        (statusFilter === "DRAFT" &&
          !lesson.isPublished);

      return searchMatch && classMatch && statusMatch;
    });
  }, [lessons, search, classFilter, statusFilter]);

  const publishedCount = lessons.filter(
    (lesson) => lesson.isPublished
  ).length;

  const draftCount = lessons.length - publishedCount;

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function openCreateForm() {
    setEditingId(null);

    setForm({
      ...emptyForm,
      teachingId: classes[0]?.assignmentId || "",
    });

    setShowForm(true);
    setError("");
    setMessage("");
  }

  function openEditForm(lesson) {
    setEditingId(lesson.id);

    setForm({
      teachingId: lesson.teachingId,
      title: lesson.title,
      chapter: lesson.chapter || "",
      content: lesson.content,
      resourceUrl: lesson.resourceUrl || "",
      videoUrl: lesson.videoUrl || "",
      isPublished: lesson.isPublished,
    });

    setShowForm(true);
    setError("");
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editingId) {
        await api.put(
          `/teacher/lessons/${editingId}`,
          form
        );

        setMessage("Lesson updated successfully.");
      } else {
        await api.post("/teacher/lessons", form);

        setMessage(
          form.isPublished
            ? "Lesson published successfully."
            : "Lesson saved as draft."
        );
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteLesson(lesson) {
    const confirmed = window.confirm(
      `Delete "${lesson.title}"? Student completion records for this lesson will also be deleted.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await api.delete(`/teacher/lessons/${lesson.id}`);

      setMessage("Lesson deleted successfully.");

      await loadData();
    } catch (err) {
      setError(getError(err));
    }
  }

  return (
    <div className="lesson-management-page">

      {/* HEADER */}

      <div className="lesson-page-header">
        <div>
          <span className="lesson-eyebrow">
            TEACHING MATERIALS
          </span>

          <h1>Lessons</h1>

          <p>
            Create, organize and share learning materials
            with your students.
          </p>
        </div>

        <button
          className="lesson-add-button"
          onClick={openCreateForm}
          disabled={classes.length === 0}
        >
          <Plus size={18} />
          Create lesson
        </button>
      </div>

      {/* ALERTS */}

      {message && (
        <div className="lesson-alert lesson-success">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {error && (
        <div className="lesson-alert lesson-error">
          {error}
        </div>
      )}

      {/* STATISTICS */}

      <div className="lesson-stats-grid">

        <div className="lesson-stat-card">
          <div className="lesson-stat-icon purple">
            <BookOpen size={22} />
          </div>

          <div>
            <span>Total lessons</span>
            <h2>{lessons.length}</h2>
          </div>
        </div>

        <div className="lesson-stat-card">
          <div className="lesson-stat-icon green">
            <Eye size={22} />
          </div>

          <div>
            <span>Published</span>
            <h2>{publishedCount}</h2>
          </div>
        </div>

        <div className="lesson-stat-card">
          <div className="lesson-stat-icon orange">
            <EyeOff size={22} />
          </div>

          <div>
            <span>Drafts</span>
            <h2>{draftCount}</h2>
          </div>
        </div>

        <div className="lesson-stat-card">
          <div className="lesson-stat-icon blue">
            <Users size={22} />
          </div>

          <div>
            <span>Assigned classes</span>
            <h2>{classes.length}</h2>
          </div>
        </div>

      </div>

      {/* CREATE / EDIT FORM */}

      {showForm && (
        <section className="lesson-form-card">

          <div className="lesson-form-heading">
            <div>
              <h2>
                {editingId ? "Edit lesson" : "Create lesson"}
              </h2>

              <p>
                Add the lesson details and learning materials.
              </p>
            </div>

            <button
              type="button"
              className="lesson-close-button"
              onClick={() => setShowForm(false)}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="lesson-form-grid">

              <div className="lesson-field full">
                <label>Class and subject</label>

                <select
                  name="teachingId"
                  value={form.teachingId}
                  onChange={updateField}
                  required
                  disabled={!!editingId}
                >
                  <option value="">Select class</option>

                  {classes.map((item) => (
                    <option
                      key={item.assignmentId}
                      value={item.assignmentId}
                    >
                      {item.subject} - {item.className}{" "}
                      {item.section}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lesson-field">
                <label>Lesson title</label>

                <input
                  name="title"
                  value={form.title}
                  onChange={updateField}
                  placeholder="Example: Introduction to DBMS"
                  required
                />
              </div>

              <div className="lesson-field">
                <label>Chapter / Topic</label>

                <input
                  name="chapter"
                  value={form.chapter}
                  onChange={updateField}
                  placeholder="Example: Chapter 1"
                />
              </div>

              <div className="lesson-field full">
                <label>Lesson content</label>

                <textarea
                  name="content"
                  value={form.content}
                  onChange={updateField}
                  rows={8}
                  placeholder="Write your lesson explanation here..."
                  required
                />
              </div>

              <div className="lesson-field">
                <label>
                  <FileText size={15} />
                  Document URL (PDF / Notes)
                </label>

                <input
                  type="url"
                  name="resourceUrl"
                  value={form.resourceUrl}
                  onChange={updateField}
                  placeholder="https://example.com/notes.pdf"
                />
              </div>

              <div className="lesson-field">
                <label>
                  <Video size={15} />
                  Video URL
                </label>

                <input
                  type="url"
                  name="videoUrl"
                  value={form.videoUrl}
                  onChange={updateField}
                  placeholder="https://example.com/video"
                />
              </div>

            </div>

            <label className="lesson-publish-option">
              <input
                type="checkbox"
                name="isPublished"
                checked={form.isPublished}
                onChange={updateField}
              />

              <span>
                <strong>Publish lesson</strong>
                <small>
                  Published lessons become visible to students.
                  Unchecked lessons remain drafts.
                </small>
              </span>
            </label>

            <div className="lesson-form-actions">

              <button
                type="button"
                className="lesson-cancel-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="lesson-save-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update lesson"
                    : form.isPublished
                      ? "Publish lesson"
                      : "Save draft"}
              </button>

            </div>

          </form>
        </section>
      )}

      {/* LESSON LIST */}

      <section className="lesson-library">

        <div className="lesson-library-heading">
          <div>
            <h2>Your lesson library</h2>
            <p>Manage your learning materials.</p>
          </div>

          <span className="lesson-total">
            {filteredLessons.length} lessons
          </span>
        </div>

        {/* FILTERS */}

        <div className="lesson-filters">

          <div className="lesson-search">
            <Search size={18} />

            <input
              placeholder="Search lessons, subjects or chapters..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            value={classFilter}
            onChange={(event) =>
              setClassFilter(event.target.value)
            }
          >
            <option value="ALL">All classes</option>

            {classes.map((item) => (
              <option
                key={item.assignmentId}
                value={item.assignmentId}
              >
                {item.subject} - {item.className} {item.section}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
          >
            <option value="ALL">All statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Drafts</option>
          </select>

        </div>

        {loading ? (
          <div className="lesson-empty">
            Loading lessons...
          </div>
        ) : filteredLessons.length === 0 ? (
          <div className="lesson-empty">
            <BookOpen size={36} />

            <h3>No lessons found</h3>

            <p>
              Create a lesson or change your search filters.
            </p>
          </div>
        ) : (

          <div className="lesson-card-grid">

            {filteredLessons.map((lesson) => (
              <article
                className="managed-lesson-card"
                key={lesson.id}
              >

                <div className="managed-lesson-top">
                  <div className="managed-lesson-icon">
                    <BookOpen size={23} />
                  </div>

                  <span
                    className={
                      lesson.isPublished
                        ? "lesson-badge published"
                        : "lesson-badge draft"
                    }
                  >
                    {lesson.isPublished
                      ? "Published"
                      : "Draft"}
                  </span>
                </div>

                <div className="managed-lesson-info">

                  <span className="managed-chapter">
                    {lesson.chapter || "General lesson"}
                  </span>

                  <h3>{lesson.title}</h3>

                  <p>
                    {lesson.subject} · {lesson.className}{" "}
                    {lesson.section}
                  </p>

                </div>

                <div className="managed-lesson-meta">

                  <span>
                    <Users size={15} />
                    {lesson.studentCount} students
                  </span>

                  <span>
                    <CheckCircle2 size={15} />
                    {lesson.completedCount} completed
                  </span>

                </div>

                <div className="managed-lesson-links">

                  {lesson.resourceUrl && (
                    <a
                      href={lesson.resourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <FileText size={15} />
                      Notes
                    </a>
                  )}

                  {lesson.videoUrl && (
                    <a
                      href={lesson.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Video size={15} />
                      Video
                    </a>
                  )}

                </div>

                <div className="managed-lesson-actions">

                  <button
                    type="button"
                    onClick={() => openEditForm(lesson)}
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    className="lesson-delete-action"
                    onClick={() => deleteLesson(lesson)}
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>

                </div>

              </article>
            ))}

          </div>
        )}

      </section>
    </div>
  );
}