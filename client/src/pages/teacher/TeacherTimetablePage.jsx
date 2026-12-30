import { useEffect, useState } from "react";
import { CalendarDays, Clock3, MapPin, Trash2, Plus } from "lucide-react";

import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const emptyForm = {
  teachingId: "",
  day: "MONDAY",
  startTime: "",
  endTime: "",
  room: "",
};

const errorMessage = (error) =>
  error.response?.data?.message || "Something went wrong.";

function formatTime(time) {
  if (!time) return "";

  const [hour, minute] = time.split(":");
  const date = new Date();

  date.setHours(Number(hour), Number(minute));

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TeacherTimetablePage() {
  const [classes, setClasses] = useState([]);
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    const [timetableResponse, classResponse] = await Promise.all([
      api.get("/teacher/timetable"),
      api.get("/teacher/classes"),
    ]);

    setEntries(timetableResponse.data);
    setClasses(classResponse.data);

    setForm((previous) => ({
      ...previous,
      teachingId:
        previous.teachingId ||
        classResponse.data[0]?.assignmentId ||
        "",
    }));
  }

  useEffect(() => {
    load()
      .catch((error) => setError(errorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  function handleChange(event) {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  }

  async function addPeriod(event) {
    event.preventDefault();
    setError("");

    try {
      await api.post("/teacher/timetable", form);

      setForm((previous) => ({
        ...previous,
        startTime: "",
        endTime: "",
        room: "",
      }));

      setShowForm(false);
      await load();
    } catch (error) {
      setError(errorMessage(error));
    }
  }

  async function removePeriod(id) {
    if (!window.confirm("Delete this timetable period?")) return;

    try {
      await api.delete(`/teacher/timetable/${id}`);
      await load();
    } catch (error) {
      setError(errorMessage(error));
    }
  }

  const timeSlots = [
    ...new Set(
      entries.map(
        (entry) => `${entry.startTime}-${entry.endTime}`
      )
    ),
  ].sort((a, b) => a.localeCompare(b));

  if (loading) {
    return (
      <div className="teacher-content-page">
        Loading timetable...
      </div>
    );
  }

  return (
    <div className="teacher-content-page teacher-weekly-timetable">

      <header className="content-page-heading">
        <div>
          <span className="content-eyebrow">
            TEACHING SCHEDULE
          </span>

          <h1>My Timetable</h1>

          <p>
            Your weekly teaching schedule, organised by day and period.
          </p>
        </div>

        <button
          className="content-primary-button"
          onClick={() => setShowForm((value) => !value)}
        >
          <Plus size={17} />
          Add Timetable
        </button>
      </header>

      {error && (
        <div className="content-alert error-alert">
          {error}
        </div>
      )}

      {showForm && (
        <section className="content-form-card">
          <h3>Add a Teaching Period</h3>

          <form
            className="teacher-content-form"
            onSubmit={addPeriod}
          >
            <div className="content-field">
              <label>Class and Subject</label>

              <select
                name="teachingId"
                value={form.teachingId}
                onChange={handleChange}
                required
              >
                {classes.map((item) => (
                  <option
                    key={item.assignmentId}
                    value={item.assignmentId}
                  >
                    {item.subject} - {item.className} {item.section}
                  </option>
                ))}
              </select>
            </div>

            <div className="content-field">
              <label>Day</label>

              <select
                name="day"
                value={form.day}
                onChange={handleChange}
              >
                {DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div className="content-field">
              <label>Start Time</label>

              <input
                type="time"
                name="startTime"
                value={form.startTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="content-field">
              <label>End Time</label>

              <input
                type="time"
                name="endTime"
                value={form.endTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="content-field">
              <label>Room</label>

              <input
                name="room"
                value={form.room}
                onChange={handleChange}
                placeholder="Room number"
              />
            </div>

            <div className="content-form-actions">
              <button
                className="content-primary-button"
                type="submit"
              >
                Save Timetable
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="timetable-summary">
        <div>
          <CalendarDays size={21} />
          <div>
            <strong>{entries.length}</strong>
            <span>Total periods</span>
          </div>
        </div>

        <div>
          <Clock3 size={21} />
          <div>
            <strong>{new Set(entries.map((e) => e.day)).size}</strong>
            <span>Teaching days</span>
          </div>
        </div>

        <div>
          <MapPin size={21} />
          <div>
            <strong>{new Set(entries.map((e) => e.room).filter(Boolean)).size}</strong>
            <span>Rooms used</span>
          </div>
        </div>
      </section>

      <section className="timetable-grid-card">
        <div className="timetable-grid-heading">
          <div>
            <h2>Weekly Schedule</h2>
            <p>Monday to Saturday</p>
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="content-empty-state">
            No timetable periods have been added yet.
          </div>
        ) : (
          <div className="timetable-scroll">
            <table className="formal-timetable">
              <thead>
                <tr>
                  <th>TIME</th>

                  {DAYS.map((day) => (
                    <th key={day}>{day}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {timeSlots.map((slot) => {
                  const [startTime, endTime] = slot.split("-");

                  return (
                    <tr key={slot}>
                      <td className="timetable-time">
                        {formatTime(startTime)}
                        <span>to</span>
                        {formatTime(endTime)}
                      </td>

                      {DAYS.map((day) => {
                        const entry = entries.find(
                          (item) =>
                            item.day === day &&
                            item.startTime === startTime &&
                            item.endTime === endTime
                        );

                        return (
                          <td key={day}>
                            {entry ? (
                              <div className="timetable-period">
                                <strong>{entry.subject}</strong>
                                <span>{entry.className}</span>

                                {entry.room && (
                                  <small>
                                    <MapPin size={12} />
                                    {entry.room}
                                  </small>
                                )}

                                <button
                                  type="button"
                                  onClick={() => removePeriod(entry.id)}
                                  title="Delete period"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ) : (
                              <span className="timetable-free">
                                Free
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}