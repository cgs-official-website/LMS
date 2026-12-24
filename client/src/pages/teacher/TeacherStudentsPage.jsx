import { useEffect, useMemo, useState } from "react";

import {
  Users,
  Search,
  GraduationCap,
  TrendingUp,
  AlertTriangle,
  CalendarCheck,
  Eye,
  X,
  Mail,
  BookOpen,
  ClipboardCheck,
  Brain,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  UserRound,
  Filter,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/teacher/teacher-students.css";

function StatusBadge({ status }) {
  const labels = {
    GOOD: "Good Performance",
    AVERAGE: "Average",
    NEEDS_SUPPORT: "Needs Support",
    NOT_ASSESSED: "Not Assessed",
  };

  return (
    <span className={`ts-status ${status?.toLowerCase()}`}>
      {labels[status] || status}
    </span>
  );
}

function MetricCard({ icon: Icon, title, value, description, color }) {
  return (
    <div className="ts-metric-card">
      <div className={`ts-metric-icon ${color}`}>
        <Icon size={23} />
      </div>

      <div>
        <span>{title}</span>
        <h2>{value}</h2>
        <small>{description}</small>
      </div>
    </div>
  );
}

function formatDate(date) {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedStudent, setSelectedStudent] = useState(null);

  async function loadStudents() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/teacher/students");

      setStudents(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load student information."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  const classes = useMemo(
    () => [...new Set(students.map((s) => s.className))],
    [students]
  );

  const sections = useMemo(
    () => [
      ...new Set(
        students
          .filter(
            (s) =>
              classFilter === "ALL" ||
              s.className === classFilter
          )
          .map((s) => s.section)
      ),
    ],
    [students, classFilter]
  );

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const query = search.toLowerCase();

      const matchesSearch =
        student.name.toLowerCase().includes(query) ||
        student.rollNumber.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query);

      const matchesClass =
        classFilter === "ALL" ||
        student.className === classFilter;

      const matchesSection =
        sectionFilter === "ALL" ||
        student.section === sectionFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        student.learningStatus === statusFilter;

      return (
        matchesSearch &&
        matchesClass &&
        matchesSection &&
        matchesStatus
      );
    });
  }, [
    students,
    search,
    classFilter,
    sectionFilter,
    statusFilter,
  ]);

  const assessedStudents = students.filter(
    (s) => s.overallAverage !== null
  );

  const goodStudents = students.filter(
    (s) => s.learningStatus === "GOOD"
  ).length;

  const supportStudents = students.filter(
    (s) => s.learningStatus === "NEEDS_SUPPORT"
  ).length;

  const attendanceStudents = students.filter(
    (s) => s.attendancePercentage !== null
  );

  const averageAttendance =
    attendanceStudents.length > 0
      ? (
          attendanceStudents.reduce(
            (sum, s) => sum + s.attendancePercentage,
            0
          ) / attendanceStudents.length
        ).toFixed(1)
      : "--";

  const averagePerformance =
    assessedStudents.length > 0
      ? (
          assessedStudents.reduce(
            (sum, s) => sum + s.overallAverage,
            0
          ) / assessedStudents.length
        ).toFixed(1)
      : "--";

  if (loading) {
    return (
      <div className="ts-loading">
        <RefreshCw size={30} className="ts-spin" />
        <h3>Loading student records...</h3>
        <p>Preparing your student directory.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ts-error">
        <AlertCircle size={35} />
        <h3>Unable to load students</h3>
        <p>{error}</p>
        <button onClick={loadStudents}>Try again</button>
      </div>
    );
  }

  return (
    <div className="teacher-students">

      {/* HEADER */}

      <header className="ts-header">
        <div>
          <span className="ts-eyebrow">
            STUDENT MANAGEMENT
          </span>

          <h1>My Students</h1>

          <p>
            Monitor academic progress, attendance and
            individual learning needs.
          </p>
        </div>

        <button className="ts-refresh" onClick={loadStudents}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {/* METRICS */}

      <section className="ts-metric-grid">

        <MetricCard
          icon={Users}
          title="Total Students"
          value={students.length}
          description="Students assigned to you"
          color="purple"
        />

        <MetricCard
          icon={TrendingUp}
          title="Average Performance"
          value={`${averagePerformance}${averagePerformance === "--" ? "" : "%"}`}
          description="Available academic results"
          color="blue"
        />

        <MetricCard
          icon={AlertTriangle}
          title="Need Attention"
          value={supportStudents}
          description="Students below 50%"
          color="berry"
        />

        <MetricCard
          icon={CalendarCheck}
          title="Average Attendance"
          value={`${averageAttendance}${averageAttendance === "--" ? "" : "%"}`}
          description="Based on recorded attendance"
          color="gold"
        />

      </section>

      {/* PERFORMANCE SUMMARY */}

      <section className="ts-summary">

        <div className="ts-summary-heading">
          <div>
            <h2>Student Performance Overview</h2>
            <p>Initial academic performance classification.</p>
          </div>

          <GraduationCap size={25} />
        </div>

        <div className="ts-summary-grid">

          <div className="ts-summary-item good">
            <CheckCircle2 size={23} />

            <div>
              <strong>{goodStudents}</strong>
              <span>Good Performance</span>
            </div>
          </div>

          <div className="ts-summary-item average">
            <TrendingUp size={23} />

            <div>
              <strong>
                {
                  students.filter(
                    (s) => s.learningStatus === "AVERAGE"
                  ).length
                }
              </strong>

              <span>Average Performance</span>
            </div>
          </div>

          <div className="ts-summary-item support">
            <AlertTriangle size={23} />

            <div>
              <strong>{supportStudents}</strong>
              <span>Needs Support</span>
            </div>
          </div>

          <div className="ts-summary-item unassessed">
            <Clock size={23} />

            <div>
              <strong>
                {
                  students.filter(
                    (s) => s.learningStatus === "NOT_ASSESSED"
                  ).length
                }
              </strong>

              <span>Not Assessed</span>
            </div>
          </div>

        </div>
      </section>

      {/* FILTERS */}

      <section className="ts-filter-section">

        <div className="ts-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by student name, roll number or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="ts-filter">
          <Filter size={16} />

          <select
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setSectionFilter("ALL");
            }}
          >
            <option value="ALL">All Classes</option>

            {classes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="ts-filter">
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
          >
            <option value="ALL">All Sections</option>

            {sections.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="ts-filter">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Performance</option>
            <option value="GOOD">Good</option>
            <option value="AVERAGE">Average</option>
            <option value="NEEDS_SUPPORT">Needs Support</option>
            <option value="NOT_ASSESSED">Not Assessed</option>
          </select>
        </div>

      </section>

      {/* STUDENT TABLE */}

      <section className="ts-directory">

        <div className="ts-directory-heading">
          <div>
            <h2>Student Directory</h2>
            <p>
              Showing {filteredStudents.length} of {students.length} students
            </p>
          </div>
        </div>

        <div className="ts-table-wrapper">

          <table className="ts-table">

            <thead>
              <tr>
                <th>STUDENT</th>
                <th>ROLL NUMBER</th>
                <th>CLASS / SECTION</th>
                <th>PERFORMANCE</th>
                <th>ATTENDANCE</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {filteredStudents.map((student) => (

                <tr key={student.studentId}>

                  <td>
                    <div className="ts-student-cell">

                      <div className="ts-avatar">
                        <UserRound size={19} />
                      </div>

                      <div>
                        <strong>{student.name}</strong>
                        <span>{student.email}</span>
                      </div>

                    </div>
                  </td>

                  <td>{student.rollNumber}</td>

                  <td>
                    <strong>{student.className}</strong>
                    <small>{student.section}</small>
                  </td>

                  <td>
                    {student.overallAverage !== null
                      ? `${student.overallAverage}%`
                      : "--"}
                  </td>

                  <td>
                    {student.attendancePercentage !== null
                      ? `${student.attendancePercentage}%`
                      : "--"}
                  </td>

                  <td>
                    <StatusBadge status={student.learningStatus} />
                  </td>

                  <td>
                    <button
                      className="ts-view-button"
                      onClick={() => setSelectedStudent(student)}
                    >
                      <Eye size={15} />
                      View
                    </button>
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

          {filteredStudents.length === 0 && (
            <div className="ts-empty">
              <Users size={35} />
              <h3>No students found</h3>
              <p>Try changing your search or filters.</p>
            </div>
          )}

        </div>
      </section>

      {/* STUDENT PROFILE MODAL */}

      {selectedStudent && (

        <div
          className="ts-modal-overlay"
          onClick={() => setSelectedStudent(null)}
        >

          <div
            className="ts-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="ts-modal-header">

              <div className="ts-modal-profile">

                <div className="ts-large-avatar">
                  <GraduationCap size={30} />
                </div>

                <div>
                  <span>STUDENT PROFILE</span>

                  <h2>{selectedStudent.name}</h2>

                  <p>
                    {selectedStudent.className} - {selectedStudent.section}
                  </p>
                </div>

              </div>

              <button
                onClick={() => setSelectedStudent(null)}
              >
                <X size={22} />
              </button>

            </div>

            {/* PERSONAL DETAILS */}

            <section className="ts-modal-section">

              <h3>Personal Information</h3>

              <div className="ts-detail-grid">

                <div>
                  <span>Roll Number</span>
                  <strong>{selectedStudent.rollNumber}</strong>
                </div>

                <div>
                  <span>Email Address</span>
                  <strong>{selectedStudent.email}</strong>
                </div>

                <div>
                  <span>Admission Date</span>
                  <strong>
                    {formatDate(selectedStudent.admissionDate)}
                  </strong>
                </div>

                <div>
                  <span>Account Status</span>
                  <strong>
                    {selectedStudent.isActive ? "Active" : "Inactive"}
                  </strong>
                </div>

              </div>

            </section>

            {/* ACADEMIC PERFORMANCE */}

            <section className="ts-modal-section">

              <h3>Academic Performance</h3>

              <div className="ts-academic-grid">

                <div>
                  <BookOpen size={19} />

                  <span>Assignment Average</span>

                  <strong>
                    {selectedStudent.assignmentAverage !== null
                      ? `${selectedStudent.assignmentAverage}%`
                      : "--"}
                  </strong>
                </div>

                <div>
                  <ClipboardCheck size={19} />

                  <span>Assessment Average</span>

                  <strong>
                    {selectedStudent.assessmentAverage !== null
                      ? `${selectedStudent.assessmentAverage}%`
                      : "--"}
                  </strong>
                </div>

                <div>
                  <CalendarCheck size={19} />

                  <span>Attendance</span>

                  <strong>
                    {selectedStudent.attendancePercentage !== null
                      ? `${selectedStudent.attendancePercentage}%`
                      : "--"}
                  </strong>
                </div>

                <div>
                  <Brain size={19} />

                  <span>Pending Remedial Tasks</span>

                  <strong>{selectedStudent.pendingRemedial}</strong>
                </div>

              </div>

              <StatusBadge status={selectedStudent.learningStatus} />

            </section>

            {/* ASSIGNMENTS */}

            <section className="ts-modal-section">

              <h3>Assignment History</h3>

              {selectedStudent.assignments.length > 0 ? (

                selectedStudent.assignments.map((item) => (

                  <div className="ts-history-row" key={item.id}>

                    <div>
                      <strong>{item.title}</strong>
                      <span>{item.subject}</span>
                      <small>
                        Submitted: {formatDate(item.submittedAt)}
                      </small>
                    </div>

                    <div className="ts-history-marks">

                      <strong>
                        {item.marksAwarded !== null
                          ? `${item.marksAwarded}/${item.maxMarks}`
                          : "Pending"}
                      </strong>

                      <span>
                        {item.gradedAt ? "Evaluated" : "Not evaluated"}
                      </span>

                    </div>

                  </div>

                ))

              ) : (
                <p className="ts-no-data">
                  No assignment submissions available.
                </p>
              )}

            </section>

            {/* ASSESSMENTS */}

            <section className="ts-modal-section">

              <h3>Assessment History</h3>

              {selectedStudent.assessments.length > 0 ? (

                selectedStudent.assessments.map((item) => (

                  <div className="ts-history-row" key={item.id}>

                    <div>
                      <strong>{item.title}</strong>
                      <span>{item.subject}</span>
                      <small>
                        {formatDate(item.submittedAt)}
                      </small>
                    </div>

                    <div className="ts-history-marks">

                      <strong>
                        {item.marksAwarded}/{item.totalMarks}
                      </strong>

                      <span>{item.status}</span>

                    </div>

                  </div>

                ))

              ) : (
                <p className="ts-no-data">
                  No assessment attempts available.
                </p>
              )}

            </section>

            {/* REMEDIAL TASKS */}

            <section className="ts-modal-section">

              <h3>Remedial Learning</h3>

              {selectedStudent.remedialTasks.length > 0 ? (

                selectedStudent.remedialTasks.map((item) => (

                  <div className="ts-history-row" key={item.id}>

                    <div>
                      <strong>{item.task}</strong>
                      <span>{item.subject}</span>
                      <small>
                        Created: {formatDate(item.createdAt)}
                      </small>
                    </div>

                    <span
                      className={
                        item.completed
                          ? "ts-task-completed"
                          : "ts-task-pending"
                      }
                    >
                      {item.completed ? "Completed" : "Pending"}
                    </span>

                  </div>

                ))

              ) : (
                <p className="ts-no-data">
                  No remedial tasks assigned.
                </p>
              )}

            </section>

            {/* CONTACT */}

            <div className="ts-modal-footer">

              <a href={`mailto:${selectedStudent.email}`}>
                <Mail size={16} />
                Contact Student
              </a>

              <button
                onClick={() => setSelectedStudent(null)}
              >
                Close Profile
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}