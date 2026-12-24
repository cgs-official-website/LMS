import React, { useCallback, useEffect, useState } from "react";
import { Calendar, ExternalLink, Plus, Trash2, Video } from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
} from "../../components/dashboard/DashboardShared";

const STATUS_BADGE = {
  SCHEDULED: "badge-info",
  LIVE: "badge-danger",
  COMPLETED: "badge-success",
  CANCELLED: "badge-neutral",
};

function InstructorLiveClasses() {
  const [data, setData] = useState({ courses: [], sessions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState("");

  const [form, setForm] = useState({
    courseId: "",
    title: "",
    description: "",
    platform: "GOOGLE_MEET",
    meetingUrl: "",
    scheduledAt: "",
    durationMinutes: "60",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await instructorApi.listLiveSessions();
      setData(result);
      setForm((prev) => ({ ...prev, courseId: prev.courseId || result.courses[0]?.id || "" }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load live classes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await instructorApi.createLiveSession({
        ...form,
        durationMinutes: Number(form.durationMinutes) || 60,
      });
      setOpen(false);
      setForm((prev) => ({ ...prev, title: "", description: "", meetingUrl: "", scheduledAt: "" }));
      showToast("Live session scheduled and enrolled learners notified!");
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to schedule session.");
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await instructorApi.updateLiveSessionStatus(id, status);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not update status.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this live session?")) return;
    try {
      await instructorApi.deleteLiveSession(id);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete session.");
    }
  };

  if (loading) return <LoadingState label="Loading live class schedule..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      {toast && <div className="dash-alert success">{toast}</div>}

      <div className="dash-page-header">
        <div>
          <h1>Live Class Management</h1>
          <p>Schedule Zoom, Google Meet, or Jitsi sessions and notify enrolled learners automatically.</p>
        </div>
        <button
          type="button"
          className="dash-btn dash-btn-accent"
          onClick={() => setOpen(true)}
          disabled={data.courses.length === 0}
        >
          <Plus size={16} /> Schedule Live Class
        </button>
      </div>

      {data.sessions.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No live classes scheduled"
          description="Connect Zoom, Google Meet, or Jitsi links to host interactive Q&A or workshops."
          action={
            data.courses.length > 0 && (
              <button type="button" className="dash-btn dash-btn-primary" onClick={() => setOpen(true)}>
                <Plus size={15} /> Schedule First Session
              </button>
            )
          }
        />
      ) : (
        <div className="dash-course-grid">
          {data.sessions.map((s) => (
            <div className="dash-card" key={s.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <span className={`dash-badge ${STATUS_BADGE[s.status] || "badge-neutral"}`}>{s.status}</span>
                <span className="dash-pill">{s.platform.replace("_", " ")}</span>
              </div>
              <h3 style={{ fontSize: 16, color: "#1D356D", margin: 0 }}>{s.title}</h3>
              <span className="dash-pill accent" style={{ alignSelf: "flex-start" }}>{s.course.title}</span>
              {s.description && <p style={{ fontSize: 13, color: "#606D85", margin: 0 }}>{s.description}</p>}
              <div style={{ fontSize: 12.5, color: "#4B5770", display: "flex", alignItems: "center", gap: 6 }}>
                <Calendar size={14} color="#C23E73" />
                {new Date(s.scheduledAt).toLocaleString()} · {s.durationMinutes} min
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto", paddingTop: 10, borderTop: "1px solid #F0F2F7" }}>
                <a href={s.meetingUrl} target="_blank" rel="noreferrer" className="dash-btn dash-btn-primary dash-btn-sm">
                  <ExternalLink size={13} /> Open Link
                </a>
                {s.status === "SCHEDULED" && (
                  <button type="button" className="dash-btn dash-btn-outline dash-btn-sm" onClick={() => handleStatus(s.id, "LIVE")}>
                    Mark Live
                  </button>
                )}
                {s.status === "LIVE" && (
                  <button type="button" className="dash-btn dash-btn-outline dash-btn-sm" onClick={() => handleStatus(s.id, "COMPLETED")}>
                    Complete
                  </button>
                )}
                <button type="button" className="dash-icon-btn danger" onClick={() => handleDelete(s.id)} style={{ marginLeft: "auto" }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Live Class" width={580}>
        <form onSubmit={handleCreate}>
          <div className="dash-field">
            <label>Course *</label>
            <select className="dash-select" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} required>
              {data.courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          <div className="dash-field">
            <label>Session Title *</label>
            <input className="dash-input" placeholder="e.g., Live Doubt Clearing & Code Review" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label>Platform</label>
              <select className="dash-select" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
                <option value="GOOGLE_MEET">Google Meet</option>
                <option value="ZOOM">Zoom</option>
                <option value="JITSI">Jitsi Meet</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="dash-field">
              <label>Duration (Minutes)</label>
              <input type="number" min="10" className="dash-input" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
            </div>
          </div>
          <div className="dash-field">
            <label>Meeting URL *</label>
            <input type="url" className="dash-input" placeholder="https://meet.google.com/..." value={form.meetingUrl} onChange={(e) => setForm({ ...form, meetingUrl: e.target.value })} required />
          </div>
          <div className="dash-field">
            <label>Date & Time *</label>
            <input type="datetime-local" className="dash-input" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} required />
          </div>
          <div className="dash-field">
            <label>Agenda / Notes</label>
            <textarea className="dash-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="dash-modal-actions">
            <button type="button" className="dash-btn dash-btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="dash-btn dash-btn-primary">Schedule Session</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default InstructorLiveClasses;
