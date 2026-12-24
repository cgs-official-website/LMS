import React, { useCallback, useEffect, useState } from "react";
import { Megaphone, Send } from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
} from "../../components/dashboard/DashboardShared";

function InstructorAnnouncements() {
  const [data, setData] = useState({ courses: [], announcements: [] });
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await instructorApi.listAnnouncements();
      setData(result);
      setCourseId((prev) => prev || result.courses[0]?.id || "");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load announcements.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!courseId) return;
    setSubmitting(true);
    setFeedback("");
    try {
      const res = await instructorApi.createAnnouncement(courseId, { title, message });
      setTitle("");
      setMessage("");
      setFeedback(`Announcement broadcasted to ${res.notifiedCount} enrolled learner(s).`);
      loadAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to post announcement.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading announcements..." />;
  if (error) return <ErrorState message={error} onRetry={loadAnnouncements} />;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Announcements</h1>
          <p>Keep learners informed with new lessons, live sessions, and study tips.</p>
        </div>
      </div>

      {feedback && <div className="dash-alert success">{feedback}</div>}

      <div className="dash-grid-main-side">
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>Sent Announcements</h3>
              <p>History of updates across all your courses</p>
            </div>
          </div>

          {data.announcements.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No announcements sent yet"
              description="Use the composer to send your first update to learners."
            />
          ) : (
            data.announcements.map((item) => (
              <div className="inst-announcement-item" key={item.id}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <span className="dash-pill accent">{item.courseTitle}</span>
                  <small style={{ color: "#748096" }}>{formatDate(item.createdAt)}</small>
                </div>
                <h4>{item.title}</h4>
                <p>{item.message}</p>
              </div>
            ))
          )}
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <h3>New Broadcast</h3>
              <p>Sends instant notifications to enrolled learners</p>
            </div>
          </div>

          {data.courses.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="Create a course first"
              description="You need at least one course before posting announcements."
            />
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="dash-field">
                <label>Target Course</label>
                <select
                  className="dash-select"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                >
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="dash-field">
                <label>Headline</label>
                <input
                  className="dash-input"
                  placeholder="e.g., Week 2 study checklist is live"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="dash-field">
                <label>Message</label>
                <textarea
                  className="dash-textarea"
                  placeholder="Share details with your enrolled learners..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="dash-btn dash-btn-accent" disabled={submitting}>
                <Send size={15} /> {submitting ? "Sending..." : "Send Announcement"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default InstructorAnnouncements;
