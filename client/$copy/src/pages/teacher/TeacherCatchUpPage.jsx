import { useEffect, useState } from "react";
import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

const errMsg = (err) => err.response?.data?.message || "Something went wrong";
const empty = { periods: [], lessons: [], students: [] };

export default function TeacherCatchUpPage() {
  const [classes, setClasses] = useState([]);
  const [teachingId, setTeachingId] = useState("");
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [data, setData] = useState(empty);
  const [lessonId, setLessonId] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/teacher/classes")
      .then((res) => {
        setClasses(res.data);
        setTeachingId(res.data[0]?.assignmentId || "");
      })
      .catch((err) => setError(errMsg(err)));
  }, []);

  async function load() {
    const res = await api.get(`/teacher/catch-up/${teachingId}`, { params: { date } });
    setData(res.data);
  }

  useEffect(() => {
    setData(empty);
    setLessonId("");
    setNote("");
    setMessage("");
    setError("");
    if (teachingId && date) load().catch((err) => setError(errMsg(err)));
  }, [teachingId, date]);

  async function send(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await api.post(`/teacher/catch-up/${teachingId}`, { date, lessonId, note });
      setMessage(`Catch-up sent to ${res.data.sent} student(s).`);
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">STUDENT SUPPORT</span>
          <h1>Absent Catch-up</h1>
          <p>Help absent students cover what they missed.</p>
        </div>
      </div>

      {message && <div className="content-alert success-alert">{message}</div>}
      {error && <div className="content-alert error-alert">{error}</div>}

      <section className="content-form-card">
        <form onSubmit={send} className="teacher-content-form">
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
            <label>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <p>Periods that day: {data.periods.join(", ") || "None in timetable"}</p>
          <div className="content-field">
            <label>Lesson (optional)</label>
            <select value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
              <option value="">No lesson</option>
              {data.lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </div>
          <div className="content-field">
            <label>Note</label>
            <textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="content-form-actions">
            <button type="submit" className="content-primary-button" disabled={!data.students.some((s) => !s.sent)}>
              Send catch-up
            </button>
          </div>
        </form>
      </section>

      <section className="content-list-section">
        {data.students.length === 0 ? (
          <div className="content-empty-state">No absent students for this date.</div>
        ) : (
          <table className="teacher-content-table">
            <thead>
              <tr><th>Roll number</th><th>Student name</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.students.map((s) => (
                <tr key={s.attendanceId}>
                  <td>{s.rollNumber}</td>
                  <td>{s.name}</td>
                  <td>{s.sent ? "Sent" : "Waiting"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}