import { useEffect, useState } from "react";
import { ClipboardList, Clock, BookOpen } from "lucide-react";
import api from "../../services/api";
import "../../styles/student-assessments.css";
export default function StudentAssessmentsPage() {
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [answers, setAnswers] = useState({});
  const [attemptId, setAttemptId] = useState(null);
  const [error, setError] = useState("");

  async function loadAssessments() {
    try {
      const response = await api.get("/student/assessments");
      setAssessments(response.data.assessments || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load assessments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAssessments();
  }, []);

  async function startAssessment(id) {
    try {
      const response = await api.post(`/student/assessments/${id}/start`);

      setActive(response.data.assessment);
      setAttemptId(response.data.attempt.id);
      setAnswers({});
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to start assessment.");
    }
  }

  async function submitAssessment() {
    if (!window.confirm("Are you sure you want to submit?")) return;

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

      alert("Assessment submitted successfully.");
      setActive(null);
      setAttemptId(null);
      await loadAssessments();
    } catch (err) {
      setError(err.response?.data?.message || "Submission failed.");
    }
  }

  if (loading) return <p>Loading assessments...</p>;

  return (
    <div className="student-assessments">
      <h1>My Assessments</h1>
      <p>View and complete assessments assigned by your teachers.</p>

      {error && <div className="assessment-error">{error}</div>}

      {!active ? (
        <div className="assessment-grid">
          {assessments.map((item) => {
            const attempt = item.attempts?.[0];

            return (
              <div className="assessment-card" key={item.id}>
                <ClipboardList size={28} />

                <h3>{item.title}</h3>

                <p>
                  <BookOpen size={15} />{" "}
                  {item.teaching?.subject?.name || "Subject"}
                </p>

                <p>
                  <Clock size={15} /> {item.durationMinutes} minutes
                </p>

                <p>Total marks: {item.totalMarks}</p>

                {attempt ? (
                  <p className="assessment-status">
                    {attempt.status === "GRADED"
                      ? `Marks: ${attempt.marksAwarded}/${item.totalMarks}`
                      : "Submitted – awaiting evaluation"}
                  </p>
                ) : (
                  <button onClick={() => startAssessment(item.id)}>
                    Start Assessment
                  </button>
                )}
              </div>
            );
          })}

          {assessments.length === 0 && (
            <p>No assessments are currently available.</p>
          )}
        </div>
      ) : (
        <div className="assessment-attempt">
          <h2>{active.title}</h2>
          <p>{active.description}</p>

          {active.questions.map((question, index) => (
            <div className="question-card" key={question.id}>
              <h3>
                {index + 1}. {question.question}
              </h3>

              <p>{question.marks} marks</p>

              {question.type === "MCQ" && (
                question.options.map((option) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name={question.id}
                      value={option}
                      checked={answers[question.id] === option}
                      onChange={() =>
                        setAnswers({
                          ...answers,
                          [question.id]: option,
                        })
                      }
                    />
                    {option}
                  </label>
                ))
              )}

              {question.type === "TRUE_FALSE" && (
                ["True", "False"].map((option) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name={question.id}
                      checked={answers[question.id] === option}
                      onChange={() =>
                        setAnswers({
                          ...answers,
                          [question.id]: option,
                        })
                      }
                    />
                    {option}
                  </label>
                ))
              )}

              {question.type === "DESCRIPTIVE" && (
                <textarea
                  placeholder="Write your answer..."
                  value={answers[question.id] || ""}
                  onChange={(event) =>
                    setAnswers({
                      ...answers,
                      [question.id]: event.target.value,
                    })
                  }
                />
              )}
            </div>
          ))}

          <button onClick={submitAssessment}>
            Submit Assessment
          </button>

          <button
            className="secondary-button"
            onClick={() => {
              if (window.confirm("Leave this assessment?")) {
                setActive(null);
              }
            }}
          >
            Back
          </button>
        </div>
      )}
    </div>
  );
}