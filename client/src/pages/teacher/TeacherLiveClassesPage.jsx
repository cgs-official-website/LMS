import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Radio,
  Plus,
  Video,
  Users,
  Clock,
  CalendarDays,
  BarChart3,
} from "lucide-react";

import { liveClassesApi } from "../../services/liveClassesApi";
import "../../styles/teacher/live-classes.css";

function formatDate(value) {
  return new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function TeacherLiveClassesPage() {
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    teachingId: "",
    scheduledAt: "",
    durationMinutes: 60,
  });

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [liveData, classResponse] = await Promise.all([
        liveClassesApi.teacherList(),
        fetch("/api/teacher/classes", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem(
              "unified_lms_token"
            )}`,
          },
        }).then(async (response) => {
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.message || "Unable to load classes.");
          }
          return data;
        }),
      ]);

      setClasses(liveData);
      setAssignments(Array.isArray(classResponse) ? classResponse : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateField(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleCreate(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      await liveClassesApi.teacherCreate({
        ...form,
        durationMinutes: Number(form.durationMinutes),
        scheduledAt: new Date(form.scheduledAt).toISOString(),
      });

      setForm({
        title: "",
        description: "",
        teachingId: "",
        scheduledAt: "",
        durationMinutes: 60,
      });

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function startClass(id) {
    try {
      await liveClassesApi.teacherStart(id);
      navigate(`/teacher/live-classes/${id}/room`);
    } catch (err) {
      setError(err.message);
    }
  }

  const scheduled = classes.filter(
    (item) => item.status === "SCHEDULED"
  );

  const live = classes.filter(
    (item) => item.status === "LIVE"
  );

  const completed = classes.filter(
    (item) => item.status === "COMPLETED"
  );

  return (
    <div className="live-page">
      <div className="live-page-heading">
        <div>
          <span className="live-eyebrow">TEACHING TOOLS</span>
          <h1>Live Classes</h1>
          <p>Schedule and conduct interactive online classes.</p>
        </div>

        <div className="live-heading-icon">
          <Radio size={30} />
        </div>
      </div>

      <div className="live-stats">
        <div className="live-stat-card">
          <CalendarDays />
          <div>
            <span>Scheduled</span>
            <strong>{scheduled.length}</strong>
          </div>
        </div>

        <div className="live-stat-card">
          <Video />
          <div>
            <span>Live now</span>
            <strong>{live.length}</strong>
          </div>
        </div>

        <div className="live-stat-card">
          <BarChart3 />
          <div>
            <span>Completed</span>
            <strong>{completed.length}</strong>
          </div>
        </div>
      </div>

      {error && <div className="live-error">{error}</div>}

      <div className="live-create-card">
        <div className="live-section-heading">
          <div>
            <h2>Schedule a live class</h2>
            <p>Create a video classroom for your assigned students.</p>
          </div>
          <Plus size={22} />
        </div>

        <form onSubmit={handleCreate} className="live-form">
          <div className="live-form-grid">
            <label>
              Class title
              <input
                name="title"
                value={form.title}
                onChange={updateField}
                placeholder="Example: Introduction to Python"
                required
              />
            </label>

            <label>
              Assigned class and subject
              <select
                name="teachingId"
                value={form.teachingId}
                onChange={updateField}
                required
              >
                <option value="">Select your class</option>

                {assignments.map((item) => (
                  <option
                    key={item.assignmentId}
                    value={item.assignmentId}
                  >
                    {item.subject} — {item.className} {item.section}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Date and time
              <input
                type="datetime-local"
                name="scheduledAt"
                value={form.scheduledAt}
                onChange={updateField}
                min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                  .toISOString()
                  .slice(0, 16)}
                required
              />
            </label>

            <label>
              Duration
              <select
                name="durationMinutes"
                value={form.durationMinutes}
                onChange={updateField}
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">1 hour</option>
                <option value="90">1 hour 30 minutes</option>
                <option value="120">2 hours</option>
                <option value="180">3 hours</option>
                <option value="240">4 hours</option>
              </select>
            </label>

            <label className="live-full-field">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={updateField}
                placeholder="Enter class details or preparation instructions..."
                rows="3"
              />
            </label>
          </div>

          <button
            type="submit"
            className="live-primary-button"
            disabled={saving}
          >
            <Plus size={18} />
            {saving ? "Scheduling..." : "Schedule class"}
          </button>
        </form>
      </div>

      <div className="live-list-heading">
        <div>
          <h2>Your live classes</h2>
          <p>Manage your upcoming and completed sessions.</p>
        </div>
      </div>

      {loading ? (
        <div className="live-empty">Loading live classes...</div>
      ) : classes.length === 0 ? (
        <div className="live-empty">
          <Radio size={36} />
          <h3>No live classes yet</h3>
          <p>Schedule your first live class using the form above.</p>
        </div>
      ) : (
        <div className="live-class-grid">
          {classes.map((item) => (
            <article className="live-class-card" key={item.id}>
              <div className="live-card-top">
                <span className={`live-status ${item.status.toLowerCase()}`}>
                  {item.status}
                </span>

                <span className="live-duration">
                  <Clock size={14} />
                  {item.durationMinutes} min
                </span>
              </div>

              <h3>{item.title}</h3>

              <p className="live-subject">
                {item.subject} · {item.className} {item.section}
              </p>

              {item.description && (
                <p className="live-description">{item.description}</p>
              )}

              <div className="live-card-info">
                <span>
                  <CalendarDays size={15} />
                  {formatDate(item.scheduledAt)}
                </span>

                <span>
                  <Users size={15} />
                  {item.participantCount || 0} participants
                </span>
              </div>

              <div className="live-card-actions">
                {item.status === "SCHEDULED" && (
                  <button
                    className="live-primary-button"
                    onClick={() => startClass(item.id)}
                  >
                    <Video size={17} />
                    Start class
                  </button>
                )}

                {item.status === "LIVE" && (
                  <button
                    className="live-primary-button live-now-button"
                    onClick={() =>
                      navigate(`/teacher/live-classes/${item.id}/room`)
                    }
                  >
                    <Radio size={17} />
                    Enter classroom
                  </button>
                )}

                <button
                  className="live-secondary-button"
                  onClick={() =>
                    navigate(
                      `/teacher/live-classes/${item.id}/participants`
                    )
                  }
                >
                  <Users size={17} />
                  Participation
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}