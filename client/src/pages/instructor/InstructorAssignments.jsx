import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Plus, Trash2 } from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  AvatarInitials,
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
  Modal,
} from "../../components/dashboard/DashboardShared";

function InstructorAssignments() {
  const [data, setData] = useState({ courses: [], assignments: [] });
  const [courseFilter, setCourseFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    courseId: "",
    title: "",
    description: "",
    maxMarks: "100",
    dueDate: "",
  });

  const [gradeModal, setGradeModal] = useState({
    open: false,
    submission: null,
    maxMarks: 100,
    marksAwarded: "",
    feedback: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await instructorApi.listAssignments(courseFilter ? { courseId: courseFilter } : {});
      setData(result);
      const approved = (result.courses || []).filter((c) => c.status === "PUBLISHED");
      setForm((prev) => ({
        ...prev,
        courseId:
          approved.some((c) => c.id === prev.courseId)
            ? prev.courseId
            : approved[0]?.id || "",
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load assignments.");
    } finally {
      setLoading(false);
    }
  }, [courseFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleRefresh = () => loadData();
    window.addEventListener("instructor:live-refresh", handleRefresh);
    return () => window.removeEventListener("instructor:live-refresh", handleRefresh);
  }, [loadData]);

  const approvedCourses = (data.courses || []).filter((c) => c.status === "PUBLISHED");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await instructorApi.createAssignment({
        ...form,
        maxMarks: Number(form.maxMarks) || 100,
        dueDate: form.dueDate || null,
      });
      setCreateOpen(false);
      setForm((prev) => ({ ...prev, title: "", description: "", maxMarks: "100", dueDate: "" }));
      showToast("Assignment created successfully.");
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not create assignment.");
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete assignment "${title}" and its submissions?`)) return;
    try {
      await instructorApi.deleteAssignment(id);
      showToast("Assignment deleted.");
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete assignment.");
    }
  };

  const handleGrade = async (e) => {
    e.preventDefault();
    try {
      await instructorApi.gradeSubmission(gradeModal.submission.id, {
        marksAwarded: Number(gradeModal.marksAwarded),
        feedback: gradeModal.feedback,
      });
      setGradeModal({ open: false, submission: null, maxMarks: 100, marksAwarded: "", feedback: "" });
      showToast("Submission evaluated and learner notified.");
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save grade.");
    }
  };

  if (loading) return <LoadingState label="Loading assignments & submissions..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      {toast && <div className="dash-alert success">{toast}</div>}

      <div className="dash-page-header">
        <div>
          <h1>Assignments & Evaluation</h1>
          <p>Create practical tasks, review learner submissions, and provide marks & feedback.</p>
        </div>
        <button
          type="button"
          className="dash-btn dash-btn-accent"
          onClick={() => setCreateOpen(true)}
          disabled={approvedCourses.length === 0}
          title={
            approvedCourses.length === 0
              ? "At least one approved course is required to create assignments."
              : "Create Assignment"
          }
        >
          <Plus size={16} /> Create Assignment
        </button>
      </div>

      <div className="dash-toolbar">
        <select
          className="dash-select"
          style={{ width: 260 }}
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">All Courses</option>
          {data.courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <span className="dash-badge badge-info">{data.assignments.length} Assignments</span>
      </div>

      {data.assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments yet"
          description="Create assignments so enrolled learners can apply what they learn and receive your feedback."
          action={
            approvedCourses.length > 0 && (
              <button type="button" className="dash-btn dash-btn-primary" onClick={() => setCreateOpen(true)}>
                <Plus size={15} /> Create First Assignment
              </button>
            )
          }
        />
      ) : (
        data.assignments.map((a) => (
          <div className="dash-card" key={a.id} style={{ marginBottom: 18 }}>
            <div className="dash-card-header">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                  <span className="dash-pill accent">{a.course.title}</span>
                  <span className="dash-pill">Max {a.maxMarks} marks</span>
                  {a.dueDate && <span className="dash-pill">Due {formatDate(a.dueDate)}</span>}
                </div>
                <h3 style={{ fontSize: 17 }}>{a.title}</h3>
                <p style={{ fontSize: 13, color: "#526078", marginTop: 4 }}>{a.description}</p>
              </div>
              <button
                type="button"
                className="dash-icon-btn danger"
                onClick={() => handleDelete(a.id, a.title)}
                title="Delete Assignment"
              >
                <Trash2 size={15} />
              </button>
            </div>

            {a.submissions.length === 0 ? (
              <p style={{ fontSize: 13, color: "#8492A6", margin: 0 }}>No learner submissions yet.</p>
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Learner</th>
                      <th>Submission</th>
                      <th>Submitted</th>
                      <th>Score</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.submissions.map((sub) => (
                      <tr key={sub.id}>
                        <td>
                          <div className="dash-user-cell">
                            <AvatarInitials name={sub.learner.name} size={32} />
                            <div>
                              <strong>{sub.learner.name}</strong>
                              <small>{sub.learner.email}</small>
                            </div>
                          </div>
                        </td>
                        <td style={{ maxWidth: 280 }}>
                          <div style={{ fontSize: 12.5, color: "#2B3750", lineHeight: 1.5 }}>
                            {sub.content.slice(0, 140)}
                            {sub.content.length > 140 ? "…" : ""}
                          </div>
                          {sub.attachmentUrl && (
                            <a
                              href={sub.attachmentUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: 11.5, color: "#C23E73", fontWeight: 600 }}
                            >
                              View Attachment ↗
                            </a>
                          )}
                        </td>
                        <td>{formatDate(sub.submittedAt)}</td>
                        <td>
                          {sub.marksAwarded !== null ? (
                            <span className="dash-badge badge-success">
                              <CheckCircle2 size={12} /> {sub.marksAwarded}/{a.maxMarks}
                            </span>
                          ) : (
                            <span className="dash-badge badge-warning">Pending</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="dash-btn dash-btn-outline dash-btn-sm"
                            onClick={() =>
                              setGradeModal({
                                open: true,
                                submission: sub,
                                maxMarks: a.maxMarks,
                                marksAwarded: sub.marksAwarded !== null ? String(sub.marksAwarded) : "",
                                feedback: sub.feedback || "",
                              })
                            }
                          >
                            {sub.marksAwarded !== null ? "Edit Grade" : "Evaluate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Assignment"
        subtitle="Set instructions, max marks, and an optional deadline."
      >
        <form onSubmit={handleCreate}>
          <div className="dash-field">
            <label>Approved Course *</label>
            <select
              className="dash-select"
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              required
            >
              {approvedCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="dash-field">
            <label>Assignment Title *</label>
            <input
              className="dash-input"
              placeholder="e.g., Build a Responsive Portfolio Page"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="dash-field">
            <label>Instructions *</label>
            <textarea
              className="dash-textarea"
              placeholder="Explain the task deliverables clearly..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
                value={form.maxMarks}
                onChange={(e) => setForm({ ...form, maxMarks: e.target.value })}
              />
            </div>
            <div className="dash-field">
              <label>Due Date (optional)</label>
              <input
                type="date"
                className="dash-input"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
          </div>
          <div className="dash-modal-actions">
            <button type="button" className="dash-btn dash-btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary">
              Create Assignment
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={gradeModal.open}
        onClose={() => setGradeModal({ ...gradeModal, open: false })}
        title="Evaluate Submission"
        subtitle={gradeModal.submission ? `Learner: ${gradeModal.submission.learner.name}` : ""}
      >
        {gradeModal.submission && (
          <form onSubmit={handleGrade}>
            <div
              style={{
                background: "#F8FAFD",
                border: "1px solid #EAEEF6",
                borderRadius: 10,
                padding: 14,
                fontSize: 13,
                color: "#2B3750",
                marginBottom: 16,
                whiteSpace: "pre-wrap",
              }}
            >
              {gradeModal.submission.content}
            </div>
            <div className="dash-field">
              <label>Marks (out of {gradeModal.maxMarks}) *</label>
              <input
                type="number"
                min="0"
                max={gradeModal.maxMarks}
                step="0.5"
                className="dash-input"
                value={gradeModal.marksAwarded}
                onChange={(e) => setGradeModal({ ...gradeModal, marksAwarded: e.target.value })}
                required
              />
            </div>
            <div className="dash-field">
              <label>Feedback</label>
              <textarea
                className="dash-textarea"
                placeholder="Write constructive feedback for the learner..."
                value={gradeModal.feedback}
                onChange={(e) => setGradeModal({ ...gradeModal, feedback: e.target.value })}
              />
            </div>
            <div className="dash-modal-actions">
              <button
                type="button"
                className="dash-btn dash-btn-outline"
                onClick={() => setGradeModal({ ...gradeModal, open: false })}
              >
                Cancel
              </button>
              <button type="submit" className="dash-btn dash-btn-primary">
                Save Evaluation
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default InstructorAssignments;
