import { useEffect, useState } from "react";
import {
  BookOpen,
  Brain,
  CheckCircle2,
  Search,
  Target,
  Trophy,
  RefreshCw,
  Filter,
  X,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/student/student-mistakes.css";

const categories = [
  {
    value: "UNCATEGORIZED",
    label: "Not categorized",
  },
  {
    value: "DID_NOT_UNDERSTAND",
    label: "Didn't understand",
  },
  {
    value: "FORGOT_CONCEPT",
    label: "Forgot the concept",
  },
  {
    value: "CARELESS_MISTAKE",
    label: "Careless mistake",
  },
  {
    value: "RAN_OUT_OF_TIME",
    label: "Ran out of time",
  },
];

const categoryLabel = (value) =>
  categories.find((item) => item.value === value)?.label ||
  "Not categorized";

export default function StudentMistakesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("PENDING");

  const [selected, setSelected] = useState(null);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [practiceResult, setPracticeResult] = useState(null);
  const [practicing, setPracticing] = useState(false);

  async function loadMistakes() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/student/mistakes", {
        params: {
          search: search || undefined,
          subject: subject || undefined,
          category: category || undefined,
          status: status || undefined,
        },
      });

      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your Mistake Notebook."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMistakes();
  }, [search, subject, category, status]);

  async function changeCategory(id, value) {
    try {
      await api.patch(
        `/student/mistakes/${id}/category`,
        { category: value }
      );

      await loadMistakes();

      if (selected?.id === id) {
        setSelected((previous) => ({
          ...previous,
          category: value,
        }));
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update the category."
      );
    }
  }

  async function openMistake(id) {
    try {
      const response = await api.get(
        `/student/mistakes/${id}`
      );

      setSelected(response.data);
      setPracticeAnswer("");
      setPracticeResult(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to open this question."
      );
    }
  }

  async function submitPractice() {
    if (!selected || !practiceAnswer) return;

    try {
      setPracticing(true);
      setPracticeResult(null);

      const response = await api.post(
        `/student/mistakes/${selected.id}/practice`,
        {
          answer: practiceAnswer,
        }
      );

      setPracticeResult(response.data);
      await loadMistakes();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit your practice answer."
      );
    } finally {
      setPracticing(false);
    }
  }

  const summary = data?.summary || {};

  if (loading && !data) {
    return (
      <div className="mistake-loading">
        <Brain size={30} />
        <p>Opening your Mistake Notebook...</p>
      </div>
    );
  }

  if (selected) {
    const options = Array.isArray(selected.options)
      ? selected.options
      : [];

    return (
      <div className="student-mistakes-page">
        <button
          className="mistake-back"
          onClick={() => {
            setSelected(null);
            setPracticeResult(null);
          }}
        >
          ← Back to notebook
        </button>

        <div className="mistake-detail-card">
          <span className="mistake-eyebrow">
            <Brain size={15} /> PRACTICE MODE
          </span>

          <h1>{selected.subject || "Question practice"}</h1>

          <p className="mistake-chapter">
            {selected.chapter || "General topic"}
          </p>

          <h3>{selected.question}</h3>

          <div className="mistake-practice-options">
            {options.map((option, index) => (
              <button
                key={index}
                className={
                  practiceAnswer === option ? "selected" : ""
                }
                onClick={() => {
                  setPracticeAnswer(option);
                  setPracticeResult(null);
                }}
              >
                <span>
                  {String.fromCharCode(65 + index)}
                </span>
                {option}
              </button>
            ))}
          </div>

          {practiceResult && (
            <div
              className={`mistake-practice-result ${
                practiceResult.correct ? "correct" : "incorrect"
              }`}
            >
              <h3>
                {practiceResult.correct
                  ? "Correct answer!"
                  : "Keep practising!"}
              </h3>

              <p>{practiceResult.message}</p>

              <p>
                <strong>Correct answer:</strong>{" "}
                {practiceResult.correctAnswer}
              </p>

              {practiceResult.explanation && (
                <p>{practiceResult.explanation}</p>
              )}

              <p>
                Mastery streak:{" "}
                {practiceResult.masteryStreak}/3
              </p>
            </div>
          )}

          <button
            className="mistake-primary-button"
            disabled={!practiceAnswer || practicing}
            onClick={submitPractice}
          >
            {practicing ? "Checking..." : "Check answer"}
          </button>

          <div className="mistake-detail-history">
            <span>
              Practice attempts: {selected.practiceAttempts}
            </span>

            <span>
              Correct attempts: {selected.practiceCorrect}
            </span>

            <span>
              {selected.isMastered ? "Mastered" : "Not mastered"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="student-mistakes-page">
      <header className="mistake-header">
        <div>
          <span className="mistake-eyebrow">
            LEARN FROM EVERY MISTAKE
          </span>

          <h1>My Mistake Notebook</h1>

          <p>
            Your incorrect answers are collected here.
            Practise them until you master each question.
          </p>
        </div>

        <div className="mistake-header-icon">
          <Brain size={38} />
        </div>
      </header>

      {error && (
        <div className="mistake-error">{error}</div>
      )}

      <section className="mistake-stats">
        <div>
          <span><BookOpen /></span>
          <strong>{summary.total || 0}</strong>
          <small>Total mistakes</small>
        </div>

        <div>
          <span><Target /></span>
          <strong>{summary.pending || 0}</strong>
          <small>Need practice</small>
        </div>

        <div>
          <span><CheckCircle2 /></span>
          <strong>{summary.practiced || 0}</strong>
          <small>Practised questions</small>
        </div>

        <div>
          <span><Trophy /></span>
          <strong>{summary.mastered || 0}</strong>
          <small>Mastered questions</small>
        </div>
      </section>

      <section className="mistake-filter-panel">
        <div className="mistake-search">
          <Search size={17} />

          <input
            placeholder="Search questions, subjects or chapters..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
        >
          <option value="">All subjects</option>

          {(data?.subjects || []).map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="">All categories</option>

          {categories.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All questions</option>
          <option value="PENDING">Need practice</option>
          <option value="MASTERED">Mastered</option>
        </select>

        <button
          onClick={loadMistakes}
          title="Refresh"
        >
          <RefreshCw size={17} />
        </button>
      </section>

      <section className="mistake-list-section">
        <div className="mistake-list-heading">
          <div>
            <h2>Your saved mistakes</h2>
            <p>
              {data?.mistakes?.length || 0} questions found
            </p>
          </div>
        </div>

        {data?.mistakes?.length ? (
          <div className="mistake-grid">
            {data.mistakes.map((mistake) => (
              <article
                className="mistake-card"
                key={mistake.id}
              >
                <div className="mistake-card-top">
                  <span>
                    {mistake.sourceType === "ASSESSMENT"
                      ? "Examination"
                      : "Revision quiz"}
                  </span>

                  {mistake.isMastered ? (
                    <span className="mistake-mastered">
                      <Trophy size={13} /> Mastered
                    </span>
                  ) : (
                    <span className="mistake-pending">
                      Needs practice
                    </span>
                  )}
                </div>

                <h3>{mistake.question}</h3>

                <p className="mistake-subject">
                  {mistake.subject || "General"}
                  {mistake.chapter
                    ? ` · ${mistake.chapter}`
                    : ""}
                </p>

                <div className="mistake-answer-preview">
                  <p>
                    <span>Your answer</span>
                    <strong>{mistake.studentAnswer}</strong>
                  </p>

                  <p>
                    <span>Correct answer</span>
                    <strong>{mistake.correctAnswer}</strong>
                  </p>
                </div>

                <label className="mistake-category-label">
                  Mistake category

                  <select
                    value={mistake.category}
                    onChange={(event) =>
                      changeCategory(
                        mistake.id,
                        event.target.value
                      )
                    }
                  >
                    {categories.map((item) => (
                      <option
                        key={item.value}
                        value={item.value}
                      >
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="mistake-card-footer">
                  <span>
                    {mistake.practiceAttempts} practice attempts
                  </span>

                  <button
                    onClick={() => openMistake(mistake.id)}
                  >
                    Practise question
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mistake-empty">
            <Brain size={36} />
            <h3>No mistakes found</h3>
            <p>
              Incorrect objective examination and revision
              answers will automatically appear here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}