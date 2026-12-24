import { useEffect, useState } from "react";
import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const errMsg = (err) => err.response?.data?.message || "Something went wrong";
const emptyForm = { teachingId: "", day: "MONDAY", startTime: "", endTime: "", room: "" };

export default function TeacherTimetablePage() {
  const [classes, setClasses] = useState([]);
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  async function load() {
    const [t, c] = await Promise.all([
      api.get("/teacher/timetable"),
      api.get("/teacher/classes"),
    ]);
    setEntries(t.data);
    setClasses(c.data);
    setForm((f) => ({ ...f, teachingId: f.teachingId || c.data[0]?.assignmentId || "" }));
  }

  useEffect(() => {
    load().catch((err) => setError(errMsg(err)));
  }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function add(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/teacher/timetable", form);
      setForm((f) => ({ ...f, startTime: "", endTime: "", room: "" }));
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this period?")) return;
    try {
      await api.delete(`/teacher/timetable/${id}`);
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">WEEKLY PLAN</span>
          <h1>Timetable</h1>
          <p>Your classes for the week.</p>
        </div>
      </div>

      {error && <div className="content-alert error-alert">{error}</div>}

      <section className="content-form-card">
        <form onSubmit={add} className="teacher-content-form">
          <div className="content-field">
            <label>Class and subject</label>
            <select name="teachingId" value={form.teachingId} onChange={change} required>
              {classes.map((c) => (
                <option key={c.assignmentId} value={c.assignmentId}>
                  {c.subject} - {c.className} {c.section}
                </option>
              ))}
            </select>
          </div>
          <div className="content-field">
            <label>Day</label>
            <select name="day" value={form.day} onChange={change}>
              {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="content-field">
            <label>Start time</label>
            <input type="time" name="startTime" value={form.startTime} onChange={change} required />
          </div>
          <div className="content-field">
            <label>End time</label>
            <input type="time" name="endTime" value={form.endTime} onChange={change} required />
          </div>
          <div className="content-field">
            <label>Room (optional)</label>
            <input name="room" value={form.room} onChange={change} />
          </div>
          <div className="content-form-actions">
            <button type="submit" className="content-primary-button">Add period</button>
          </div>
        </form>
      </section>

      <section className="content-list-section">
        {entries.length === 0 && <div className="content-empty-state">No periods yet.</div>}

        {DAYS.filter((d) => entries.some((e) => e.day === d)).map((day) => (
          <div key={day} className="content-table-wrapper">
            <h3>{day}</h3>
            <table className="teacher-content-table">
              <thead>
                <tr><th>Time</th><th>Subject</th><th>Class</th><th>Room</th><th>Action</th></tr>
              </thead>
              <tbody>
                {entries.filter((e) => e.day === day).map((e) => (
                  <tr key={e.id}>
                    <td>{e.startTime} - {e.endTime}</td>
                    <td>{e.subject}</td>
                    <td>{e.className}</td>
                    <td>{e.room || "-"}</td>
                    <td>
                      <button type="button" className="view-submissions-button" onClick={() => remove(e.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>
    </div>
  );
}