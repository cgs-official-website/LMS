import React, { useCallback, useEffect, useState } from "react";
import { Calendar, ExternalLink, Video } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/dashboard/DashboardShared";

const STATUS_BADGE = {
  SCHEDULED: "badge-info",
  LIVE: "badge-danger",
  COMPLETED: "badge-success",
  CANCELLED: "badge-neutral",
};

function LearnerLiveClasses() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSessions(await learnerApi.listLiveSessions());
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load live classes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingState label="Loading upcoming live sessions..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Live Classes</h1>
          <p>Join interactive sessions hosted by your course instructors on Zoom, Google Meet, or Jitsi.</p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No live classes scheduled"
          description="Upcoming live sessions for your enrolled courses will appear here."
        />
      ) : (
        <div className="dash-course-grid">
          {sessions.map((s) => (
            <div className="dash-card" key={s.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span className={`dash-badge ${STATUS_BADGE[s.status] || "badge-neutral"}`}>{s.status}</span>
                <span className="dash-pill">{s.platform.replace("_", " ")}</span>
              </div>
              <h3 style={{ fontSize: 16, color: "#1D356D", margin: 0 }}>{s.title}</h3>
              <span className="dash-pill accent" style={{ alignSelf: "flex-start" }}>{s.course.title}</span>
              <small style={{ color: "#52366F", fontWeight: 600 }}>Hosted by {s.instructor.name}</small>
              {s.description && <p style={{ fontSize: 13, color: "#606D85", margin: 0 }}>{s.description}</p>}
              <div style={{ fontSize: 12.5, color: "#4B5770", display: "flex", alignItems: "center", gap: 6 }}>
                <Calendar size={14} color="#C23E73" />
                {new Date(s.scheduledAt).toLocaleString()} · {s.durationMinutes} min
              </div>
              {s.status !== "CANCELLED" && (
                <a
                  href={s.meetingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="dash-btn dash-btn-accent dash-btn-sm"
                  style={{ marginTop: "auto", alignSelf: "flex-start" }}
                >
                  <ExternalLink size={14} /> {s.status === "LIVE" ? "Join Now" : "Open Meeting Link"}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default LearnerLiveClasses;
