import { useEffect, useState } from "react";

import {
  TrendingUp,
  Users,
  AlertTriangle,
  CheckCircle,
  Search,
  BellRing,
  LoaderCircle,
  Activity,
  ClipboardList,
  CalendarCheck,
  GraduationCap,
  X,
} from "lucide-react";

import api from "../../../services/api";
import "../../../styles/teacher-performance.css";

export default function Performance() {
  const [classes, setClasses] = useState([]);
  const [selectedTeachingId, setSelectedTeachingId] = useState("");

  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifying, setNotifying] = useState(false);

  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load teacher's assigned classes
  useEffect(() => {
    const loadClasses = async () => {
  try {
    setLoading(true);

    const response = await api.get("/teacher/classes");

    const classList = Array.isArray(response.data)
      ? response.data
      : response.data?.classes || [];

    setClasses(classList);

    if (classList.length > 0) {
      setSelectedTeachingId(classList[0].assignmentId);
    } else {
      setSelectedTeachingId("");
    }
  } catch (error) {
    console.error("Failed to load teacher classes:", error);
    setClasses([]);
    setSelectedTeachingId("");
    setError("Unable to load your assigned classes.");
  } finally {
    setLoading(false);
  }
};

    loadClasses();
  }, []);

  // Load performance when selected class changes
  useEffect(() => {
    if (!selectedTeachingId) return;

    async function loadPerformance() {
      try {
        setLoading(true);
        setError("");
        setSuccess("");

        const response = await api.get(
          `/teacher/performance/${selectedTeachingId}`
        );

        setPerformance(response.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load student performance."
        );
        setPerformance(null);
      } finally {
        setLoading(false);
      }
    }

    loadPerformance();
  }, [selectedTeachingId]);

  // Notify all at-risk students
  async function notifyAtRiskStudents() {
    if (!selectedTeachingId) return;

    try {
      setNotifying(true);
      setError("");
      setSuccess("");

      const response = await api.post(
        `/teacher/performance/${selectedTeachingId}/notify`,
        { studentIds: [] }
      );

      setSuccess(
        `${response.data.sent} notification(s) sent successfully. ${response.data.skipped} skipped because an alert was already sent within 24 hours.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send performance alerts."
      );
    } finally {
      setNotifying(false);
    }
  }

  // Notify a selected student
  async function notifyStudent(studentId) {
    try {
      setNotifying(true);
      setError("");
      setSuccess("");

      const response = await api.post(
        `/teacher/performance/${selectedTeachingId}/notify`,
        { studentIds: [studentId] }
      );

      setSuccess(
        `${response.data.sent} notification(s) sent. ${response.data.skipped} skipped.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to notify student."
      );
    } finally {
      setNotifying(false);
    }
  }

  const students = performance?.students || [];
  const summary = performance?.summary || {};

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      String(student.rollNumber)
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesRisk =
      riskFilter === "ALL" || student.risk === riskFilter;

    return matchesSearch && matchesRisk;
  });

  if (loading && !performance) {
    return (
      <div className="performance-loading">
        <LoaderCircle size={30} className="performance-spinner" />
        <p>Loading student performance...</p>
      </div>
    );
  }

  return (
    <div className="teacher-performance">

      {/* Header */}
      <div className="performance-header">
        <div>
          <span className="performance-eyebrow">
            TEACHER WORKSPACE
          </span>

          <h1>Student Performance</h1>

          <p>
            Monitor student progress, identify learning difficulties
            and provide timely academic support.
          </p>
        </div>

        <button
          className="performance-notify-all"
          onClick={notifyAtRiskStudents}
          disabled={
            notifying ||
            !performance ||
            summary.high + summary.medium === 0
          }
        >
          <BellRing size={17} />
          {notifying ? "Sending..." : "Notify At-Risk Students"}
        </button>
      </div>

      {/* Class selector */}
      <div className="performance-class-selector">
        <label htmlFor="performance-class">
          Select Subject / Class
        </label>

        <select
  value={selectedTeachingId}
  onChange={(e) => setSelectedTeachingId(e.target.value)}
>
  <option value="">Select Subject / Class</option>

  {classes.map((item) => (
    <option key={item.assignmentId} value={item.assignmentId}>
      {item.className || "Class"} 
      {item.section?.name ? ` - ${item.section.name}` : ""}
      {item.subject?.name ? ` - ${item.subject.name}` : ""}
    </option>
  ))}
</select>
      </div>

      {error && (
        <div className="performance-alert error">
          <AlertTriangle size={17} />
          {error}
          <button onClick={() => setError("")}>
            <X size={15} />
          </button>
        </div>
      )}

      {success && (
        <div className="performance-alert success">
          <CheckCircle size={17} />
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={15} />
          </button>
        </div>
      )}

      {classes.length === 0 && !loading ? (
        <div className="performance-empty">
          <Users size={35} />
          <h3>No assigned classes</h3>
          <p>
            Your performance information will appear after
            classes are assigned to you.
          </p>
        </div>
      ) : loading ? (
        <div className="performance-loading">
          <LoaderCircle size={30} className="performance-spinner" />
          <p>Updating performance...</p>
        </div>
      ) : performance ? (
        <>
          {/* Summary cards */}
          <div className="performance-summary-grid">

            <div className="performance-summary-card">
              <div className="performance-summary-icon purple">
                <Users size={22} />
              </div>
              <div>
                <span>Total Students</span>
                <h2>{summary.totalStudents}</h2>
              </div>
            </div>

            <div className="performance-summary-card">
              <div className="performance-summary-icon red">
                <AlertTriangle size={22} />
              </div>
              <div>
                <span>High Risk</span>
                <h2>{summary.high}</h2>
              </div>
            </div>

            <div className="performance-summary-card">
              <div className="performance-summary-icon orange">
                <Activity size={22} />
              </div>
              <div>
                <span>Medium Risk</span>
                <h2>{summary.medium}</h2>
              </div>
            </div>

            <div className="performance-summary-card">
              <div className="performance-summary-icon green">
                <CheckCircle size={22} />
              </div>
              <div>
                <span>Low Risk</span>
                <h2>{summary.low}</h2>
              </div>
            </div>

          </div>

          {/* Average performance */}
          <div className="performance-average-grid">

            <div className="performance-average-card">
              <div>
                <CalendarCheck size={21} />
                <span>Average Attendance</span>
              </div>
              <h2>
                {summary.averageAttendance === null
                  ? "N/A"
                  : `${summary.averageAttendance}%`}
              </h2>
              <div className="performance-progress">
                <div
                  style={{
                    width: `${Math.min(
                      summary.averageAttendance || 0,
                      100
                    )}%`,
                  }}
                />
              </div>
              <small>Required attendance: 75%</small>
            </div>

            <div className="performance-average-card">
              <div>
                <GraduationCap size={21} />
                <span>Average Score</span>
              </div>
              <h2>
                {summary.averageScore === null
                  ? "N/A"
                  : `${summary.averageScore}%`}
              </h2>
              <div className="performance-progress score-progress">
                <div
                  style={{
                    width: `${Math.min(
                      summary.averageScore || 0,
                      100
                    )}%`,
                  }}
                />
              </div>
              <small>Minimum score threshold: 40%</small>
            </div>

          </div>

          {/* Risk explanation */}
          <div className="performance-risk-guide">
            <h3>Performance Risk Indicators</h3>

            <div className="risk-guide-items">
              <span>
                <i className="risk-dot high" />
                High Risk: 2 or more warning flags
              </span>

              <span>
                <i className="risk-dot medium" />
                Medium Risk: 1 warning flag
              </span>

              <span>
                <i className="risk-dot low" />
                Low Risk: No warning flags
              </span>
            </div>
          </div>

          {/* Student table */}
          <div className="performance-students-section">

            <div className="performance-table-heading">
              <div>
                <h2>Student Performance Details</h2>
                <p>
                  Students are arranged according to their risk level.
                </p>
              </div>

              <div className="performance-search">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search student..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Filters */}
            <div className="performance-filter-tabs">
              {["ALL", "HIGH", "MEDIUM", "LOW"].map((filter) => (
                <button
                  key={filter}
                  className={riskFilter === filter ? "active" : ""}
                  onClick={() => setRiskFilter(filter)}
                >
                  {filter === "ALL"
                    ? "All Students"
                    : `${filter.charAt(0)}${filter
                        .slice(1)
                        .toLowerCase()} Risk`}
                </button>
              ))}
            </div>

            <div className="performance-table-wrapper">
              <table className="performance-table">
                <thead>
                  <tr>
                    <th>Roll No.</th>
                    <th>Student</th>
                    <th>Attendance</th>
                    <th>Overall Score</th>
                    <th>Missed Assignments</th>
                    <th>Risk Level</th>
                    <th>Warning Flags</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="no-students">
                        No students found.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((student) => (
                      <tr key={student.studentId}>
                        <td>{student.rollNumber}</td>

                        <td>
                          <strong>{student.name}</strong>
                        </td>

                        <td>
                          {student.attendance === null
                            ? "N/A"
                            : `${student.attendance}%`}
                        </td>

                        <td>
                          {student.score === null
                            ? "N/A"
                            : `${student.score}%`}
                        </td>

                        <td>{student.missedAssignments}</td>

                        <td>
                          <span
                            className={`risk-badge ${student.risk.toLowerCase()}`}
                          >
                            {student.risk}
                          </span>
                        </td>

                        <td>
                          <div className="performance-flags">
                            {student.flags.length === 0 ? (
                              <span className="no-flags">
                                No flags
                              </span>
                            ) : (
                              student.flags.map((flag) => (
                                <span key={flag}>
                                  {flag
                                    .replaceAll("_", " ")
                                    .toLowerCase()}
                                </span>
                              ))
                            )}
                          </div>
                        </td>

                        <td>
                          {student.risk !== "LOW" && (
                            <button
                              className="student-notify-button"
                              onClick={() =>
                                notifyStudent(student.studentId)
                              }
                              disabled={notifying}
                            >
                              <BellRing size={14} />
                              Notify
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="performance-table-footer">
              Showing {filteredStudents.length} of {students.length} students
            </div>

          </div>
        </>
      ) : null}
    </div>
  );
}