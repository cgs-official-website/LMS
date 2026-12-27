import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MessageSquare, Send } from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  AvatarInitials,
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
} from "../../components/dashboard/DashboardShared";

function InstructorDiscussions() {
  const [data, setData] = useState({ courses: [], discussions: [] });
  const [courseFilter, setCourseFilter] = useState("");
  const [replyText, setReplyText] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await instructorApi.listDiscussions(courseFilter ? { courseId: courseFilter } : {});
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load discussions.");
    } finally {
      setLoading(false);
    }
  }, [courseFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReply = async (e, discussionId) => {
    e.preventDefault();
    const text = replyText[discussionId]?.trim();
    if (!text) return;
    try {
      await instructorApi.replyDiscussion(discussionId, text);
      setReplyText((prev) => ({ ...prev, [discussionId]: "" }));
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to post reply.");
    }
  };

  const handleResolve = async (id, current) => {
    try {
      await instructorApi.resolveDiscussion(id, !current);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not update status.");
    }
  };

  if (loading) return <LoadingState label="Loading learner Q&A threads..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Course Discussions & Q&A</h1>
          <p>Answer learner questions and resolve threads across all your courses.</p>
        </div>
      </div>

      <div className="dash-toolbar">
        <select
          className="dash-select"
          style={{ width: 260 }}
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">All Courses</option>
          {data.courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
        <span className="dash-badge badge-info">{data.discussions.length} Threads</span>
      </div>

      {data.discussions.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No learner questions yet"
          description="Questions asked inside your course player Q&A tab will appear here."
        />
      ) : (
        data.discussions.map((d) => (
          <div className="dash-card" key={d.id} style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
              <div className="dash-user-cell">
                <AvatarInitials name={d.author.name} size={36} />
                <div>
                  <strong>{d.author.name}</strong>
                  <small>{d.course.title} · {formatDate(d.createdAt)}</small>
                </div>
              </div>
              <button
                type="button"
                className={`dash-btn dash-btn-sm ${d.isResolved ? "dash-btn-mint" : "dash-btn-outline"}`}
                onClick={() => handleResolve(d.id, d.isResolved)}
              >
                <CheckCircle2 size={14} /> {d.isResolved ? "Resolved" : "Mark Resolved"}
              </button>
            </div>

            <h3 style={{ fontSize: 16, color: "#1D356D", margin: "6px 0" }}>{d.title}</h3>
            <p style={{ fontSize: 13.5, color: "#3B4963", lineHeight: 1.65, margin: "0 0 14px" }}>{d.body}</p>

            {d.replies.length > 0 && (
              <div style={{ borderLeft: "3px solid #E6EAF2", paddingLeft: 14, marginBottom: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                {d.replies.map((r) => (
                  <div key={r.id} style={{ background: r.author.role === "INSTRUCTOR" ? "#FBF6FA" : "#F8FAFD", padding: "10px 14px", borderRadius: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 4 }}>
                      <strong style={{ color: "#1D356D" }}>
                        {r.author.name} {r.author.role === "INSTRUCTOR" && <span className="dash-pill accent">Instructor</span>}
                      </strong>
                      <span style={{ color: "#8492A6" }}>{formatDate(r.createdAt)}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: "#2E3B56" }}>{r.body}</p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={(e) => handleReply(e, d.id)} style={{ display: "flex", gap: 10 }}>
              <input
                className="dash-input"
                placeholder="Write a helpful reply to the learner..."
                value={replyText[d.id] || ""}
                onChange={(e) => setReplyText((prev) => ({ ...prev, [d.id]: e.target.value }))}
              />
              <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm">
                <Send size={14} /> Reply
              </button>
            </form>
          </div>
        ))
      )}
    </div>
  );
}

export default InstructorDiscussions;
