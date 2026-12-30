import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";
import "../../styles/teacher/teacher-performance.css";

const errMsg = (err) => err.response?.data?.message || "Something went wrong";
const show = (value, suffix = "") => (value === null ? "-" : `${value}${suffix}`);

const FLAG_LABEL = {
  LOW_ATTENDANCE: "Low attendance",
  LOW_SCORES: "Low marks",
  MISSED_ASSIGNMENTS: "Overdue assignments",
};

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "HIGH", label: "High risk" },
  { key: "MEDIUM", label: "Medium risk" },
  { key: "LOW", label: "On track" },
];

export default function TeacherPerformancePage() {
  const [classes, setClasses] = useState([]);
  const [teachingId, setTeachingId] = useState("");
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api
      .get("/teacher/classes")
      .then(({ data }) => {
        setClasses(data);
        setTeachingId(data[0]?.assignmentId || "");
      })
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(() => {
    if (!teachingId) return;
    let current = true;
    setLoading(true);
    setData(null);
    setError("");
    setMessage("");
    setFilter("ALL");

    api
      .get(`/teacher/performance/${teachingId}`)
      .then(({ data }) => current && setData(data))
      .catch((err) => current && setError(errMsg(err)))
      .finally(() => current && setLoading(false));

    return () => {
      current = false;
    };
  }, [teachingId]);

  const visible = useMemo(() => {
    if (!data) return [];
    return filter === "ALL" ? data.students : data.students.filter((s) => s.risk === filter);
  }, [data, filter]);

  const atRiskCount = data ? data.summary.high + data.summary.medium : 0;

  async function notify(studentIds = []) {
    setSending(true);
    setError("");
    setMessage("");
    try {
      const { data: result } = await api.post(`/teacher/performance/${teachingId}/notify`, {
        studentIds,
      });
      setMessage(
        `Alert sent to ${result.sent} student(s).` +
          (result.skipped ? ` ${result.skipped} already alerted in the last 24 hours.` : "")
      );
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="teacher-content-page">
      <div className="content-page-heading">
        <div>
          <span className="content-eyebrow">STUDENT SUPPORT</span>
          <h1>Performance &amp; Alerts</h1>
          <p>Spot students who need help early, using attendance, marks and overdue work.</p>
        </div>
      </div>

      {error && <div className="content-alert error-alert">{error}</div>}
      {message && <div className="content-alert success-alert">{message}</div>}

      <section className="content-list-section">
        <div className="content-field">
          <label htmlFor="performance-class">Class and subject</label>
          <select
            id="performance-class"
            value={teachingId}
            onChange={(e) => setTeachingId(e.target.value)}
          >
            {classes.map((c) => (
              <option key={c.assignmentId} value={c.assignmentId}>
                {c.subject} - {c.className} {c.section}
              </option>
            ))}
          </select>
        </div>

        {loading && <div className="content-empty-state">Loading...</div>}

        {data && data.students.length === 0 && (
          <div className="content-empty-state">No students found.</div>
        )}

        {data && data.students.length > 0 && (
          <>
            <div className="perf-cards">
              <div className="perf-card">
                <span>Students</span>
                <strong>{data.summary.totalStudents}</strong>
              </div>
              <div className="perf-card perf-card-high">
                <span>High risk</span>
                <strong>{data.summary.high}</strong>
              </div>
              <div className="perf-card perf-card-medium">
                <span>Medium risk</span>
                <strong>{data.summary.medium}</strong>
              </div>
              <div className="perf-card">
                <span>Class attendance</span>
                <strong>{show(data.summary.averageAttendance, "%")}</strong>
              </div>
              <div className="perf-card">
                <span>Class average marks</span>
                <strong>{show(data.summary.averageScore, "%")}</strong>
              </div>
            </div>

            <p className="perf-rules">
              A student is flagged when attendance is below {data.thresholds.attendance}%, overall
              marks are below {data.thresholds.score}%, or {data.thresholds.missedAssignments} or
              more assignments are overdue. Two or more flags means high risk.
            </p>

            <div className="perf-toolbar">
              <div className="perf-filters">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={filter === f.key ? "perf-filter active" : "perf-filter"}
                    onClick={() => setFilter(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="content-primary-button"
                disabled={sending || atRiskCount === 0}
                onClick={() => {
                  if (window.confirm(`Send an alert to ${atRiskCount} at-risk student(s)?`)) {
                    notify();
                  }
                }}
              >
                {sending ? "Sending..." : "Alert all at-risk students"}
              </button>
            </div>

            <div className="content-table-wrapper">
              <table className="teacher-content-table">
                <thead>
                  <tr>
                    <th>Roll number</th>
                    <th>Student name</th>
                    <th>Attendance</th>
                    <th>Marks</th>
                    <th>Overdue</th>
                    <th>Risk</th>
                    <th>Reasons</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((s) => (
                    <tr key={s.studentId}>
                      <td>{s.rollNumber}</td>
                      <td>{s.name}</td>
                      <td>{show(s.attendance, "%")}</td>
                      <td>{show(s.score, "%")}</td>
                      <td>{s.missedAssignments}</td>
                      <td>
                        <span className={`perf-badge perf-badge-${s.risk.toLowerCase()}`}>
                          {s.risk === "LOW" ? "On track" : s.risk === "HIGH" ? "High" : "Medium"}
                        </span>
                      </td>
                      <td>{s.flags.map((f) => FLAG_LABEL[f]).join(", ") || "-"}</td>
                      <td>
                        {s.risk !== "LOW" && (
                          <button
                            type="button"
                            className="perf-link-button"
                            disabled={sending}
                            onClick={() => notify([s.studentId])}
                          >
                            Alert
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {visible.length === 0 && (
                    <tr>
                      <td colSpan="8">No students in this group.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
