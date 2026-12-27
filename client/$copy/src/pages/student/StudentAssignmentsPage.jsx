import { useEffect, useState } from "react";
import {
  ClipboardList,
  CalendarDays,
  CheckCircle,
  Clock,
  Award,
  MessageSquare,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/student.css";
function errMsg(err) {
  return err.response?.data?.message || "Something went wrong";
}

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submittingId, setSubmittingId] = useState(null);

  async function load() {
    const { data } = await api.get("/student/assignments");
    setAssignments(data);
  }

  useEffect(() => {
    load().catch((err) => setError(errMsg(err)));
  }, []);

  async function handleSubmit(id) {
    setMessage("");
    setError("");

    if (!(drafts[id] || "").trim()) {
      setError("Please write your answer before submitting.");
      return;
    }

    setSubmittingId(id);

    try {
      await api.post(`/student/assignments/${id}/submit`, {
        content: drafts[id],
      });

      setMessage("Assignment submitted successfully!");

      setDrafts((previous) => ({
        ...previous,
        [id]: "",
      }));

      await load();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSubmittingId(null);
    }
  }

  if (!assignments && !error) {
    return <p>Loading assignments...</p>;
  }

  return (
    <div className="student-assignments-page">

      {/* PAGE HEADER */}
      <div className="page-header">
        <div>
          <h1>My Assignments</h1>
          <p>View assignments, submit answers and track your marks.</p>
        </div>

        <ClipboardList size={32} />
      </div>

      {/* MESSAGES */}
      {message && (
        <div className="success">
          {message}
        </div>
      )}

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      {/* SUMMARY */}
      {assignments && (
        <div className="assignment-summary">

          <div className="summary-card">
            <ClipboardList size={23} />
            <div>
              <h3>{assignments.length}</h3>
              <p>Total Assignments</p>
            </div>
          </div>

          <div className="summary-card">
            <CheckCircle size={23} />
            <div>
              <h3>
                {assignments.filter((a) => a.submitted).length}
              </h3>
              <p>Submitted</p>
            </div>
          </div>

          <div className="summary-card">
            <Clock size={23} />
            <div>
              <h3>
                {assignments.filter((a) => !a.submitted).length}
              </h3>
              <p>Pending</p>
            </div>
          </div>

          <div className="summary-card">
            <Award size={23} />
            <div>
              <h3>
                {assignments.filter((a) => a.graded).length}
              </h3>
              <p>Graded</p>
            </div>
          </div>

        </div>
      )}

      {/* ASSIGNMENT LIST */}
      <div className="assignment-list">

        {assignments?.length === 0 && (
          <div className="empty-state">
            <ClipboardList size={40} />
            <h3>No assignments yet</h3>
            <p>Your teacher has not published any assignments.</p>
          </div>
        )}

        {assignments?.map((a) => {
          const overdue =
            a.dueDate && new Date() > new Date(a.dueDate);

          return (
            <div className="assignment-card" key={a.id}>

              {/* CARD HEADER */}
              <div className="assignment-card-header">
                <div>
                  <span className="assignment-subject">
                    {a.subject}
                  </span>

                  <h2>{a.title}</h2>
                </div>

                <span
                  className={`assignment-status ${
                    a.graded
                      ? "graded"
                      : a.submitted
                      ? "submitted"
                      : overdue
                      ? "overdue"
                      : "pending"
                  }`}
                >
                  {a.graded
                    ? "Graded"
                    : a.submitted
                    ? "Submitted"
                    : overdue
                    ? "Overdue"
                    : "Pending"}
                </span>
              </div>

              {/* DESCRIPTION */}
              <p className="assignment-description">
                {a.description}
              </p>

              {/* DUE DATE */}
              <div className="assignment-due-date">
                <CalendarDays size={17} />

                <span>
                  Due:{" "}
                  {a.dueDate
                    ? new Date(a.dueDate).toLocaleString()
                    : "No due date"}
                </span>
              </div>

              {/* SUBMISSION SECTION */}
              {a.submitted ? (
                <div className="submission-details">

                  <div className="submission-success">
                    <CheckCircle size={19} />

                    <span>
                      Submitted on{" "}
                      {new Date(a.submittedAt).toLocaleString()}
                    </span>
                  </div>

                  {/* MARKS */}
                  <div className="assignment-marks">
                    <Award size={22} />

                    <div>
                      <h3>Assignment Marks</h3>

                      {a.graded ? (
                        <strong>
                          {a.marksAwarded} / {a.maxMarks}
                        </strong>
                      ) : (
                        <strong>Awaiting evaluation</strong>
                      )}
                    </div>
                  </div>

                  {/* FEEDBACK */}
                  {a.graded && a.feedback && (
                    <div className="assignment-feedback">
                      <h3>
                        <MessageSquare size={18} />
                        Teacher Feedback
                      </h3>

                      <p>{a.feedback}</p>
                    </div>
                  )}

                  {a.graded && !a.feedback && (
                    <p className="muted">
                      No additional feedback provided.
                    </p>
                  )}

                </div>
              ) : overdue ? (
                <div className="overdue-message">
                  The submission deadline has passed.
                </div>
              ) : (
                <div className="assignment-submit-form">

                  <label>Your Answer</label>

                  <textarea
                    rows="5"
                    placeholder="Write your assignment answer here..."
                    value={drafts[a.id] || ""}
                    onChange={(e) =>
                      setDrafts((previous) => ({
                        ...previous,
                        [a.id]: e.target.value,
                      }))
                    }
                  />

                  <button
                    onClick={() => handleSubmit(a.id)}
                    disabled={
                      submittingId === a.id ||
                      !(drafts[a.id] || "").trim()
                    }
                  >
                    {submittingId === a.id
                      ? "Submitting..."
                      : "Submit Assignment"}
                  </button>

                </div>
              )}

            </div>
          );
        })}

      </div>
    </div>
  );
}