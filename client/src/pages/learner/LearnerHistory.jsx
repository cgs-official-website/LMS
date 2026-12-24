import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, ClipboardList, HelpCircle, History } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
} from "../../components/dashboard/DashboardShared";

const TYPE_META = {
  LESSON: { icon: CheckCircle2, color: "#269B72", bg: "#E5F6EE", label: "Lesson" },
  QUIZ: { icon: HelpCircle, color: "#52366F", bg: "#F2ECF7", label: "Quiz" },
  ASSIGNMENT: { icon: ClipboardList, color: "#C23E73", bg: "#FBEAF1", label: "Assignment" },
  ENROLLMENT: { icon: BookOpen, color: "#1D356D", bg: "#EAEFF9", label: "Enrollment" },
};

function LearnerHistory() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setEvents(await learnerApi.getHistory());
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load learning history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  if (loading) return <LoadingState label="Loading your learning timeline..." />;
  if (error) return <ErrorState message={error} onRetry={loadHistory} />;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Learning History</h1>
          <p>A timeline of your completed lessons, quiz attempts, submissions, and enrollments.</p>
        </div>
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={History}
          title="No learning activity yet"
          description="Enroll in a course and complete lessons or quizzes to build your learning history."
        />
      ) : (
        <div className="dash-card">
          {events.map((ev) => {
            const meta = TYPE_META[ev.type] || TYPE_META.LESSON;
            const Icon = meta.icon;
            return (
              <div
                key={ev.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "14px 0",
                  borderBottom: "1px solid #F1F4F9",
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    background: meta.bg,
                    color: meta.color,
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: 13.5, color: "#1D356D" }}>{ev.title}</strong>
                  <small style={{ color: "#748096" }}>
                    {ev.courseTitle} · {ev.detail}
                  </small>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: 11.5, color: "#7E8A9F", marginBottom: 4 }}>{formatDate(ev.date)}</div>
                  <Link to={`/learner/courses/${ev.courseId}`} className="dash-btn dash-btn-outline dash-btn-sm">
                    Open
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default LearnerHistory;
