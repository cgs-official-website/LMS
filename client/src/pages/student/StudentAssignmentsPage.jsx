import { useEffect, useMemo, useState } from "react";

import {
  ClipboardList,
  CalendarDays,
  CheckCircle,
  Clock,
  Award,
  MessageSquare,
  Search,
  RefreshCw,
  AlertCircle,
  X,
  Filter,
  BookOpen,
  Send,
  FileText,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/student.css";
import "../../styles/student/student-assignments.css";

const FILTERS = [
  "ALL",
  "PENDING",
  "SUBMITTED",
  "OVERDUE",
  "LATE",
  "GRADED",
];

function errMsg(err) {
  return (
    err.response?.data?.message ||
    "Something went wrong. Please try again."
  );
}

function formatDate(value) {
  if (!value) return "No due date";

  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getStatus(assignment) {
  if (assignment.status) {
    return assignment.status.toUpperCase();
  }

  if (assignment.graded) return "GRADED";
  if (assignment.submitted) return "SUBMITTED";

  if (
    assignment.dueDate &&
    new Date() > new Date(assignment.dueDate)
  ) {
    return "OVERDUE";
  }

  return "PENDING";
}

function getStatusLabel(status) {
  const labels = {
    PENDING: "Pending",
    SUBMITTED: "Submitted",
    OVERDUE: "Overdue",
    LATE: "Submitted Late",
    GRADED: "Graded",
  };

  return labels[status] || status;
}

function EmptyState({ filtered }) {
  return (
    <div className="student-assignment-empty">
      <div className="student-assignment-empty-icon">
        <ClipboardList size={34} />
      </div>

      <h3>
        {filtered
          ? "No matching assignments"
          : "No assignments yet"}
      </h3>

      <p>
        {filtered
          ? "Try changing your search or selecting another status."
          : "Your teachers have not published any assignments for your class yet."}
      </p>
    </div>
  );
}

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");

  const [drafts, setDrafts] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [submittingId, setSubmittingId] = useState(null);

  async function loadAssignments() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/student/assignments");

      setAssignments(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAssignments();
  }, []);

  const statistics = useMemo(() => {
    return {
      total: assignments.length,

      pending: assignments.filter(
        (a) => getStatus(a) === "PENDING"
      ).length,

      submitted: assignments.filter(
        (a) => a.submitted
      ).length,

      overdue: assignments.filter(
        (a) => getStatus(a) === "OVERDUE"
      ).length,

      graded: assignments.filter(
        (a) => a.graded
      ).length,
    };
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return assignments.filter((assignment) => {
      const matchesSearch = [
        assignment.title,
        assignment.description,
        assignment.subject,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesFilter =
        activeFilter === "ALL" ||
        getStatus(assignment) === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [assignments, search, activeFilter]);

  async function handleSubmit(id) {
    const answer = (drafts[id] || "").trim();

    setMessage("");
    setError("");

    if (!answer) {
      setError("Please write your answer before submitting.");
      return;
    }

    if (answer.length > 20000) {
      setError("Your answer cannot exceed 20,000 characters.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to submit this assignment? You cannot edit or resubmit it afterwards."
    );

    if (!confirmed) return;

    setSubmittingId(id);

    try {
      await api.post(`/student/assignments/${id}/submit`, {
        content: answer,
      });

      setMessage("Assignment submitted successfully!");

      setDrafts((previous) => ({
        ...previous,
        [id]: "",
      }));

      await loadAssignments();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <main className="student-assignments-page">

      {/* PAGE HEADER */}

      <header className="student-assignment-header">
        <div>
          <span className="student-assignment-eyebrow">
            YOUR ACADEMIC WORK
          </span>

          <h1>My Assignments</h1>

          <p>
            View your assignments, submit your answers and
            track your academic performance.
          </p>
        </div>

        <div className="student-assignment-header-icon">
          <ClipboardList size={32} />
        </div>
      </header>

      {/* NOTIFICATIONS */}

      {message && (
        <div className="student-assignment-alert success">
          <CheckCircle size={19} />
          <span>{message}</span>

          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Close message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {error && (
        <div className="student-assignment-alert error">
          <AlertCircle size={19} />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Close error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <section className="student-assignment-stats">

        <article className="student-assignment-stat">
          <div className="student-assignment-stat-icon purple">
            <ClipboardList size={22} />
          </div>

          <div>
            <span>Total Assignments</span>
            <strong>{statistics.total}</strong>
          </div>
        </article>

        <article className="student-assignment-stat">
          <div className="student-assignment-stat-icon amber">
            <Clock size={22} />
          </div>

          <div>
            <span>Pending</span>
            <strong>{statistics.pending}</strong>
          </div>
        </article>

        <article className="student-assignment-stat">
          <div className="student-assignment-stat-icon blue">
            <CheckCircle size={22} />
          </div>

          <div>
            <span>Submitted</span>
            <strong>{statistics.submitted}</strong>
          </div>
        </article>

        <article className="student-assignment-stat">
          <div className="student-assignment-stat-icon berry">
            <Award size={22} />
          </div>

          <div>
            <span>Graded</span>
            <strong>{statistics.graded}</strong>
          </div>
        </article>

      </section>

      {/* SEARCH AND FILTER */}

      <section className="student-assignment-toolbar">

        <div className="student-assignment-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search assignments or subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button
          type="button"
          className="student-assignment-refresh"
          onClick={loadAssignments}
          disabled={loading}
          title="Refresh assignments"
        >
          <RefreshCw
            size={18}
            className={loading ? "assignment-spinning" : ""}
          />
        </button>

      </section>

      {/* STATUS FILTERS */}

      <section className="student-assignment-filters">

        <div className="student-assignment-filter-heading">
          <Filter size={17} />
          <span>Filter by status</span>
        </div>

        <div className="student-assignment-filter-buttons">

          {FILTERS.map((filter) => (
            <button
              type="button"
              key={filter}
              className={
                activeFilter === filter ? "active" : ""
              }
              onClick={() => setActiveFilter(filter)}
            >
              {filter === "ALL"
                ? "All"
                : getStatusLabel(filter)}
            </button>
          ))}

        </div>
      </section>

      {/* ASSIGNMENT LIST HEADING */}

      <div className="student-assignment-results-heading">
        <div>
          <h2>Assignment List</h2>

          <p>
            {filteredAssignments.length} assignment
            {filteredAssignments.length !== 1 ? "s" : ""} found
          </p>
        </div>
      </div>

      {/* LOADING */}

      {loading ? (
        <div className="student-assignment-loading">
          <RefreshCw
            size={26}
            className="assignment-spinning"
          />

          <p>Loading your assignments...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <EmptyState
          filtered={
            Boolean(search) || activeFilter !== "ALL"
          }
        />
      ) : (

        /* ASSIGNMENT CARDS */

        <section className="student-assignment-list">

          {filteredAssignments.map((assignment) => {
            const status = getStatus(assignment);

            return (
              <article
                className="student-assignment-card"
                key={assignment.id}
              >

                {/* CARD HEADER */}

                <div className="student-assignment-card-header">

                  <div className="student-assignment-title-group">

                    <span className="student-assignment-subject">
                      <BookOpen size={14} />
                      {assignment.subject || "General"}
                    </span>

                    <h3>{assignment.title}</h3>

                  </div>

                  <span
                    className={`student-assignment-status ${status.toLowerCase()}`}
                  >
                    {getStatusLabel(status)}
                  </span>

                </div>

                {/* DESCRIPTION */}

                <p className="student-assignment-description">
                  {assignment.description ||
                    "No additional instructions provided."}
                </p>

                {/* INFORMATION */}

                <div className="student-assignment-information">

                  <div>
                    <CalendarDays size={16} />

                    <span>
                      Due: {formatDate(assignment.dueDate)}
                    </span>
                  </div>

                  <div>
                    <Award size={16} />

                    <span>
                      Maximum marks: {assignment.maxMarks}
                    </span>
                  </div>

                </div>

                {/* SUBMITTED ASSIGNMENT */}

                {assignment.submitted ? (

                  <div className="student-assignment-submission">

                    <div className="student-assignment-submission-success">
                      <CheckCircle size={19} />

                      <div>
                        <strong>Submission completed</strong>

                        <span>
                          Submitted on{" "}
                          {formatDate(assignment.submittedAt)}
                        </span>
                      </div>
                    </div>

                    {/* MARKS */}

                    <div className="student-assignment-marks">

                      <div className="student-assignment-marks-icon">
                        <Award size={23} />
                      </div>

                      <div>
                        <span>Assignment Result</span>

                        {assignment.graded ? (
                          <strong>
                            {assignment.marksAwarded} /{" "}
                            {assignment.maxMarks}
                          </strong>
                        ) : (
                          <strong className="awaiting">
                            Awaiting evaluation
                          </strong>
                        )}
                      </div>

                    </div>

                    {/* FEEDBACK */}

                    {assignment.graded && (
                      <div className="student-assignment-feedback">

                        <h4>
                          <MessageSquare size={17} />
                          Teacher Feedback
                        </h4>

                        <p>
                          {assignment.feedback ||
                            "Your teacher has not provided additional feedback."}
                        </p>

                      </div>
                    )}

                  </div>

                ) : status === "OVERDUE" ? (

                  <div className="student-assignment-overdue-message">
                    <AlertCircle size={19} />

                    <span>
                      The submission deadline has passed.
                      Contact your teacher if you need assistance.
                    </span>
                  </div>

                ) : (

                  /* SUBMISSION FORM */

                  <div className="student-assignment-submit">

                    <div className="student-assignment-submit-heading">

                      <div>
                        <FileText size={19} />
                        <h4>Your Answer</h4>
                      </div>

                      <span>
                        {(drafts[assignment.id] || "").length}/20000
                      </span>

                    </div>

                    <textarea
                      rows={5}
                      maxLength={20000}
                      placeholder="Write your assignment answer here..."
                      value={drafts[assignment.id] || ""}
                      onChange={(e) =>
                        setDrafts((previous) => ({
                          ...previous,
                          [assignment.id]: e.target.value,
                        }))
                      }
                    />

                    <div className="student-assignment-submit-footer">

                      <p>
                        Review your answer before submitting.
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          handleSubmit(assignment.id)
                        }
                        disabled={
                          submittingId === assignment.id ||
                          !(drafts[assignment.id] || "").trim()
                        }
                      >
                        {submittingId === assignment.id ? (
                          <>
                            <RefreshCw
                              size={16}
                              className="assignment-spinning"
                            />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Send size={16} />
                            Submit Assignment
                          </>
                        )}
                      </button>

                    </div>

                  </div>

                )}

              </article>
            );
          })}

        </section>
      )}

    </main>
  );
}