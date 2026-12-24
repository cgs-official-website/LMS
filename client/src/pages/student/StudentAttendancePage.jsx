import { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarX,
  Percent,
  BookOpen,
  User,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Clock,
  BellRing,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/teacher/teacher-content.css";

const ATTENDANCE_THRESHOLD = 75;

const EMPTY_DATA = {
  summary: {
    totalClasses: 0,
    presentCount: 0,
    absentCount: 0,
    overallPercentage: 0,
  },
  subjects: [],
};

const errorMessage = (error) =>
  error.response?.data?.message || "Unable to load attendance.";

function getDateKey(value) {
  const date = new Date(value);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getPercentageClass(value) {
  if (value >= 85) return "attendance-good";
  if (value >= ATTENDANCE_THRESHOLD) return "attendance-average";
  return "attendance-low";
}

function getMonthLabel(date) {
  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function getCalendarDays(month) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const startingDay = firstDay.getDay();

  return [
    ...Array(startingDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
}

export default function StudentAttendancePage() {
  const [data, setData] = useState(EMPTY_DATA);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [selectedSubject, setSelectedSubject] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  useEffect(() => {
    loadAttendance();
  }, []);

  async function loadAttendance(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/student/attendance");

      setData({
        summary: {
          ...EMPTY_DATA.summary,
          ...(response.data?.summary || {}),
        },
        subjects: Array.isArray(response.data?.subjects)
          ? response.data.subjects
          : [],
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const allRecords = useMemo(() => {
    return data.subjects.flatMap((subject) =>
      (subject.records || []).map((record) => ({
        ...record,
        teachingId: subject.teachingId,
        subject: subject.subject,
        subjectCode: subject.subjectCode,
        teacher: subject.teacher,
      }))
    );
  }, [data.subjects]);

  const filteredSubjects = useMemo(() => {
    return selectedSubject === "ALL"
      ? data.subjects
      : data.subjects.filter(
          (subject) => subject.teachingId === selectedSubject
        );
  }, [data.subjects, selectedSubject]);

  const filteredRecords = useMemo(() => {
    return allRecords
      .filter((record) => {
        const matchesSubject =
          selectedSubject === "ALL" ||
          record.teachingId === selectedSubject;

        const matchesStatus =
          selectedStatus === "ALL" ||
          record.status === selectedStatus;

        return matchesSubject && matchesStatus;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [allRecords, selectedSubject, selectedStatus]);

  const calendarRecords = useMemo(() => {
    const records = selectedSubject === "ALL"
      ? allRecords
      : allRecords.filter(
          (record) => record.teachingId === selectedSubject
        );

    const map = new Map();

    records.forEach((record) => {
      const key = getDateKey(record.date);

      if (!map.has(key)) {
        map.set(key, {
          present: 0,
          absent: 0,
          records: [],
        });
      }

      const item = map.get(key);

      if (record.status === "PRESENT") {
        item.present += 1;
      } else {
        item.absent += 1;
      }

      item.records.push(record);
    });

    return map;
  }, [allRecords, selectedSubject]);

  const lowAttendanceSubjects = data.subjects.filter(
    (subject) => subject.percentage < ATTENDANCE_THRESHOLD
  );

  const absentRecords = allRecords.filter(
    (record) => record.status === "ABSENT"
  );

  const calendarDays = getCalendarDays(currentMonth);

  function changeMonth(direction) {
    setCurrentMonth((previous) =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + direction,
        1
      )
    );
  }

  function getCalendarStatus(day) {
    if (!day) return null;

    const date = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );

    return calendarRecords.get(getDateKey(date));
  }

  function getCalendarClass(day) {
    const record = getCalendarStatus(day);

    if (!record) return "";

    if (record.present > 0 && record.absent > 0) {
      return "calendar-mixed";
    }

    if (record.absent > 0) {
      return "calendar-absent";
    }

    return "calendar-present";
  }

  if (loading) {
    return (
      <div className="teacher-content-page student-attendance-page">
        <div className="content-empty-state">
          Loading attendance...
        </div>
      </div>
    );
  }

  return (
    <div className="teacher-content-page student-attendance-page">

      {/* PAGE HEADER */}

      <div className="content-page-heading attendance-page-heading">
        <div>
          <span className="content-eyebrow">
            MY LEARNING RECORD
          </span>

          <h1>My Attendance</h1>

          <p>
            Monitor your attendance, track your progress and stay
            informed about your class participation.
          </p>
        </div>

        <button
          type="button"
          className="content-primary-button attendance-refresh-button"
          onClick={() => loadAttendance(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "attendance-spinning" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="content-alert error-alert">
          {error}
        </div>
      )}

      {/* ATTENDANCE ALERTS */}

      {data.subjects.length > 0 &&
        (data.summary.overallPercentage < ATTENDANCE_THRESHOLD ||
          lowAttendanceSubjects.length > 0) && (
          <div className="attendance-warning-panel">
            <div className="attendance-warning-icon">
              <AlertTriangle size={23} />
            </div>

            <div>
              <h3>Attendance needs attention</h3>

              <p>
                Your attendance should remain at or above{" "}
                {ATTENDANCE_THRESHOLD}%.
                {data.summary.overallPercentage < ATTENDANCE_THRESHOLD
                  ? ` Your current overall attendance is ${data.summary.overallPercentage}%.`
                  : " Some subjects are below the required attendance percentage."}
              </p>

              {lowAttendanceSubjects.length > 0 && (
                <div className="attendance-warning-subjects">
                  {lowAttendanceSubjects.map((subject) => (
                    <span key={subject.teachingId}>
                      {subject.subject}: {subject.percentage}%
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      {data.summary.overallPercentage >= ATTENDANCE_THRESHOLD &&
        data.subjects.length > 0 &&
        lowAttendanceSubjects.length === 0 && (
          <div className="attendance-success-panel">
            <CheckCircle2 size={20} />

            <span>
              Great work! Your overall and subject-wise attendance
              are above the {ATTENDANCE_THRESHOLD}% target.
            </span>
          </div>
        )}

      {/* SUMMARY CARDS */}

      <div className="attendance-summary-grid">

        <div className="attendance-summary-card">
          <div className="attendance-summary-icon">
            <CalendarDays size={22} />
          </div>

          <span>Total Classes</span>
          <strong>{data.summary.totalClasses}</strong>
        </div>

        <div className="attendance-summary-card">
          <div className="attendance-summary-icon attendance-present-icon">
            <CheckCircle2 size={22} />
          </div>

          <span>Present</span>
          <strong>{data.summary.presentCount}</strong>
        </div>

        <div className="attendance-summary-card">
          <div className="attendance-summary-icon attendance-absent-icon">
            <CalendarX size={22} />
          </div>

          <span>Absent</span>
          <strong>{data.summary.absentCount}</strong>
        </div>

        <div className="attendance-summary-card attendance-percentage-card">
          <div className="attendance-summary-icon">
            <Percent size={22} />
          </div>

          <span>Overall Attendance</span>

          <strong
            className={getPercentageClass(
              data.summary.overallPercentage
            )}
          >
            {data.summary.overallPercentage}%
          </strong>

          <div className="attendance-progress">
            <div
              style={{
                width: `${Math.min(
                  data.summary.overallPercentage,
                  100
                )}%`,
              }}
            />
          </div>
        </div>

      </div>

      {/* SUBJECT ATTENDANCE */}

      <section className="content-list-section attendance-content-section">

        <div className="attendance-section-heading">
          <div>
            <h2>Subject-wise Attendance</h2>

            <p>
              View your attendance percentage for each subject.
            </p>
          </div>

          <span className="attendance-section-count">
            {data.subjects.length} Subjects
          </span>
        </div>

        {data.subjects.length === 0 ? (
          <div className="content-empty-state">
            <CalendarDays size={30} />
            <h3>No attendance records yet</h3>
            <p>
              Your attendance details will appear here once your
              teachers start marking attendance.
            </p>
          </div>
        ) : (
          <div className="attendance-subject-grid">

            {data.subjects.map((subject) => (
              <div
                className="attendance-subject-card"
                key={subject.teachingId}
              >
                <div className="attendance-subject-title">
                  <div className="attendance-subject-icon">
                    <BookOpen size={20} />
                  </div>

                  <div>
                    <h3>{subject.subject}</h3>
                    <span>{subject.subjectCode || "Subject"}</span>
                  </div>
                </div>

                <div className="attendance-subject-percentage-row">
                  <span>Attendance</span>

                  <strong
                    className={`attendance-percentage ${getPercentageClass(
                      subject.percentage
                    )}`}
                  >
                    {subject.percentage}%
                  </strong>
                </div>

                <div className="attendance-progress">
                  <div
                    style={{
                      width: `${Math.min(subject.percentage, 100)}%`,
                    }}
                  />
                </div>

                <div className="attendance-subject-stats">
                  <span>
                    <CheckCircle2 size={14} />
                    Present: <strong>{subject.presentCount}</strong>
                  </span>

                  <span>
                    <XCircle size={14} />
                    Absent: <strong>{subject.absentCount}</strong>
                  </span>
                </div>

                <div className="attendance-subject-footer">
                  <div className="attendance-teacher-info">
                    <User size={15} />
                    {subject.teacher || "Teacher"}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubject(subject.teachingId);
                      document
                        .getElementById("attendance-history")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    View history
                  </button>
                </div>
              </div>
            ))}

          </div>
        )}
      </section>

      {/* MONTHLY CALENDAR */}

      <section className="content-list-section attendance-content-section">

        <div className="attendance-section-heading">
          <div>
            <h2>Monthly Attendance Calendar</h2>

            <p>
              View your daily attendance records on the calendar.
            </p>
          </div>
        </div>

        <div className="attendance-calendar-card">

          <div className="attendance-calendar-header">
            <div>
              <CalendarDays size={20} />
              <h3>{getMonthLabel(currentMonth)}</h3>
            </div>

            <div className="attendance-calendar-navigation">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => changeMonth(-1)}
              >
                <ChevronLeft size={19} />
              </button>

              <button
                type="button"
                aria-label="Next month"
                onClick={() => changeMonth(1)}
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>

          <div className="attendance-calendar-grid">

            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
              (day) => (
                <div
                  className="attendance-calendar-weekday"
                  key={day}
                >
                  {day}
                </div>
              )
            )}

            {calendarDays.map((day, index) => {
              const record = getCalendarStatus(day);

              return (
                <div
                  key={`${currentMonth.getMonth()}-${index}`}
                  className={`attendance-calendar-day ${
                    day ? getCalendarClass(day) : "calendar-blank"
                  }`}
                >
                  {day && (
                    <>
                      <span>{day}</span>

                      {record && (
                        <small>
                          {record.present > 0 && record.absent > 0
                            ? "Mixed"
                            : record.absent > 0
                              ? "Absent"
                              : "Present"}
                        </small>
                      )}
                    </>
                  )}
                </div>
              );
            })}

          </div>

          <div className="attendance-calendar-legend">
            <span>
              <i className="legend-present" />
              Present
            </span>

            <span>
              <i className="legend-absent" />
              Absent
            </span>

            <span>
              <i className="legend-mixed" />
              Mixed
            </span>

            <span>
              <i className="legend-no-record" />
              No record
            </span>
          </div>

          <p className="attendance-calendar-note">
            {selectedSubject === "ALL"
              ? "Calendar combines attendance records from all subjects. A day is marked mixed when it contains both present and absent records."
              : "Calendar displays attendance for the selected subject."}
          </p>

        </div>
      </section>

      {/* ATTENDANCE HISTORY */}

      <section
        className="content-list-section attendance-content-section"
        id="attendance-history"
      >

        <div className="attendance-section-heading">
          <div>
            <h2>Attendance History</h2>

            <p>
              Review your daily attendance and catch-up status.
            </p>
          </div>
        </div>

        <div className="attendance-filter-bar">

          <div className="attendance-filter-field">
            <label>Subject</label>

            <select
              value={selectedSubject}
              onChange={(event) =>
                setSelectedSubject(event.target.value)
              }
            >
              <option value="ALL">All Subjects</option>

              {data.subjects.map((subject) => (
                <option
                  key={subject.teachingId}
                  value={subject.teachingId}
                >
                  {subject.subject}
                </option>
              ))}
            </select>
          </div>

          <div className="attendance-filter-field">
            <label>Attendance Status</label>

            <select
              value={selectedStatus}
              onChange={(event) =>
                setSelectedStatus(event.target.value)
              }
            >
              <option value="ALL">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
            </select>
          </div>

          <div className="attendance-record-count">
            {filteredRecords.length} Records
          </div>

        </div>

        {filteredRecords.length === 0 ? (
          <div className="content-empty-state">
            <Clock size={28} />
            <h3>No attendance records found</h3>
            <p>
              Try changing your subject or attendance-status filters.
            </p>
          </div>
        ) : (
          <div className="content-table-wrapper attendance-history-table-wrapper">
            <table className="teacher-content-table attendance-history-table">

              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Teacher</th>
                  <th>Status</th>
                  <th>Catch-up</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>

                    <td>{formatDate(record.date)}</td>

                    <td>
                      <div className="attendance-table-subject">
                        <strong>{record.subject}</strong>
                        <small>{record.subjectCode}</small>
                      </div>
                    </td>

                    <td>{record.teacher}</td>

                    <td>
                      <span
                        className={`attendance-status ${
                          record.status === "PRESENT"
                            ? "present"
                            : "absent"
                        }`}
                      >
                        {record.status === "PRESENT" ? (
                          <CheckCircle2 size={15} />
                        ) : (
                          <XCircle size={15} />
                        )}

                        {record.status}
                      </span>
                    </td>

                    <td>
                      {record.status === "ABSENT" ? (
                        <span
                          className={`attendance-catchup-status ${
                            record.catchUpSent
                              ? "catchup-sent"
                              : "catchup-pending"
                          }`}
                        >
                          {record.catchUpSent ? (
                            <>
                              <BellRing size={14} />
                              Catch-up sent
                            </>
                          ) : (
                            <>
                              <Clock size={14} />
                              Not sent yet
                            </>
                          )}
                        </span>
                      ) : (
                        <span className="attendance-no-catchup">
                          -
                        </span>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </section>

      {/* ATTENDANCE REMINDER */}

      {absentRecords.length > 0 && (
        <div className="attendance-catchup-info">
          <div>
            <BellRing size={21} />
          </div>

          <section>
            <h3>Stay up to date with missed classes</h3>

            <p>
              You have {absentRecords.length} absent attendance
              {absentRecords.length === 1 ? " record" : " records"}.
              Check your learning resources and catch-up materials
              to cover the missed topics.
            </p>
          </section>
        </div>
      )}

    </div>
  );
}