import { useEffect, useState } from "react";
import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

const errMsg = (err) => err.response?.data?.message || "Something went wrong";
const todayString = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

export default function TeacherAttendancePage() {
  const [classes, setClasses] = useState([]);
  const [teachingId, setTeachingId] = useState("");
  const [date, setDate] = useState(todayString());
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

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
    const { data } = await api.get(`/teacher/attendance/${teachingId}`, {
      params: { date },
    });
    // Unmarked students start as Present.
    setRows(data.map((r) => ({ ...r, present: r.present ?? true, marked: r.present !== null })));
  }

  useEffect(() => {
    setRows([]);
    setMessage("");
    setError("");
    if (teachingId && date) load().catch((err) => setError(errMsg(err)));
  }, [teachingId, date]);

  function mark(studentId, present) {
    setMessage("");
    setRows((list) =>
      list.map((r) => (r.studentId === studentId ? { ...r, present } : r))
    );
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api.put(`/teacher/attendance/${teachingId}`, {
        date,
        records: rows.map(({ studentId, present }) => ({ studentId, present })),
      });
      await load();
      setMessage("Attendance saved!");
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">CLASS RECORD</span>
          <h1>Attendance</h1>
          <p>Mark attendance for your class.</p>
        </div>
      </div>

      {message && <div className="content-alert success-alert">{message}</div>}
      {error && <div className="content-alert error-alert">{error}</div>}

      <section className="content-list-section">
        <div className="content-field">
          <label>Class and subject</label>
          <select value={teachingId} onChange={(e) => setTeachingId(e.target.value)} disabled={saving}>
            {classes.map((c) => (
              <option key={c.assignmentId} value={c.assignmentId}>
                {c.subject} - {c.className} {c.section}
              </option>
            ))}
          </select>
        </div>

        <div className="content-field">
          <label>Date</label>
          <input type="date" value={date} max={todayString()} onChange={(e) => setDate(e.target.value)} disabled={saving} />
        </div>

        {rows.length === 0 ? (
          <div className="content-empty-state">No students to show.</div>
        ) : (
          <>
            <p>{rows.some((r) => !r.marked) ? "Not fully saved for this date." : "Already saved. You can edit it."}</p>
            <div className="content-table-wrapper">
              <table className="teacher-content-table">
                <thead>
                  <tr>
                    <th>Roll number</th>
                    <th>Student name</th>
                    <th>Present</th>
                    <th>Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.studentId}>
                      <td>{r.rollNumber}</td>
                      <td>{r.name}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={r.present}
                          onChange={(e) => mark(r.studentId, e.target.checked)}
                          aria-label={`${r.name} present`}
                        />
                      </td>
                      <td>{r.percentage === null ? "-" : `${r.percentage}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="content-primary-button" onClick={save} disabled={saving}>
              {saving ? "Saving..." : "Save attendance"}
            </button>
          </>
        )}
      </section>
    </div>
  );
}