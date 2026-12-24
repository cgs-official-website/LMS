import { useEffect, useState } from "react";
import {
  ClipboardList,
  Plus,
  CalendarDays,
  Users,
  Eye,
  X,
  FileText,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

function errMsg(err) {
  return err.response?.data?.message || "Something went wrong";
}

const emptyForm = {
  teachingId: "",
  title: "",
  description: "",
  maxMarks: "",
  dueDate: "",
};

export default function TeacherAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [selected, setSelected] = useState(null);
  const [submissions, setSubmissions] = useState([]);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  async function load() {
    const [assignmentRes, classRes] = await Promise.all([
      api.get("/teacher/assignments"),
      api.get("/teacher/classes"),
    ]);

    setAssignments(assignmentRes.data);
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

  function resetForm() {
    setEditingId(null);
    setForm((f) => ({ ...emptyForm, teachingId: f.teachingId }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    const body = {
      teachingId: form.teachingId,
      title: form.title,
      description: form.description,
      maxMarks: form.maxMarks || undefined,
      dueDate: form.dueDate
        ? new Date(form.dueDate).toISOString()
        : undefined,
    };

    try {
      if (editingId) {
        await api.put(`/teacher/assignments/${editingId}`, body);
      } else {
        await api.post("/teacher/assignments", body);
      }

      setMessage("Assignment saved!");
      resetForm();
      await load();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  function startEdit(a) {
    const d = a.dueDate ? new Date(a.dueDate) : null;
    const local = d
      ? new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      : "";

    setMessage("");
    setError("");
    setEditingId(a.id);
    setForm((f) => ({
      teachingId: a.teachingId || f.teachingId,
      title: a.title,
      description: a.description || "",
      maxMarks: a.maxMarks ?? "",
      dueDate: local,
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeAssignment(id) {
    if (!window.confirm("Delete this assignment?")) return;

    setMessage("");
    setError("");

    try {
      await api.delete(`/teacher/assignments/${id}`);
      if (id === editingId) resetForm();
      await load();
    } catch (err) {
      setError(errMsg(err));
      window.alert(errMsg(err));
    }
  }

  async function viewSubmissions(assignment) {
    setError("");
    setSelected(assignment);
    setSubmissions([]);
    setLoadingSubmissions(true);

    try {
      const { data } = await api.get(
        `/teacher/assignments/${assignment.id}/submissions`
      );
      setSubmissions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoadingSubmissions(false);
    }
  }

  async function saveGrade(e, submissionId) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));

    try {
      await api.patch(`/teacher/submissions/${submissionId}/grade`, values);
      window.alert("Marks saved");
    } catch (err) {
      window.alert(errMsg(err));
    }
  }

  function closeSubmissions() {
    setSelected(null);
    setSubmissions([]);
  }

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">STUDENT ASSESSMENT</span>
          <h1>Assignments</h1>
          <p>Create assignments and monitor student submissions.</p>
        </div>

        <div className="content-heading-icon">
          <ClipboardList size={27} />
        </div>
      </div>

      {message && (
        <div className="content-alert success-alert">{message}</div>
      )}

      {error && <div className="content-alert error-alert">{error}</div>}

      <section className="content-form-card">
        <div className="content-card-heading">
          <div className="content-card-icon">
            <Plus size={21} />
          </div>

          <div>
            <h2>
              {editingId ? "Edit assignment" : "Create a new assignment"}
            </h2>
            <p>Give your students a task to complete.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="teacher-content-form">
          <div className="content-field">
            <label htmlFor="assignment-teachingId">Class and subject</label>

            <select
              id="assignment-teachingId"
              name="teachingId"
              value={form.teachingId}
              onChange={handleChange}
              required
              disabled={classes.length === 0 || editingId !== null}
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
            <label htmlFor="assignment-title">Assignment title</label>

            <input
              id="assignment-title"
              name="title"
              type="text"
              placeholder="Enter assignment title"
              value={form.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="content-field">
            <label htmlFor="assignment-description">
              Description and instructions
            </label>

            <textarea
              id="assignment-description"
              name="description"
              rows="5"
              placeholder="Explain what students need to complete..."
              value={form.description}
              onChange={handleChange}
              required
            />
          </div>

          <div className="content-field">
            <label htmlFor="assignment-maxMarks">Maximum marks</label>

            <input
              id="assignment-maxMarks"
              name="maxMarks"
              type="number"
              min="1"
              placeholder="Enter maximum marks"
              value={form.maxMarks}
              onChange={handleChange}
            />
          </div>

          <div className="content-field">
            <label htmlFor="assignment-dueDate">
              <CalendarDays size={15} />
              Due date (optional)
            </label>

            <input
              id="assignment-dueDate"
              name="dueDate"
              type="datetime-local"
              value={form.dueDate}
              onChange={handleChange}
            />
          </div>

          <div className="content-form-actions">
            {editingId && (
              <button
                type="button"
                className="view-submissions-button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              className="content-primary-button"
              disabled={saving || classes.length === 0}
            >
              <Plus size={18} />
              {saving
                ? "Saving..."
                : editingId
                ? "Update assignment"
                : "Create assignment"}
            </button>
          </div>
        </form>
      </section>

      <section className="content-list-section">
        <div className="content-section-heading">
          <div>
            <h2>Your assignments</h2>
            <p>Track assignments and student submissions.</p>
          </div>

          <span className="content-count">
            {assignments.length}{" "}
            {assignments.length === 1 ? "Assignment" : "Assignments"}
          </span>
        </div>

        {assignments.length === 0 ? (
          <div className="content-empty-state">
            <ClipboardList size={34} />
            <h3>No assignments yet</h3>
            <p>Your created assignments will appear here.</p>
          </div>
        ) : (
          <div className="content-table-wrapper">
            <table className="teacher-content-table">
              <thead>
                <tr>
                  <th>Assignment</th>
                  <th>Class and subject</th>
                  <th>Due date</th>
                  <th>Submissions</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="table-title-cell">
                        <div className="table-item-icon">
                          <FileText size={18} />
                        </div>
                        <strong>{a.title}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="table-class">
                        {a.subject} - {a.className} {a.section}
                      </span>
                    </td>

                    <td>
                      {a.dueDate ? (
                        <span className="due-date">
                          <CalendarDays size={14} />
                          {new Date(a.dueDate).toLocaleString()}
                        </span>
                      ) : (
                        <span className="no-due-date">No due date</span>
                      )}
                    </td>

                    <td>
                      <span className="submission-count">
                        <Users size={15} />
                        {a.submissionCount}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="view-submissions-button"
                        onClick={() => viewSubmissions(a)}
                      >
                        <Eye size={15} />
                        View
                      </button>{" "}
                      <button
                        type="button"
                        className="view-submissions-button"
                        onClick={() => startEdit(a)}
                      >
                        Edit
                      </button>{" "}
                      <button
                        type="button"
                        className="view-submissions-button"
                        onClick={() => removeAssignment(a.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div className="submission-modal-overlay" onClick={closeSubmissions}>
          <div
            className="submission-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="submission-modal-header">
              <div>
                <span className="content-eyebrow">STUDENT RESPONSES</span>
                <h2>{selected.title}</h2>
                <p>
                  {selected.subject} - {selected.className} {selected.section}
                </p>
              </div>

              <button
                type="button"
                className="modal-close-button"
                onClick={closeSubmissions}
                aria-label="Close submissions"
              >
                <X size={21} />
              </button>
            </div>

            {loadingSubmissions ? (
              <div className="content-empty-state">
                Loading submissions...
              </div>
            ) : submissions.length === 0 ? (
              <div className="content-empty-state">
                <Users size={32} />
                <h3>No submissions yet</h3>
                <p>Student responses will appear here.</p>
              </div>
            ) : (
              <div className="content-table-wrapper submission-table-wrapper">
                <table className="teacher-content-table">
                  <thead>
                    <tr>
                      <th>Roll number</th>
                      <th>Student name</th>
                      <th>Answer</th>
                      <th>Submitted</th>
                      <th>Marks and feedback</th>
                    </tr>
                  </thead>

                  <tbody>
                    {submissions.map((s) => (
                      <tr key={s.submissionId}>
                        <td>{s.rollNumber}</td>
                        <td>
                          <strong>{s.name}</strong>
                        </td>
                        <td className="answer-cell">{s.content}</td>
                        <td>{new Date(s.submittedAt).toLocaleString()}</td>
                        <td>
                          <form
                            onSubmit={(e) => saveGrade(e, s.submissionId)}
                          >
                            <input
                              name="marksAwarded"
                              type="number"
                              min="0"
                              step="any"
                              max={selected.maxMarks}
                              placeholder={`Marks / ${selected.maxMarks ?? ""}`}
                              defaultValue={s.marksAwarded ?? ""}
                              required
                            />
                            <input
                              name="feedback"
                              placeholder="Feedback"
                              defaultValue={s.feedback ?? ""}
                            />
                            <button
                              type="submit"
                              className="view-submissions-button"
                            >
                              Save
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}