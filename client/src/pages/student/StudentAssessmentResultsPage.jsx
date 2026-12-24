import { useEffect, useState } from "react";
import api from "../../services/api";
import "../../styles/student/student-assessments.css";

export default function StudentAssessmentResultsPage() {
  const [results, setResults] = useState([]);

  useEffect(() => {
    api.get("/student/assessments/results")
      .then((response) => {
        setResults(response.data.results || []);
      })
      .catch((error) => {
        console.error(error);
      });
  }, []);

  return (
    <div className="student-assessment-results">
      <h1>Assessment Results</h1>

      {results.map((result) => (
        <div className="result-card" key={result.id}>
          <h3>{result.assessment.title}</h3>

          <p>
            Subject: {result.assessment.teaching.subject.name}
          </p>

          <h2>
            {result.marksAwarded} / {result.totalMarks}
          </h2>

          <p>
            Status: {result.status === "GRADED"
              ? "Evaluation completed"
              : "Awaiting teacher evaluation"}
          </p>

          {result.answers.map((answer) => (
            <div key={answer.id}>
              <p>{answer.question.question}</p>
              <p>Your answer: {answer.answer || "Not answered"}</p>
              <p>Marks: {answer.marksAwarded}/{answer.question.marks}</p>
              {answer.feedback && <p>Feedback: {answer.feedback}</p>}
            </div>
          ))}
        </div>
      ))}

      {results.length === 0 && <p>No results available yet.</p>}
    </div>
  );
}