import { useEffect, useState } from "react";
import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

const errMsg = (err) => err.response?.data?.message || "Something went wrong";

export default function TeacherRemedialPage() {
  const [classes, setClasses] = useState([]);
  const [teachingId, setTeachingId] = useState("");
  const [passMark, setPassMark] = useState(50);
  const [rows, setRows] = useState([]);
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

  async function load() {
    const { data } = await api.get(`/teacher/remedial/${teachingId}`);
    setRows(data);
  }

  useEffect(() => {
    setRows([]);
    setError("");
    if (teachingId) load().catch((err) => setError(errMsg(err)));
  }, [teachingId]);

  async function send(e, studentId) {
    e.preventDefault();
    const formElement = e.target;
    const task = new FormData(formElement).get("task");
    setError("");
    try {
      await api.post(`/teacher/remedial/${teachingId}`, { studentId, task });
      formElement.reset();
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  async function complete(id) {
    try {
      await api.patch(`/teacher/remedial-tasks/${id}`);
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  // Low scorers, plus anyone who still has an open task.
  const shown = rows.filter(
    (r) =>
      (r.percentage !== null && r.percentage < passMark) ||
      r.tasks.some((t) => !t.completed)
  );

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">STUDENT SUPPORT</span>
          <h1>Remedial Learning</h1>
          <p>Help students who scored below the pass mark.</p>
        </div>
      </div>

      {error && <div className="content-alert error-alert">{error}</div>}

      <section className="content-list-section">
        <div className="content-field">
          <label>Class and subject</label>
          <select value={teachingId} onChange={(e) => setTeachingId(e.target.value)}>
            {classes.map((c) => (
              <option key={c.assignmentId} value={c.assignmentId}>
                {c.subject} - {c.className} {c.section}
              </option>
            ))}
          </select>
        </div>

        <div className="content-field">
          <label>Pass mark (%)</label>
          <input type="number" min="0" max="100" value={passMark} onChange={(e) => setPassMark(Number(e.target.value))} />
        </div>

        {shown.length === 0 ? (
          <div className="content-empty-state">No students need remedial work.</div>
        ) : (
          <div className="content-table-wrapper">
            <table className="teacher-content-table">
              <thead>
                <tr><th>Student</th><th>Percentage</th><th>Tasks</th><th>New task</th></tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.studentId}>
                    <td>{r.rollNumber} - {r.name}</td>
                    <td>{r.percentage === null ? "-" : `${r.percentage}%`}</td>
                    <td>
                      {r.tasks.map((t) => (
                        <div key={t.id}>
                          {t.task}{" "}
                          {t.completed ? (
                            "(Completed)"
                          ) : (
                            <button type="button" className="view-submissions-button" onClick={() => complete(t.id)}>
                              Mark completed
                            </button>
                          )}
                        </div>
                      ))}
                    </td>
                    <td>
                      <form onSubmit={(e) => send(e, r.studentId)}>
                        <input name="task" placeholder="e.g. Revise Unit 2" required />
                        <button type="submit" className="view-submissions-button">Send</button>
                      </form>
                    </td>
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