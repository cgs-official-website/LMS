import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../services/api";
import "../../styles/student/student-assessments.css";

export default function TeacherAssessmentEvaluationPage() {
  const { id } = useParams();

  const [attempts, setAttempts] = useState([]);
  const [marks, setMarks] = useState({});
  const [feedback, setFeedback] = useState({});
  const [error, setError] = useState("");

  async function loadAttempts() {
    try {
      const response = await api.get(
        `/teacher/assessments/${id}/attempts`
      );

      setAttempts(response.data.attempts || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load submissions.");
    }
  }

  useEffect(() => {
    loadAttempts();
  }, [id]);

  async function gradeAnswer(answerId) {
    try {
      await api.patch(
        `/teacher/assessments/answers/${answerId}/grade`,
        {
          marksAwarded: Number(marks[answerId]),
          feedback: feedback[answerId] || "",
        }
      );

      alert("Answer evaluated successfully.");
      await loadAttempts();
    } catch (err) {
      setError(err.response?.data?.message || "Evaluation failed.");
    }
  }

  return (
    <div className="teacher-assessment-evaluation">
      <h1>Assessment Evaluation</h1>

      {error && <p className="assessment-error">{error}</p>}

      {attempts.map((attempt) => (
        <div className="evaluation-card" key={attempt.id}>
          <h2>
            {attempt.student?.user?.name || "Student"}
          </h2>

          <p>Status: {attempt.status}</p>
          <p>Marks: {attempt.marksAwarded}/{attempt.totalMarks}</p>

          {attempt.answers.map((answer) => (
            <div className="evaluation-answer" key={answer.id}>
              <h4>{answer.question.question}</h4>

              <p>
                Student answer: {answer.answer || "Not answered"}
              </p>

              <p>
                Maximum marks: {answer.question.marks}
              </p>

              {answer.question.type === "DESCRIPTIVE" &&
              !answer.evaluated ? (
                <>
                  <input
                    type="number"
                    min="0"
                    max={answer.question.marks}
                    placeholder="Marks awarded"
                    value={marks[answer.id] ?? ""}
                    onChange={(event) =>
                      setMarks({
                        ...marks,
                        [answer.id]: event.target.value,
                      })
                    }
                  />

                  <textarea
                    placeholder="Teacher feedback"
                    value={feedback[answer.id] || ""}
                    onChange={(event) =>
                      setFeedback({
                        ...feedback,
                        [answer.id]: event.target.value,
                      })
                    }
                  />

                  <button onClick={() => gradeAnswer(answer.id)}>
                    Save Evaluation
                  </button>
                </>
              ) : (
                <>
                  <p>Marks awarded: {answer.marksAwarded}</p>
                  <p>Feedback: {answer.feedback || "No feedback"}</p>
                </>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}