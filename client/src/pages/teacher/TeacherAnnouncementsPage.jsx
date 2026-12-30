import { useEffect, useState } from "react";
import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

const errMsg = (err) => err.response?.data?.message || "Something went wrong";

export default function TeacherAnnouncementsPage() {
  const [classes, setClasses] = useState([]);
  const [teachingId, setTeachingId] = useState("");
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
    setItems([]);
    setError("");
    setSuccess("");

    api
      .get(`/teacher/announcements/${teachingId}`)
      .then(({ data }) => current && setItems(data))
      .catch((err) => current && setError(errMsg(err)))
      .finally(() => current && setLoading(false));

    return () => {
      current = false;
    };
  }, [teachingId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { data } = await api.post(`/teacher/announcements/${teachingId}`, form);
      setItems((prev) => [data, ...prev]);
      setForm({ title: "", message: "" });
      setSuccess(`Announcement sent to ${data.notified} student(s).`);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this announcement? Students keep the notification they already received.")) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      await api.delete(`/teacher/announcements/${id}`);
      setItems((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(errMsg(err));
    }
  }

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">CLASSROOM</span>
          <h1>Announcements</h1>
          <p>Post a message to every student in a class. They receive it as a notification.</p>
        </div>
      </div>

      {error && <div className="content-alert error-alert">{error}</div>}
      {success && <div className="content-alert success-alert">{success}</div>}

      <section className="content-form-card">
        <form className="teacher-content-form" onSubmit={handleSubmit}>
          <div className="content-field">
            <label htmlFor="announcement-class">Class and subject</label>
            <select
              id="announcement-class"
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

          <div className="content-field">
            <label htmlFor="announcement-title">Title</label>
            <input
              id="announcement-title"
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Unit test on Friday"
            />
          </div>

          <div className="content-field">
            <label htmlFor="announcement-message">Message</label>
            <textarea
              id="announcement-message"
              required
              rows="5"
              maxLength={2000}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Write your announcement here..."
            />
          </div>

          <div className="content-form-actions">
            <button
              type="submit"
              className="content-primary-button"
              disabled={saving || !teachingId}
            >
              {saving ? "Sending..." : "Send announcement"}
            </button>
          </div>
        </form>
      </section>

      <section className="content-list-section">
        <div className="content-section-heading">
          <h2>Previous announcements</h2>
        </div>

        {loading ? (
          <div className="content-empty-state">Loading...</div>
        ) : items.length === 0 ? (
          <div className="content-empty-state">No announcements yet for this class.</div>
        ) : (
          <div className="content-table-wrapper">
            <table className="teacher-content-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Message</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td>{new Date(a.createdAt).toLocaleString()}</td>
                    <td>{a.title}</td>
                    <td>{a.message}</td>
                    <td>
                      <button
                        type="button"
                        className="content-delete-button"
                        onClick={() => handleDelete(a.id)}
                      >
                        Delete
                      </button>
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