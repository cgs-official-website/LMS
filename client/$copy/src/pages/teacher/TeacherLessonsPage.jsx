import { useEffect, useState } from "react";
import { BookOpen, Plus, Trash2, Clock, Layers } from "lucide-react";
import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

function errMsg(err) {
  return err.response?.data?.message || "Something went wrong";
}

export default function TeacherLessonsPage() {
  const [lessons, setLessons] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState({
    teachingId: "",
    title: "",
    content: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const [lessonRes, classRes] = await Promise.all([
      api.get("/teacher/lessons"),
      api.get("/teacher/classes"),
    ]);

    setLessons(lessonRes.data);
    setClasses(classRes.data);

    setForm((f) => ({
      ...f,
      teachingId: f.teachingId || classRes.data[0]?.assignmentId || "",
    }));
  }

  useEffect(() => {
    load().catch((err) => setError(errMsg(err)));
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleCreate(e) {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      await api.post("/teacher/lessons", form);

      setMessage("Lesson created successfully!");
      setForm((f) => ({
        ...f,
        title: "",
        content: "",
      }));

      await load();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this lesson?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.delete(`/teacher/lessons/${id}`);

      setMessage("Lesson deleted successfully!");
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">TEACHING MATERIALS</span>
          <h1>Lessons</h1>
          <p>Create and manage learning materials for your classes.</p>
        </div>

        <div className="content-heading-icon">
          <BookOpen size={27} />
        </div>
      </div>

      {message && (
        <div className="content-alert success-alert">{message}</div>
      )}

      {error && (
        <div className="content-alert error-alert">{error}</div>
      )}

      <section className="content-form-card">
        <div className="content-card-heading">
          <div className="content-card-icon">
            <Plus size={21} />
          </div>

          <div>
            <h2>Create a new lesson</h2>
            <p>Share learning materials with your students.</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="teacher-content-form">
          <div className="content-field">
            <label htmlFor="lesson-teachingId">
              Class and subject
            </label>

            <select
              id="lesson-teachingId"
              name="teachingId"
              value={form.teachingId}
              onChange={handleChange}
              required
              disabled={classes.length === 0}
            >
              {classes.length === 0 && (
                <option value="">No classes assigned</option>
              )}

              {classes.map((c) => (
                <option key={c.assignmentId} value={c.assignmentId}>
                  {c.subject} - {c.className} {c.section}
                </option>
              ))}
            </select>
          </div>

          <div className="content-field">
            <label htmlFor="lesson-title">Lesson title</label>

            <input
              id="lesson-title"
              name="title"
              type="text"
              placeholder="Enter lesson title"
              value={form.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="content-field">
            <label htmlFor="lesson-content">Lesson content</label>

            <textarea
              id="lesson-content"
              name="content"
              rows="6"
              placeholder="Write your lesson content here..."
              value={form.content}
              onChange={handleChange}
              required
            />
          </div>

          <div className="content-form-actions">
            <button
              type="submit"
              className="content-primary-button"
              disabled={saving || classes.length === 0}
            >
              <Plus size={18} />
              {saving ? "Creating..." : "Create lesson"}
            </button>
          </div>
        </form>
      </section>

      <section className="content-list-section">
        <div className="content-section-heading">
          <div>
            <h2>Your lessons</h2>
            <p>Manage the lessons you have published.</p>
          </div>

          <span className="content-count">
            {lessons.length} {lessons.length === 1 ? "Lesson" : "Lessons"}
          </span>
        </div>

        {lessons.length === 0 ? (
          <div className="content-empty-state">
            <BookOpen size={34} />
            <h3>No lessons yet</h3>
            <p>Your created lessons will appear here.</p>
          </div>
        ) : (
          <div className="lesson-grid">
            {lessons.map((lesson) => (
              <article className="lesson-card" key={lesson.id}>
                <div className="lesson-card-top">
                  <div className="lesson-card-icon">
                    <BookOpen size={22} />
                  </div>

                  <button
                    type="button"
                    className="content-delete-button"
                    onClick={() => handleDelete(lesson.id)}
                    title="Delete lesson"
                    aria-label={`Delete ${lesson.title}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <h3>{lesson.title}</h3>

                <div className="lesson-card-details">
                  <span>
                    <Layers size={15} />
                    {lesson.subject} - {lesson.className} {lesson.section}
                  </span>

                  <span>
                    <Clock size={15} />
                    {new Date(lesson.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="lesson-card-footer">
                  <span>Published lesson</span>
                  <span className="lesson-status">Available</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}