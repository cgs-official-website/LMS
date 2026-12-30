import { useEffect, useState } from "react";
import {
  ClipboardList,
  Plus,
  CalendarDays,
  Users,
  Eye,
  X,
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  Award,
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
  maxMarks: "100",
  dueDate: "",
};

export default function TeacherAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);
  const [selected, setSelected] = useState(null);

  const [submissionData, setSubmissionData] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradingId, setGradingId] = useState(null);

  async function load() {
    const [assignmentRes, classRes] = await Promise.all([
      api.get("/teacher/assignments"),
      api.get("/teacher/classes"),
    ]);

    setAssignments(assignmentRes.data);
    setClasses(classRes.data);

    setForm((previous) => ({
      ...previous,
      teachingId:
        previous.teachingId || classRes.data[0]?.assignmentId || "",
    }));
  }

  useEffect(() => {
    load()
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, []);

  function handleChange(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  function resetForm() {
    setEditingId(null);

    setForm((previous) => ({
      ...emptyForm,
      teachingId: previous.teachingId,
    }));
  }

  async function handleSave(e) {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const body = {
        teachingId: form.teachingId,
        title: form.title.trim(),
        description: form.description.trim(),
        maxMarks: Number(form.maxMarks),
        dueDate: form.dueDate
          ? new Date(form.dueDate).toISOString()
          : null,
      };

      if (editingId) {
        delete body.teachingId;

        await api.put(
          `/teacher/assignments/${editingId}`,
          body
        );
      } else {
        await api.post("/teacher/assignments", body);
      }

      setMessage(
        editingId
          ? "Assignment updated successfully."
          : "Assignment created successfully."
      );

      resetForm();
      await load();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  function startEdit(assignment) {
    const date = assignment.dueDate
      ? new Date(assignment.dueDate)
      : null;

    const localDate = date
      ? new Date(
          date.getTime() - date.getTimezoneOffset() * 60000
        )
          .toISOString()
          .slice(0, 16)
      : "";

    setEditingId(assignment.id);

    setForm({
      teachingId: assignment.teachingId,
      title: assignment.title,
      description: assignment.description,
      maxMarks: String(assignment.maxMarks),
      dueDate: localDate,
    });

    setError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeAssignment(id) {
    if (!window.confirm("Are you sure you want to delete this assignment?")) {
      return;
    }

    try {
      setError("");
      await api.delete(`/teacher/assignments/${id}`);

      setMessage("Assignment deleted successfully.");

      if (editingId === id) resetForm();

      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  async function viewSubmissions(assignment) {
    setSelected(assignment);
    setSubmissionData(null);
    setLoadingSubmissions(true);
    setError("");

    try {
      const { data } = await api.get(
        `/teacher/assignments/${assignment.id}/submissions`
      );

      setSubmissionData(data);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoadingSubmissions(false);
    }
  }

  async function saveGrade(e, submissionId) {
    e.preventDefault();

    const values = Object.fromEntries(
      new FormData(e.currentTarget)
    );

    setGradingId(submissionId);

    try {
      await api.patch(
        `/teacher/submissions/${submissionId}/grade`,
        values
      );

      setMessage("Marks and feedback saved successfully.");

      await viewSubmissions(selected);
      await load();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setGradingId(null);
    }
  }

  function closeSubmissions() {
    setSelected(null);
    setSubmissionData(null);
  }

  const totals = {
    assignments: assignments.length,
    students: assignments.reduce(
      (sum, a) => sum + (a.totalStudents || 0),
      0
    ),
    submitted: assignments.reduce(
      (sum, a) => sum + (a.submissionCount || 0),
      0
    ),
    pending: assignments.reduce(
      (sum, a) => sum + (a.pendingCount || 0),
      0
    ),
  };

  if (loading) {
    return <div className="teacher-content-page">Loading assignments...</div>;
  }

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">STUDENT ASSESSMENT</span>
          <h1>Assignments</h1>
          <p>Create tasks, monitor submissions and evaluate student work.</p>
        </div>

        <div className="content-heading-icon">
          <ClipboardList size={27} />
        </div>
      </div>

      {message && (
        <div className="content-alert success-alert">{message}</div>
      )}

      {error && (
        <div className="content-alert error-alert">{error}</div>
      )}

      <div className="assignment-summary">
        <div className="summary-card">
          <ClipboardList size={23} />
          <div>
            <h3>{totals.assignments}</h3>
            <p>Total assignments</p>
          </div>
        </div>

        <div className="summary-card">
          <Users size={23} />
          <div>
            <h3>{totals.students}</h3>
            <p>Assigned student slots</p>
          </div>
        </div>

        <div className="summary-card">
          <CheckCircle size={23} />
          <div>
            <h3>{totals.submitted}</h3>
            <p>Total submissions</p>
          </div>
        </div>

        <div className="summary-card">
          <Clock size={23} />
          <div>
            <h3>{totals.pending}</h3>
            <p>Pending submissions</p>
          </div>
        </div>
      </div>

      <section className="content-form-card">
        <div className="content-card-heading">
          <div className="content-card-icon">
            <Plus size={21} />
          </div>

          <div>
            <h2>
              {editingId ? "Edit assignment" : "Create a new assignment"}
            </h2>
            <p>Set instructions, marks and submission deadline.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="teacher-content-form">
          <div className="content-field">
            <label>Class and subject</label>

            <select
              name="teachingId"
              value={form.teachingId}
              onChange={handleChange}
              disabled={Boolean(editingId) || classes.length === 0}
              required
            >
              {classes.map((c) => (
                <option key={c.assignmentId} value={c.assignmentId}>
                  {c.subject} - {c.className} {c.section}
                </option>
              ))}
            </select>
          </div>

          <div className="content-field">
            <label>Assignment title</label>

            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Enter assignment title"
              maxLength={200}
              required
            />
          </div>

          <div className="content-field">
            <label>Instructions</label>

            <textarea
              name="description"
              rows="5"
              value={form.description}
              onChange={handleChange}
              placeholder="Explain what students need to complete..."
              required
            />
          </div>

          <div className="content-field">
            <label>Maximum marks</label>

            <input
              type="number"
              name="maxMarks"
              min="1"
              step="any"
              value={form.maxMarks}
              onChange={handleChange}
              required
            />
          </div>

          <div className="content-field">
            <label>
              <CalendarDays size={15} />
              Submission deadline
            </label>

            <input
              type="datetime-local"
              name="dueDate"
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
              {saving ? "Saving..." : editingId ? "Update assignment" : "Create assignment"}
            </button>
          </div>
        </form>
      </section>

      <section className="content-list-section">
        <div className="content-section-heading">
          <div>
            <h2>Your assignments</h2>
            <p>Monitor each assignment and its student progress.</p>
          </div>

          <span className="content-count">
            {assignments.length} assignments
          </span>
        </div>

        {assignments.length === 0 ? (
          <div className="content-empty-state">
            <ClipboardList size={34} />
            <h3>No assignments yet</h3>
            <p>Create your first assignment above.</p>
          </div>
        ) : (
          <div className="content-table-wrapper">
            <table className="teacher-content-table">
              <thead>
                <tr>
                  <th>Assignment</th>
                  <th>Class and subject</th>
                  <th>Deadline</th>
                  <th>Progress</th>
                  <th>Actions</th>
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
                      <small>Maximum marks: {a.maxMarks}</small>
                    </td>

                    <td>
                      {a.subject} - {a.className} {a.section}
                    </td>

                    <td>
                      {a.dueDate
                        ? new Date(a.dueDate).toLocaleString()
                        : "No deadline"}
                    </td>

                    <td>
                      <strong>
                        {a.submissionCount}/{a.totalStudents}
                      </strong>
                      <br />
                      <small>
                        {a.pendingCount} pending · {a.gradedCount} graded
                      </small>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="view-submissions-button"
                        onClick={() => viewSubmissions(a)}
                      >
                        <Eye size={15} /> View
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
                <span className="content-eyebrow">ASSIGNMENT EVALUATION</span>
                <h2>{selected.title}</h2>
                <p>
                  {selected.subject} - {selected.className} {selected.section}
                </p>
              </div>

              <button
                type="button"
                className="modal-close-button"
                onClick={closeSubmissions}
              >
                <X size={21} />
              </button>
            </div>

            {loadingSubmissions ? (
              <div className="content-empty-state">Loading student records...</div>
            ) : submissionData ? (
              <>
                <div className="assignment-summary">
                  <div className="summary-card">
                    <Users size={22} />
                    <div>
                      <h3>{submissionData.statistics.totalStudents}</h3>
                      <p>Total students</p>
                    </div>
                  </div>

                  <div className="summary-card">
                    <CheckCircle size={22} />
                    <div>
                      <h3>{submissionData.statistics.submitted}</h3>
                      <p>Submitted</p>
                    </div>
                  </div>

                  <div className="summary-card">
                    <Clock size={22} />
                    <div>
                      <h3>{submissionData.statistics.pending}</h3>
                      <p>Pending</p>
                    </div>
                  </div>

                  <div className="summary-card">
                    <AlertTriangle size={22} />
                    <div>
                      <h3>{submissionData.statistics.overdue}</h3>
                      <p>Overdue</p>
                    </div>
                  </div>
                </div>

                <div className="content-table-wrapper submission-table-wrapper">
                  <table className="teacher-content-table">
                    <thead>
                      <tr>
                        <th>Roll number</th>
                        <th>Student</th>
                        <th>Status</th>
                        <th>Answer</th>
                        <th>Marks and feedback</th>
                      </tr>
                    </thead>

                    <tbody>
                      {submissionData.students.map((s) => (
                        <tr key={s.studentId}>
                          <td>{s.rollNumber}</td>
                          <td><strong>{s.name}</strong></td>
                          <td>{s.status}</td>
                          <td className="answer-cell">
                            {s.content || "No submission yet"}
                            {s.submittedAt && (
                              <small>
                                <br />
                                {new Date(s.submittedAt).toLocaleString()}
                              </small>
                            )}
                          </td>
                          <td>
                            {s.submissionId ? (
                              <form
                                onSubmit={(e) =>
                                  saveGrade(e, s.submissionId)
                                }
                              >
                                <input
                                  name="marksAwarded"
                                  type="number"
                                  min="0"
                                  max={selected.maxMarks}
                                  step="any"
                                  placeholder={`Marks / ${selected.maxMarks}`}
                                  defaultValue={s.marksAwarded ?? ""}
                                  required
                                />

                                <input
                                  name="feedback"
                                  placeholder="Teacher feedback"
                                  defaultValue={s.feedback ?? ""}
                                />

                                <button
                                  type="submit"
                                  className="view-submissions-button"
                                  disabled={gradingId === s.submissionId}
                                >
                                  {gradingId === s.submissionId
                                    ? "Saving..."
                                    : "Save grade"}
                                </button>
                              </form>
                            ) : (
                              <span>Waiting for submission</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="content-empty-state">
                Unable to load student records.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}