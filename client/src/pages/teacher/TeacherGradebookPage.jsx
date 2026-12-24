import { useEffect, useState } from "react";
import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

const errMsg = (err) => err.response?.data?.message || "Something went wrong";
const score = (s) => (s.max ? `${s.got} / ${s.max}` : "-");

export default function TeacherGradebookPage() {
  const [classes, setClasses] = useState([]);
  const [teachingId, setTeachingId] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/teacher/classes")
      .then(({ data }) => {
        setClasses(data);
        setTeachingId(data[0]?.assignmentId || "");
      })
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(() => {
    if (!teachingId) return;
    let current = true;
    setLoading(true);
    setRows([]);
    setError("");

    api
      .get(`/teacher/gradebook/${teachingId}`)
      .then(({ data }) => current && setRows(data))
      .catch((err) => current && setError(errMsg(err)))
      .finally(() => current && setLoading(false));

    return () => {
      current = false;
    };
  }, [teachingId]);

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">STUDENT PERFORMANCE</span>
          <h1>Gradebook</h1>
          <p>Marks from graded assignments and assessments.</p>
        </div>
      </div>

      {error && <div className="content-alert error-alert">{error}</div>}

      <section className="content-list-section">
        <div className="content-field">
          <label htmlFor="gradebook-class">Class and subject</label>
          <select
            id="gradebook-class"
            value={teachingId}
            onChange={(e) => setTeachingId(e.target.value)}
          >
            {classes.map((c) => (
              <option key={c.assignmentId} value={c.assignmentId}>
                {c.subject} - {c.className} {c.section}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="content-empty-state">Loading...</div>
        ) : rows.length === 0 ? (
          <div className="content-empty-state">No students found.</div>
        ) : (
          <div className="content-table-wrapper">
            <table className="teacher-content-table">
              <thead>
                <tr>
                  <th>Roll number</th>
                  <th>Student name</th>
                  <th>Assignments</th>
                  <th>Assessments</th>
                  <th>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.studentId}>
                    <td>{r.rollNumber}</td>
                    <td>{r.name}</td>
                    <td>{score(r.assignments)}</td>
                    <td>{score(r.assessments)}</td>
                    <td>{r.percentage === null ? "-" : `${r.percentage}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}