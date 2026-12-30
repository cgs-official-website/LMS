import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ClipboardList,
  Clock,
  Award,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowLeft,
  Send,
  FileText,
  CalendarDays,
  Target,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";
import "../../styles/student/student-assessments.css";

const formatDate = (value) => {
  if (!value) return "No deadline";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const percentage = (marks, total) =>
  total > 0 ? Math.round((Number(marks) / Number(total)) * 100) : 0;

export default function StudentAssessmentsPage() {
  const [tab, setTab] = useState("overview");
  const [assessments, setAssessments] = useState([]);
  const [results, setResults] = useState([]);
  const [active, setActive] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedResult, setSelectedResult] = useState(null);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [assessmentResponse, resultResponse] = await Promise.all([
        api.get("/student/assessments"),
        api.get("/student/assessments/results"),
      ]);

      setAssessments(assessmentResponse.data.assessments || []);
      setResults(resultResponse.data.results || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load examinations. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const completed = results.length;
  const graded = results.filter((item) => item.status === "GRADED");
  const pending = results.filter((item) => item.status === "SUBMITTED");

  const average = graded.length
    ? Math.round(
        graded.reduce(
          (sum, item) =>
            sum +
            percentage(
              item.marksAwarded,
              item.totalMarks || item.assessment?.totalMarks
            ),
          0
        ) / graded.length
      )
    : 0;

  const available = assessments.filter((item) => {
    const attempt = item.attempts?.[0];
    const expired = item.dueDate && new Date(item.dueDate) < new Date();

    return !attempt && !expired;
  }).length;

  const filteredAssessments = useMemo(() => {
    return assessments.filter((item) => {
      const attempt = item.attempts?.[0];
      const expired = item.dueDate && new Date(item.dueDate) < new Date();

      const status = attempt
        ? attempt.status
        : expired
          ? "CLOSED"
          : "AVAILABLE";

      const matchesSearch =
        item.title?.toLowerCase().includes(search.toLowerCase()) ||
        item.teaching?.subject?.name
          ?.toLowerCase()
          .includes(search.toLowerCase());

      const matchesFilter =
        filter === "ALL" ||
        (filter === "AVAILABLE" && status === "AVAILABLE") ||
        (filter === "IN_PROGRESS" && status === "IN_PROGRESS") ||
        (filter === "SUBMITTED" &&
          ["SUBMITTED", "GRADED"].includes(status)) ||
        (filter === "CLOSED" && status === "CLOSED");

      return matchesSearch && matchesFilter;
    });
  }, [assessments, search, filter]);

  async function startAssessment(id) {
    setStarting(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post(`/student/assessments/${id}/start`);

      const assessment = response.data.assessment;
      const attempt = response.data.attempt;

      setActive(assessment);
      setAttemptId(attempt.id);

      const savedAnswers = {};
      (attempt.answers || []).forEach((item) => {
        savedAnswers[item.questionId] = item.answer || "";
      });

      setAnswers(savedAnswers);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to start this examination."
      );
    } finally {
      setStarting(false);
    }
  }

  async function submitAssessment() {
    if (!active || !attemptId) return;

    const unanswered = active.questions.filter(
      (question) => !String(answers[question.id] || "").trim()
    );

    const message =
      unanswered.length > 0
        ? `${unanswered.length} question(s) are unanswered. Submit anyway?`
        : "Are you sure you want to submit your examination?";

    if (!window.confirm(message)) return;

    setSubmitting(true);
    setError("");

    try {
      await api.post(
        `/student/assessments/attempts/${attemptId}/submit`,
        {
          answers: Object.entries(answers).map(([questionId, answer]) => ({
            questionId,
            answer,
          })),
        }
      );

      setActive(null);
      setAttemptId(null);
      setAnswers({});
      setTab("results");
      setSuccess("Your examination has been submitted successfully.");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit your examination."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function leaveAssessment() {
    if (
      window.confirm(
        "Leave this examination? Your answers will remain saved only if the backend has saved them."
      )
    ) {
      setActive(null);
      setAttemptId(null);
      setAnswers({});
    }
  }

  function renderStatus(item) {
    const attempt = item.attempts?.[0];

    if (attempt?.status === "GRADED") {
      return <span className="exam-status graded">Evaluated</span>;
    }

    if (attempt?.status === "SUBMITTED") {
      return <span className="exam-status submitted">Under evaluation</span>;
    }

    if (attempt?.status === "IN_PROGRESS") {
      return <span className="exam-status progress">In progress</span>;
    }

    if (item.dueDate && new Date(item.dueDate) < new Date()) {
      return <span className="exam-status closed">Closed</span>;
    }

    return <span className="exam-status available">Available</span>;
  }

  if (loading) {
    return (
      <div className="student-exams">
        <div className="exam-loading">
          <RefreshCw className="exam-spin" size={25} />
          <p>Loading your examinations...</p>
        </div>
      </div>
    );
  }

  if (active) {
    return (
      <div className="student-exams">
        <div className="exam-page-heading">
          <button className="exam-back-button" onClick={leaveAssessment}>
            <ArrowLeft size={17} /> Back
          </button>

          <div>
            <span className="exam-eyebrow">EXAMINATION IN PROGRESS</span>
            <h1>{active.title}</h1>
            <p>{active.description || "Answer all the questions below."}</p>
          </div>
        </div>

        {error && <div className="exam-alert error">{error}</div>}

        <div className="exam-instructions">
          <div>
            <Clock size={19} />
            <span>{active.durationMinutes} minutes</span>
          </div>
          <div>
            <Target size={19} />
            <span>{active.totalMarks} total marks</span>
          </div>
          <div>
            <ClipboardList size={19} />
            <span>{active.questions?.length || 0} questions</span>
          </div>
        </div>

        <div className="exam-question-list">
          {(active.questions || []).map((question, index) => (
            <article className="exam-question-card" key={question.id}>
              <div className="exam-question-heading">
                <span>QUESTION {index + 1}</span>
                <strong>{question.marks} marks</strong>
              </div>

              <h3>{question.question}</h3>

              {question.type === "MCQ" &&
                (question.options || []).map((option) => (
                  <label className="exam-option" key={option}>
                    <input
                      type="radio"
                      name={question.id}
                      value={option}
                      checked={answers[question.id] === option}
                      onChange={() =>
                        setAnswers((previous) => ({
                          ...previous,
                          [question.id]: option,
                        }))
                      }
                    />
                    <span>{option}</span>
                  </label>
                ))}

              {question.type === "TRUE_FALSE" &&
                ["True", "False"].map((option) => (
                  <label className="exam-option" key={option}>
                    <input
                      type="radio"
                      name={question.id}
                      value={option}
                      checked={answers[question.id] === option}
                      onChange={() =>
                        setAnswers((previous) => ({
                          ...previous,
                          [question.id]: option,
                        }))
                      }
                    />
                    <span>{option}</span>
                  </label>
                ))}

              {question.type === "DESCRIPTIVE" && (
                <textarea
                  className="exam-answer-textarea"
                  placeholder="Write your answer here..."
                  value={answers[question.id] || ""}
                  onChange={(event) =>
                    setAnswers((previous) => ({
                      ...previous,
                      [question.id]: event.target.value,
                    }))
                  }
                />
              )}
            </article>
          ))}
        </div>

        <div className="exam-submit-area">
          <p>
            Answered{" "}
            <strong>
              {
                Object.values(answers).filter((answer) =>
                  String(answer).trim()
                ).length
              }
            </strong>{" "}
            of {active.questions?.length || 0} questions
          </p>

          <button
            className="exam-primary-button"
            onClick={submitAssessment}
            disabled={submitting}
          >
            <Send size={17} />
            {submitting ? "Submitting..." : "Submit Examination"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="student-exams">
      <div className="exam-page-heading">
        <div>
          <span className="exam-eyebrow">ACADEMIC PERFORMANCE</span>
          <h1>Examinations & Results</h1>
          <p>
            Take your examinations, track your results, and monitor your
            academic progress.
          </p>
        </div>

        <button className="exam-refresh-button" onClick={loadData}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {error && <div className="exam-alert error">{error}</div>}
      {success && (
        <div className="exam-alert success">
          <CheckCircle2 size={17} /> {success}
        </div>
      )}

      <div className="exam-tabs">
        {[
          ["overview", "Overview"],
          ["examinations", "Examinations"],
          ["results", "My Results"],
        ].map(([value, label]) => (
          <button
            key={value}
            className={tab === value ? "active" : ""}
            onClick={() => {
              setTab(value);
              setSelectedResult(null);
              setError("");
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="exam-stat-grid">
            <div className="exam-stat-card">
              <div className="exam-stat-icon purple">
                <ClipboardList size={21} />
              </div>
              <span>Total examinations</span>
              <strong>{assessments.length}</strong>
            </div>

            <div className="exam-stat-card">
              <div className="exam-stat-icon blue">
                <Clock size={21} />
              </div>
              <span>Available examinations</span>
              <strong>{available}</strong>
            </div>

            <div className="exam-stat-card">
              <div className="exam-stat-icon green">
                <CheckCircle2 size={21} />
              </div>
              <span>Submitted examinations</span>
              <strong>{completed}</strong>
            </div>

            <div className="exam-stat-card">
              <div className="exam-stat-icon orange">
                <TrendingUp size={21} />
              </div>
              <span>Average score</span>
              <strong>{average}%</strong>
            </div>
          </div>

          <div className="exam-overview-grid">
            <section className="exam-panel">
              <div className="exam-section-heading">
                <div>
                  <h2>Recent examinations</h2>
                  <p>Your latest examination activity</p>
                </div>
                <button onClick={() => setTab("examinations")}>
                  View all
                </button>
              </div>

              {assessments.slice(0, 4).length ? (
                assessments.slice(0, 4).map((item) => (
                  <div className="exam-recent-item" key={item.id}>
                    <div className="exam-recent-icon">
                      <FileText size={19} />
                    </div>
                    <div className="exam-recent-info">
                      <strong>{item.title}</strong>
                      <span>
                        {item.teaching?.subject?.name || "Subject"} ·{" "}
                        {formatDate(item.dueDate)}
                      </span>
                    </div>
                    {renderStatus(item)}
                  </div>
                ))
              ) : (
                <div className="exam-empty">
                  No examinations have been assigned yet.
                </div>
              )}
            </section>

            <section className="exam-panel exam-performance-panel">
              <div className="exam-section-heading">
                <div>
                  <h2>Performance summary</h2>
                  <p>Your evaluated examination performance</p>
                </div>
                <Award size={22} />
              </div>

              <div className="exam-average-circle">
                <strong>{average}%</strong>
                <span>Average score</span>
              </div>

              <div className="exam-performance-row">
                <span>Evaluated</span>
                <strong>{graded.length}</strong>
              </div>
              <div className="exam-performance-row">
                <span>Awaiting evaluation</span>
                <strong>{pending.length}</strong>
              </div>
              <div className="exam-performance-row">
                <span>Completed</span>
                <strong>{completed}</strong>
              </div>

              <button
                className="exam-outline-button"
                onClick={() => setTab("results")}
              >
                View my results
              </button>
            </section>
          </div>
        </>
      )}

      {tab === "examinations" && (
        <>
          <div className="exam-list-heading">
            <div>
              <h2>My examinations</h2>
              <p>Examinations assigned to your class and subjects.</p>
            </div>
            <span>{filteredAssessments.length} examinations</span>
          </div>

          <div className="exam-toolbar">
            <div className="exam-search">
              <Search size={18} />
              <input
                placeholder="Search examinations or subjects..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="ALL">All examinations</option>
              <option value="AVAILABLE">Available</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>

          <div className="exam-card-grid">
            {filteredAssessments.map((item) => {
              const attempt = item.attempts?.[0];
              const expired =
                item.dueDate && new Date(item.dueDate) < new Date();

              return (
                <article className="exam-list-card" key={item.id}>
                  <div className="exam-card-top">
                    <div className="exam-card-icon">
                      <ClipboardList size={23} />
                    </div>
                    {renderStatus(item)}
                  </div>

                  <h3>{item.title}</h3>
                  <p className="exam-card-subject">
                    <BookOpen size={15} />
                    {item.teaching?.subject?.name || "Subject"}
                  </p>

                  {item.description && (
                    <p className="exam-card-description">
                      {item.description}
                    </p>
                  )}

                  <div className="exam-card-meta">
                    <span>
                      <Clock size={15} />
                      {item.durationMinutes} minutes
                    </span>
                    <span>
                      <Target size={15} />
                      {item.totalMarks} marks
                    </span>
                    <span>
                      <CalendarDays size={15} />
                      {formatDate(item.dueDate)}
                    </span>
                  </div>

                  {attempt?.status === "GRADED" ? (
                    <div className="exam-card-result">
                      <strong>
                        {attempt.marksAwarded}/{item.totalMarks}
                      </strong>
                      <span>
                        {percentage(
                          attempt.marksAwarded,
                          item.totalMarks
                        )}
                        % score
                      </span>
                    </div>
                  ) : attempt?.status === "SUBMITTED" ? (
                    <div className="exam-card-result pending">
                      Awaiting teacher evaluation
                    </div>
                  ) : (
                    <button
                      className="exam-primary-button full"
                      onClick={() => startAssessment(item.id)}
                      disabled={starting || expired}
                    >
                      {starting
                        ? "Please wait..."
                        : attempt?.status === "IN_PROGRESS"
                          ? "Resume examination"
                          : expired
                            ? "Deadline passed"
                            : "Start examination"}
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {filteredAssessments.length === 0 && (
            <div className="exam-empty large">
              <ClipboardList size={35} />
              <h3>No examinations found</h3>
              <p>Try changing your search or filter.</p>
            </div>
          )}
        </>
      )}

      {tab === "results" && (
        <>
          <div className="exam-list-heading">
            <div>
              <h2>My results</h2>
              <p>Review your submitted examinations and marks.</p>
            </div>
            <span>{results.length} submissions</span>
          </div>

          {selectedResult ? (
            <section className="exam-result-detail">
              <button
                className="exam-back-button"
                onClick={() => setSelectedResult(null)}
              >
                <ArrowLeft size={17} /> Back to results
              </button>

              <h2>{selectedResult.assessment?.title}</h2>
              <p>
                {selectedResult.assessment?.teaching?.subject?.name ||
                  "Subject"}
              </p>

              <div className="exam-result-score">
                <strong>
                  {selectedResult.marksAwarded}/
                  {selectedResult.totalMarks ||
                    selectedResult.assessment?.totalMarks}
                </strong>
                <span>
                  {selectedResult.status === "GRADED"
                    ? `${percentage(
                        selectedResult.marksAwarded,
                        selectedResult.totalMarks ||
                          selectedResult.assessment?.totalMarks
                      )}%`
                    : "Awaiting evaluation"}
                </span>
              </div>

              {(selectedResult.answers || []).map((answer, index) => (
                <article className="exam-review-answer" key={answer.id}>
                  <span>QUESTION {index + 1}</span>
                  <h3>{answer.question?.question}</h3>
                  <p>
                    <strong>Your answer:</strong>{" "}
                    {answer.answer || "Not answered"}
                  </p>
                  {answer.question?.type !== "DESCRIPTIVE" && (
                    <p>
                      <strong>Correct answer:</strong>{" "}
                      {answer.question?.correctAnswer || "Not available"}
                    </p>
                  )}
                  <div className="exam-answer-marks">
                    Marks awarded: {answer.marksAwarded}/
                    {answer.question?.marks}
                  </div>
                  {answer.feedback && (
                    <p className="exam-teacher-feedback">
                      <strong>Teacher feedback:</strong> {answer.feedback}
                    </p>
                  )}
                </article>
              ))}
            </section>
          ) : results.length ? (
            <div className="exam-results-table-wrap">
              <table className="exam-results-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Subject</th>
                    <th>Submitted</th>
                    <th>Marks</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.assessment?.title}</strong>
                      </td>
                      <td>
                        {item.assessment?.teaching?.subject?.name || "—"}
                      </td>
                      <td>{formatDate(item.submittedAt)}</td>
                      <td>
                        {item.status === "GRADED"
                          ? `${item.marksAwarded}/${
                              item.totalMarks ||
                              item.assessment?.totalMarks
                            }`
                          : "Pending"}
                      </td>
                      <td>
                        <span
                          className={`exam-status ${
                            item.status === "GRADED"
                              ? "graded"
                              : "submitted"
                          }`}
                        >
                          {item.status === "GRADED"
                            ? "Evaluated"
                            : "Under evaluation"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="exam-view-button"
                          onClick={() => setSelectedResult(item)}
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="exam-empty large">
              <Award size={35} />
              <h3>No results available</h3>
              <p>Your submitted examination results will appear here.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}