import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Send } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
  Modal,
} from "../../components/dashboard/DashboardShared";

function LearnerAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [submitModal, setSubmitModal] = useState({
    open: false,
    assignment: null,
    content: "",
    attachmentUrl: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setAssignments(await learnerApi.listAssignments());
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load assignments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await learnerApi.submitAssignment(submitModal.assignment.id, {
        content: submitModal.content,
        attachmentUrl: submitModal.attachmentUrl,
      });
      setSubmitModal({ open: false, assignment: null, content: "", attachmentUrl: "" });
      setToast("Assignment submitted successfully!");
      setTimeout(() => setToast(""), 3000);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not submit assignment.");
    }
  };

  if (loading) return <LoadingState label="Loading your assignments..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      {toast && <div className="dash-alert success">{toast}</div>}

      <div className="dash-page-header">
        <div>
          <h1>My Assignments</h1>
          <p>View coursework from your instructors, submit answers, and check your feedback.</p>
        </div>
        <span className="dash-badge badge-info">{assignments.length} Assigned</span>
      </div>

      {assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments right now"
          description="Assignments published inside your enrolled courses will show up here."
        />
      ) : (
        assignments.map((a) => {
          const sub = a.submission;
          const graded = sub && sub.marksAwarded !== null;
          return (
            <div className="dash-card" key={a.id} style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                    <span className="dash-pill accent">{a.courseTitle}</span>
                    <span className="dash-pill">Max {a.maxMarks} marks</span>
                    {a.dueDate && <span className="dash-pill">Due {formatDate(a.dueDate)}</span>}
                  </div>
                  <h3 style={{ fontSize: 17, color: "#1D356D", margin: "4px 0 6px" }}>{a.title}</h3>
                  <p style={{ fontSize: 13.5, color: "#526078", lineHeight: 1.6, margin: 0 }}>{a.description}</p>
                </div>

                <div style={{ textAlign: "right" }}>
                  {graded ? (
                    <span className="dash-badge badge-success">
                      <CheckCircle2 size={13} /> Score: {sub.marksAwarded}/{a.maxMarks}
                    </span>
                  ) : sub ? (
                    <span className="dash-badge badge-info">Submitted · Pending Review</span>
                  ) : (
                    <span className="dash-badge badge-warning">Not Submitted</span>
                  )}
                  <div style={{ marginTop: 10 }}>
                    <button
                      type="button"
                      className="dash-btn dash-btn-primary dash-btn-sm"
                      onClick={() =>
                        setSubmitModal({
                          open: true,
                          assignment: a,
                          content: sub?.content || "",
                          attachmentUrl: sub?.attachmentUrl || "",
                        })
                      }
                    >
                      <Send size={13} /> {sub ? "Update Submission" : "Submit Work"}
                    </button>
                  </div>
                </div>
              </div>

              {graded && sub.feedback && (
                <div
                  style={{
                    marginTop: 14,
                    padding: "12px 16px",
                    background: "#ECFDF3",
                    border: "1px solid #ABEFC6",
                    borderRadius: 10,
                    fontSize: 13,
                    color: "#065F46",
                  }}
                >
                  <strong>Instructor Feedback:</strong> {sub.feedback}
                </div>
              )}
            </div>
          );
        })
      )}

      <Modal
        open={submitModal.open}
        onClose={() => setSubmitModal({ open: false, assignment: null, content: "", attachmentUrl: "" })}
        title={submitModal.assignment?.title || "Submit Assignment"}
        subtitle="Write your answer and optionally attach a link (GitHub, Drive, Figma, etc.)."
        width={600}
      >
        <form onSubmit={handleSubmit}>
          <div className="dash-field">
            <label>Your Answer / Summary *</label>
            <textarea
              className="dash-textarea"
              style={{ minHeight: 140 }}
              placeholder="Share your completed solution or notes..."
              value={submitModal.content}
              onChange={(e) => setSubmitModal({ ...submitModal, content: e.target.value })}
              required
            />
          </div>
          <div className="dash-field">
            <label>Attachment URL (optional)</label>
            <input
              type="url"
              className="dash-input"
              placeholder="https://github.com/..."
              value={submitModal.attachmentUrl}
              onChange={(e) => setSubmitModal({ ...submitModal, attachmentUrl: e.target.value })}
            />
          </div>
          <div className="dash-modal-actions">
            <button
              type="button"
              className="dash-btn dash-btn-outline"
              onClick={() => setSubmitModal({ open: false, assignment: null, content: "", attachmentUrl: "" })}
            >
              Cancel
            </button>
            <button type="submit" className="dash-btn dash-btn-accent">
              <Send size={14} /> Submit Assignment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default LearnerAssignments;
