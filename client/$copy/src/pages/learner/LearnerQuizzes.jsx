import React, { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, HelpCircle, Play, XCircle } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
  Modal,
} from "../../components/dashboard/DashboardShared";

function LearnerQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setQuizzes(await learnerApi.listQuizzes());
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load quizzes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const startQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setAnswers({});
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await learnerApi.submitQuizAttempt(activeQuiz.id, answers);
      setResult(res);
      loadQuizzes();
    } catch (err) {
      alert(err.response?.data?.message || "Could not submit quiz.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading available quizzes..." />;
  if (error) return <ErrorState message={error} onRetry={loadQuizzes} />;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Quizzes & Assessments</h1>
          <p>Test your understanding with instant auto-graded quizzes from your courses.</p>
        </div>
      </div>

      {quizzes.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No quizzes available yet"
          description="Quizzes added by instructors in your enrolled courses will appear here."
        />
      ) : (
        <div className="dash-course-grid">
          {quizzes.map((q) => (
            <div className="dash-card" key={q.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span className="dash-pill accent">{q.courseTitle}</span>
                {q.bestScore !== null && (
                  <span className={`dash-badge ${q.bestScore >= q.passingPercent ? "badge-success" : "badge-warning"}`}>
                    Best: {q.bestScore}%
                  </span>
                )}
              </div>
              <h3 style={{ fontSize: 17, color: "#1D356D", margin: 0 }}>{q.title}</h3>
              {q.description && <p style={{ fontSize: 13, color: "#606D85", margin: 0 }}>{q.description}</p>}
              <div style={{ fontSize: 12, color: "#748096", display: "flex", gap: 12, flexWrap: "wrap" }}>
                <span>{q.questionCount} questions</span>
                <span>{q.totalMarks} marks</span>
                <span>{q.durationMinutes} min</span>
                <span>Pass {q.passingPercent}%</span>
              </div>

              {q.attempts.length > 0 && (
                <div style={{ fontSize: 11.5, color: "#7E8A9F" }}>
                  Last attempt: {Math.round(q.attempts[0].percent)}% on {formatDate(q.attempts[0].submittedAt)}
                </div>
              )}

              <div style={{ marginTop: "auto", paddingTop: 10 }}>
                <button
                  type="button"
                  className="dash-btn dash-btn-primary dash-btn-sm"
                  disabled={q.questionCount === 0}
                  onClick={() => startQuiz(q)}
                >
                  <Play size={13} /> {q.questionCount === 0 ? "No Questions Yet" : q.attempts.length ? "Retake Quiz" : "Start Quiz"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(activeQuiz)}
        onClose={() => setActiveQuiz(null)}
        title={activeQuiz?.title || "Quiz"}
        subtitle={activeQuiz ? `${activeQuiz.courseTitle} · Passing score: ${activeQuiz.passingPercent}%` : ""}
        width={680}
      >
        {activeQuiz && !result && (
          <form onSubmit={handleSubmit}>
            {activeQuiz.questions.map((q, idx) => (
              <div key={q.id} style={{ padding: "14px 16px", background: "#F8FAFD", borderRadius: 12, border: "1px solid #EAEEF6", marginBottom: 14 }}>
                <strong style={{ display: "block", fontSize: 14, color: "#1D356D", marginBottom: 10 }}>
                  {idx + 1}. {q.question}{" "}
                  <small style={{ color: "#748096", fontWeight: 500 }}>({q.marks} mk)</small>
                </strong>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {q.options.map((opt) => (
                    <label
                      key={opt}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "9px 12px",
                        borderRadius: 9,
                        border: `1px solid ${answers[q.id] === opt ? "#C23E73" : "#DFE5F0"}`,
                        background: answers[q.id] === opt ? "#FBF1F6" : "#FFFFFF",
                        cursor: "pointer",
                        fontSize: 13,
                      }}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <div className="dash-modal-actions">
              <button type="button" className="dash-btn dash-btn-outline" onClick={() => setActiveQuiz(null)}>
                Cancel
              </button>
              <button type="submit" className="dash-btn dash-btn-accent" disabled={submitting}>
                {submitting ? "Grading..." : "Submit Quiz"}
              </button>
            </div>
          </form>
        )}

        {result && (
          <div>
            <div
              className={`dash-alert ${result.attempt.passed ? "success" : "error"}`}
              style={{ justifyContent: "space-between", flexWrap: "wrap" }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700 }}>
                <Award size={18} />
                {result.attempt.passed ? "Passed!" : "Keep Practicing!"} Score:{" "}
                {result.attempt.score}/{result.attempt.totalMarks} ({Math.round(result.attempt.percent)}%)
              </span>
            </div>

            {result.breakdown.map((b, idx) => (
              <div key={b.questionId} style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid #EAEEF6", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13.5, color: "#1D356D" }}>
                  {b.isCorrect ? <CheckCircle2 size={16} color="#269B72" /> : <XCircle size={16} color="#E05252" />}
                  {idx + 1}. {b.question}
                </div>
                <div style={{ fontSize: 12.5, color: "#606D85", marginTop: 5 }}>
                  Your answer: <strong>{b.selected || "Not answered"}</strong>
                  {!b.isCorrect && (
                    <> · Correct: <strong style={{ color: "#21865D" }}>{b.correctAnswer}</strong></>
                  )}
                </div>
              </div>
            ))}

            <div className="dash-modal-actions">
              <button type="button" className="dash-btn dash-btn-primary" onClick={() => setActiveQuiz(null)}>
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default LearnerQuizzes;
