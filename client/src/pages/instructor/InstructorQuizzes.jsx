import React, { useCallback, useEffect, useState } from "react";
import { HelpCircle, Plus, Trash2 } from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
} from "../../components/dashboard/DashboardShared";

function InstructorQuizzes() {
  const [data, setData] = useState({ courses: [], quizzes: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [quizForm, setQuizForm] = useState({
    courseId: "",
    title: "",
    description: "",
    durationMinutes: "15",
    passingPercent: "60",
  });

  const [qModal, setQModal] = useState({
    open: false,
    quizId: null,
    question: "",
    opt1: "",
    opt2: "",
    opt3: "",
    opt4: "",
    correctIndex: "0",
    marks: "1",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await instructorApi.listQuizzes();
      setData(result);
      const approved = (result.courses || []).filter((c) => c.status === "PUBLISHED");
      setQuizForm((prev) => ({
        ...prev,
        courseId:
          approved.some((c) => c.id === prev.courseId)
            ? prev.courseId
            : approved[0]?.id || "",
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load quizzes.");
    } finally {
      setLoading(false);
    }
  }, []);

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

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    try {
      await instructorApi.createQuiz({
        ...quizForm,
        durationMinutes: Number(quizForm.durationMinutes) || 15,
        passingPercent: Number(quizForm.passingPercent) || 60,
      });
      setCreateOpen(false);
      setQuizForm((prev) => ({ ...prev, title: "", description: "" }));
      showToast("Quiz created. Now add questions!");
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not create quiz.");
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    const rawOpts = [qModal.opt1, qModal.opt2, qModal.opt3, qModal.opt4];
    const options = rawOpts.map((o) => o.trim()).filter(Boolean);
    const chosen = rawOpts[Number(qModal.correctIndex)]?.trim();
    if (!chosen || !options.includes(chosen)) {
      alert("Select a valid non-empty option as the correct answer.");
      return;
    }
    try {
      await instructorApi.addQuizQuestion(qModal.quizId, {
        question: qModal.question,
        options,
        correctAnswer: chosen,
        marks: Number(qModal.marks) || 1,
      });
      setQModal({
        open: false,
        quizId: null,
        question: "",
        opt1: "",
        opt2: "",
        opt3: "",
        opt4: "",
        correctIndex: "0",
        marks: "1",
      });
      showToast("Question added to quiz.");
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not add question.");
    }
  };

  const handleDeleteQuiz = async (id, title) => {
    if (!window.confirm(`Delete quiz "${title}"?`)) return;
    try {
      await instructorApi.deleteQuiz(id);
      showToast("Quiz deleted.");
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete quiz.");
    }
  };

  const handleDeleteQuestion = async (id) => {
    try {
      await instructorApi.deleteQuizQuestion(id);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to remove question.");
    }
  };

  if (loading) return <LoadingState label="Loading quiz manager..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      {toast && <div className="dash-alert success">{toast}</div>}

      <div className="dash-page-header">
        <div>
          <h1>Quiz Management</h1>
          <p>Build multiple-choice assessments with automatic scoring for your learners.</p>
        </div>
        <button
          type="button"
          className="dash-btn dash-btn-accent"
          onClick={() => setCreateOpen(true)}
          disabled={approvedCourses.length === 0}
          title={
            approvedCourses.length === 0
              ? "At least one approved course is required to create quizzes."
              : "Create Quiz"
          }
        >
          <Plus size={16} /> Create Quiz
        </button>
      </div>

      {data.quizzes.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No quizzes yet"
          description="Add quizzes to test learner comprehension and track pass rates."
          action={
            approvedCourses.length > 0 && (
              <button type="button" className="dash-btn dash-btn-primary" onClick={() => setCreateOpen(true)}>
                <Plus size={15} /> Create First Quiz
              </button>
            )
          }
        />
      ) : (
        data.quizzes.map((quiz) => (
          <div className="dash-card" key={quiz.id} style={{ marginBottom: 18 }}>
            <div className="dash-card-header">
              <div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                  <span className="dash-pill accent">{quiz.course.title}</span>
                  <span className="dash-pill">{quiz.durationMinutes} min</span>
                  <span className="dash-pill">Pass {quiz.passingPercent}%</span>
                  <span className="dash-pill">{quiz._count.attempts} attempts</span>
                </div>
                <h3 style={{ fontSize: 17 }}>{quiz.title}</h3>
                {quiz.description && <p style={{ fontSize: 13 }}>{quiz.description}</p>}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="dash-btn dash-btn-primary dash-btn-sm"
                  onClick={() => setQModal({ ...qModal, open: true, quizId: quiz.id })}
                >
                  <Plus size={13} /> Add Question
                </button>
                <button
                  type="button"
                  className="dash-icon-btn danger"
                  onClick={() => handleDeleteQuiz(quiz.id, quiz.title)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            {quiz.questions.length === 0 ? (
              <p style={{ color: "#8492A6", fontSize: 13, margin: 0 }}>
                No questions yet. Add multiple-choice questions to make this quiz ready for learners.
              </p>
            ) : (
              quiz.questions.map((q, idx) => (
                <div className="inst-lesson-row" key={q.id}>
                  <div style={{ flex: 1 }}>
                    <strong style={{ fontSize: 13.5, color: "#1D356D" }}>
                      {idx + 1}. {q.question}{" "}
                      <small style={{ color: "#748096", fontWeight: 500 }}>({q.marks} mk)</small>
                    </strong>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                      {q.options.map((opt) => (
                        <span
                          key={opt}
                          className={`dash-badge ${opt === q.correctAnswer ? "badge-success" : "badge-neutral"}`}
                        >
                          {opt}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="dash-icon-btn danger"
                    onClick={() => handleDeleteQuestion(q.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        ))
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Quiz">
        <form onSubmit={handleCreateQuiz}>
          <div className="dash-field">
            <label>Approved Course *</label>
            <select
              className="dash-select"
              value={quizForm.courseId}
              onChange={(e) => setQuizForm({ ...quizForm, courseId: e.target.value })}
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
            <label>Quiz Title *</label>
            <input
              className="dash-input"
              placeholder="e.g., Module 1 Knowledge Check"
              value={quizForm.title}
              onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
              required
            />
          </div>
          <div className="dash-field">
            <label>Description</label>
            <textarea
              className="dash-textarea"
              placeholder="Brief instructions for learners..."
              value={quizForm.description}
              onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
            />
          </div>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label>Duration (Minutes)</label>
              <input
                type="number"
                min="1"
                className="dash-input"
                value={quizForm.durationMinutes}
                onChange={(e) => setQuizForm({ ...quizForm, durationMinutes: e.target.value })}
              />
            </div>
            <div className="dash-field">
              <label>Passing Score (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                className="dash-input"
                value={quizForm.passingPercent}
                onChange={(e) => setQuizForm({ ...quizForm, passingPercent: e.target.value })}
              />
            </div>
          </div>
          <div className="dash-modal-actions">
            <button type="button" className="dash-btn dash-btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary">
              Create Quiz
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={qModal.open} onClose={() => setQModal({ ...qModal, open: false })} title="Add MCQ Question" width={600}>
        <form onSubmit={handleAddQuestion}>
          <div className="dash-field">
            <label>Question *</label>
            <input
              className="dash-input"
              placeholder="Enter your question..."
              value={qModal.question}
              onChange={(e) => setQModal({ ...qModal, question: e.target.value })}
              required
            />
          </div>
          <div className="dash-form-grid">
            {["opt1", "opt2", "opt3", "opt4"].map((key, i) => (
              <div className="dash-field" key={key}>
                <label>Option {i + 1} {i < 2 ? "*" : ""}</label>
                <input
                  className="dash-input"
                  value={qModal[key]}
                  onChange={(e) => setQModal({ ...qModal, [key]: e.target.value })}
                  required={i < 2}
                />
              </div>
            ))}
          </div>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label>Correct Option</label>
              <select
                className="dash-select"
                value={qModal.correctIndex}
                onChange={(e) => setQModal({ ...qModal, correctIndex: e.target.value })}
              >
                <option value="0">Option 1</option>
                <option value="1">Option 2</option>
                <option value="2">Option 3</option>
                <option value="3">Option 4</option>
              </select>
            </div>
            <div className="dash-field">
              <label>Marks</label>
              <input
                type="number"
                min="1"
                className="dash-input"
                value={qModal.marks}
                onChange={(e) => setQModal({ ...qModal, marks: e.target.value })}
              />
            </div>
          </div>
          <div className="dash-modal-actions">
            <button type="button" className="dash-btn dash-btn-outline" onClick={() => setQModal({ ...qModal, open: false })}>
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-primary">
              Add Question
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default InstructorQuizzes;
