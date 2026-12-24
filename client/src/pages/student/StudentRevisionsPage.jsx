import { useEffect, useState } from "react";
import {
  Brain,
  CalendarDays,
  CheckCircle2,
  Clock,
  Trophy,
  BookOpen,
  ArrowLeft,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/student/student-revisions.css";

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function StudentRevisionsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadTasks() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/student/revisions");
      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load revision reminders."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  async function startQuiz(taskId) {
    try {
      setError("");
      setResult(null);
      setAnswers({});

      const response = await api.get(
        `/student/revisions/${taskId}`
      );

      setActiveQuiz(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to prepare the revision quiz."
      );
    }
  }

  function selectAnswer(questionId, selectedIndex) {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: selectedIndex,
    }));
  }

  async function submitQuiz() {
    if (!activeQuiz) return;

    if (
      Object.keys(answers).length !==
      activeQuiz.questions.length
    ) {
      setError("Please answer all five questions.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const response = await api.post(
        `/student/revisions/${activeQuiz.id}/submit`,
        {
          answers: Object.entries(answers).map(
            ([questionId, selectedIndex]) => ({
              questionId,
              selectedIndex,
            })
          ),
        }
      );

      setResult(response.data);
      await loadTasks();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit your revision quiz."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function closeQuiz() {
    setActiveQuiz(null);
    setResult(null);
    setAnswers({});
  }

  if (loading) {
    return (
      <div className="revision-loading">
        <div className="revision-spinner" />
        <h3>Preparing your revisions...</h3>
      </div>
    );
  }

  if (activeQuiz) {
    return (
      <div className="student-revisions-page">
        <button
          className="revision-back"
          onClick={closeQuiz}
        >
          <ArrowLeft size={17} />
          Back to revisions
        </button>

        <div className="revision-quiz-card">
          <div className="revision-quiz-heading">
            <span className="revision-eyebrow">
              <Sparkles size={15} /> SMART REVISION
            </span>

            <h1>{activeQuiz.lessonTitle}</h1>

            <p>
              {activeQuiz.chapter || "Lesson revision"} ·
              Revision {activeQuiz.stage} of 4
            </p>
          </div>

          {result ? (
            <div className="revision-result">
              <div className="revision-result-icon">
                <Trophy size={36} />
              </div>

              <h2>{result.score}%</h2>

              <p>{result.message}</p>

              <div className="revision-result-stats">
                <span>
                  {result.correctCount} correct
                </span>

                <span>
                  {result.totalQuestions} questions
                </span>
              </div>

              <div className="revision-review-list">
                <h3>Answer review</h3>

                {result.review.map((item) => (
                  <div
                    className={`revision-review-item ${
                      item.correct ? "correct" : "incorrect"
                    }`}
                    key={item.questionId}
                  >
                    <strong>{item.question}</strong>

                    <p>
                      Your answer:{" "}
                      {item.options[item.selectedIndex]}
                    </p>

                    <p>
                      Correct answer:{" "}
                      {item.options[item.correctIndex]}
                    </p>

                    <small>{item.explanation}</small>
                  </div>
                ))}
              </div>

              <button
                className="revision-primary-button"
                onClick={closeQuiz}
              >
                Return to revisions
              </button>
            </div>
          ) : (
            <>
              <div className="revision-progress">
                <span>
                  {Object.keys(answers).length} of{" "}
                  {activeQuiz.questions.length} answered
                </span>

                <div>
                  <span
                    style={{
                      width: `${
                        (Object.keys(answers).length /
                          activeQuiz.questions.length) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>

              {activeQuiz.questions.map(
                (question, index) => (
                  <div
                    className="revision-question"
                    key={question.id}
                  >
                    <span>
                      QUESTION {index + 1}
                    </span>

                    <h3>{question.question}</h3>

                    <div className="revision-options">
                      {question.options.map(
                        (option, optionIndex) => (
                          <button
                            key={optionIndex}
                            className={
                              answers[question.id] === optionIndex
                                ? "selected"
                                : ""
                            }
                            onClick={() =>
                              selectAnswer(
                                question.id,
                                optionIndex
                              )
                            }
                          >
                            <span>
                              {String.fromCharCode(
                                65 + optionIndex
                              )}
                            </span>

                            {option}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )
              )}

              {error && (
                <div className="revision-error">
                  {error}
                </div>
              )}

              <button
                className="revision-primary-button"
                onClick={submitQuiz}
                disabled={submitting}
              >
                {submitting
                  ? "Submitting..."
                  : "Submit revision quiz"}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const summary = data?.summary || {};

  return (
    <div className="student-revisions-page">
      <header className="revision-header">
        <div>
          <span className="revision-eyebrow">
            REMEMBER MORE, LEARN BETTER
          </span>

          <h1>Revision Reminders</h1>

          <p>
            Short quizzes help you remember what you have
            learned. Complete your scheduled revisions.
          </p>
        </div>

        <div className="revision-header-icon">
          <Brain size={38} />
        </div>
      </header>

      {error && (
        <div className="revision-error">
          {error}
        </div>
      )}

      <section className="revision-stats">
        <div>
          <span><CalendarDays /></span>
          <strong>{summary.dueToday || 0}</strong>
          <small>Due revisions</small>
        </div>

        <div>
          <span><CheckCircle2 /></span>
          <strong>{summary.completedToday || 0}</strong>
          <small>Completed today</small>
        </div>

        <div>
          <span><Clock /></span>
          <strong>{summary.remainingToday || 0}</strong>
          <small>Today's remaining limit</small>
        </div>

        <div>
          <span><Trophy /></span>
          <strong>{summary.completedTotal || 0}</strong>
          <small>Total completed</small>
        </div>
      </section>

      <section className="revision-section">
        <div className="revision-section-heading">
          <div>
            <h2>Ready for revision?</h2>
            <p>Your lessons scheduled for review.</p>
          </div>

          <button onClick={loadTasks}>
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {data?.tasks?.length ? (
          <div className="revision-task-grid">
            {data.tasks.map((task) => (
              <article
                className="revision-task-card"
                key={task.id}
              >
                <div className="revision-task-icon">
                  <BookOpen size={23} />
                </div>

                <span className="revision-stage">
                  REVISION {task.stage} OF 4
                </span>

                <h3>{task.lessonTitle}</h3>

                <p>
                  {task.subject}
                  {task.chapter ? ` · ${task.chapter}` : ""}
                </p>

                <div className="revision-task-date">
                  <CalendarDays size={15} />
                  Due {formatDate(task.dueAt)}
                </div>

                <button
                  className="revision-primary-button"
                  onClick={() => startQuiz(task.id)}
                >
                  Start revision
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="revision-empty">
            <div><CheckCircle2 size={34} /></div>
            <h3>You're all caught up!</h3>
            <p>
              No revision quizzes are due right now.
              Complete more lessons to build your revision schedule.
            </p>
          </div>
        )}

        {summary.deferredToday > 0 && (
          <p className="revision-limit-note">
            {summary.deferredToday} additional revision(s) are
            waiting because of your daily limit. They will remain
            available for your next revision session.
          </p>
        )}
      </section>

      <section className="revision-section">
        <div className="revision-section-heading">
          <div>
            <h2>Recently completed</h2>
            <p>Your previous revision activity.</p>
          </div>
        </div>

        {data?.completed?.length ? (
          <div className="revision-history">
            {data.completed.map((task) => (
              <div key={task.id}>
                <span className="revision-history-icon">
                  <CheckCircle2 size={19} />
                </span>

                <div>
                  <strong>{task.lessonTitle}</strong>
                  <small>
                    Revision {task.stage} ·{" "}
                    {formatDate(task.completedAt)}
                  </small>
                </div>

                <strong className="revision-score">
                  {task.score}%
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <div className="revision-empty compact">
            <p>Your completed revisions will appear here.</p>
          </div>
        )}
      </section>
    </div>
  );
}