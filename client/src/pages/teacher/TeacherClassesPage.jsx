import { useEffect, useMemo, useState } from "react";

import {
  BookOpen,
  Users,
  School,
  Search,
  GraduationCap,
  ArrowUpRight,
  X,
  ClipboardCheck,
  BookMarked,
  RefreshCw,
  AlertCircle,
  Filter,
  UserRound,
  Mail,
} from "lucide-react";

import { Link } from "react-router-dom";

import api from "../../services/api";
import "../../styles/teacher/teacher-classes.css";

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");

  const [selectedClass, setSelectedClass] = useState(null);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [classResponse, studentResponse] = await Promise.all([
        api.get("/teacher/classes"),
        api.get("/teacher/students"),
      ]);

      setClasses(
        Array.isArray(classResponse.data)
          ? classResponse.data
          : []
      );

      setStudents(
        Array.isArray(studentResponse.data)
          ? studentResponse.data
          : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your classes."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const subjects = useMemo(() => {
    return [
      ...new Set(classes.map((item) => item.subject)),
    ];
  }, [classes]);

  const totalStudents = useMemo(() => {
    return students.length;
  }, [students]);

  const filteredClasses = useMemo(() => {
    return classes.filter((item) => {
      const query = search.toLowerCase();

      const matchesSearch =
        item.subject?.toLowerCase().includes(query) ||
        item.subjectCode?.toLowerCase().includes(query) ||
        item.className?.toLowerCase().includes(query) ||
        item.section?.toLowerCase().includes(query);

      const matchesSubject =
        subjectFilter === "ALL" ||
        item.subject === subjectFilter;

      return matchesSearch && matchesSubject;
    });
  }, [classes, search, subjectFilter]);

  const selectedStudents = useMemo(() => {
    if (!selectedClass) return [];

    return students.filter(
      (student) =>
        student.className === selectedClass.className &&
        student.section === selectedClass.section
    );
  }, [students, selectedClass]);

  const uniqueSections = new Set(
    classes.map(
      (item) => `${item.className}-${item.section}`
    )
  );

  if (loading) {
    return (
      <div className="tc-loading">
        <RefreshCw className="tc-spin" size={30} />
        <h3>Loading your classes...</h3>
        <p>Preparing your teaching workspace.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tc-error">
        <AlertCircle size={35} />

        <h3>Unable to load classes</h3>

        <p>{error}</p>

        <button onClick={loadData}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="teacher-classes">

      {/* HEADER */}

      <header className="tc-header">
        <div>
          <span className="tc-eyebrow">
            TEACHING MANAGEMENT
          </span>

          <h1>My Classes</h1>

          <p>
            Manage your assigned classes, subjects and
            students in one place.
          </p>
        </div>

        <button
          className="tc-refresh"
          onClick={loadData}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {/* STATISTICS */}

      <section className="tc-stat-grid">

        <div className="tc-stat-card">
          <div className="tc-stat-icon purple">
            <School size={23} />
          </div>

          <div>
            <span>Assigned Classes</span>
            <h2>{uniqueSections.size}</h2>
            <small>Unique class sections</small>
          </div>
        </div>

        <div className="tc-stat-card">
          <div className="tc-stat-icon berry">
            <BookOpen size={23} />
          </div>

          <div>
            <span>Subjects</span>
            <h2>{subjects.length}</h2>
            <small>Subjects you teach</small>
          </div>
        </div>

        <div className="tc-stat-card">
          <div className="tc-stat-icon blue">
            <Users size={23} />
          </div>

          <div>
            <span>Total Students</span>
            <h2>{totalStudents}</h2>
            <small>Students in your sections</small>
          </div>
        </div>

        <div className="tc-stat-card">
          <div className="tc-stat-icon gold">
            <GraduationCap size={23} />
          </div>

          <div>
            <span>Teaching Assignments</span>
            <h2>{classes.length}</h2>
            <small>Subject and section combinations</small>
          </div>
        </div>

      </section>

      {/* SEARCH AND FILTER */}

      <section className="tc-toolbar">

        <div className="tc-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search subject, class or section..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button onClick={() => setSearch("")}>
              <X size={16} />
            </button>
          )}
        </div>

        <div className="tc-filter">
          <Filter size={17} />

          <select
            value={subjectFilter}
            onChange={(e) =>
              setSubjectFilter(e.target.value)
            }
          >
            <option value="ALL">All Subjects</option>

            {subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>

      </section>

      {/* CLASS CARDS */}

      <section className="tc-content">

        <div className="tc-content-heading">
          <div>
            <h2>Your Teaching Assignments</h2>
            <p>
              {filteredClasses.length} assignments found
            </p>
          </div>
        </div>

        {filteredClasses.length === 0 ? (
          <div className="tc-empty">
            <BookOpen size={40} />

            <h3>No classes found</h3>

            <p>
              Try changing your search or subject filter.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setSubjectFilter("ALL");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (

          <div className="tc-class-grid">

            {filteredClasses.map((item, index) => (

              <article
                className="tc-class-card"
                key={item.assignmentId}
              >

                <div className="tc-class-top">
                  <div className={`tc-class-icon tc-color-${index % 4}`}>
                    <BookOpen size={25} />
                  </div>

                  <span className="tc-class-code">
                    {item.subjectCode}
                  </span>
                </div>

                <div className="tc-class-title">
                  <span>SUBJECT</span>

                  <h3>{item.subject}</h3>
                </div>

                <div className="tc-class-details">

                  <div>
                    <School size={16} />

                    <span>Class</span>

                    <strong>{item.className}</strong>
                  </div>

                  <div>
                    <GraduationCap size={16} />

                    <span>Section</span>

                    <strong>{item.section}</strong>
                  </div>

                  <div>
                    <Users size={16} />

                    <span>Students</span>

                    <strong>{item.studentCount}</strong>
                  </div>

                </div>

                <div className="tc-class-footer">

                  <button
                    onClick={() => setSelectedClass(item)}
                  >
                    View Students
                    <ArrowUpRight size={16} />
                  </button>

                  <span>
                    Teaching assignment
                  </span>

                </div>

              </article>

            ))}

          </div>

        )}

      </section>

      {/* STUDENT MODAL */}

      {selectedClass && (

        <div
          className="tc-modal-overlay"
          onClick={() => setSelectedClass(null)}
        >

          <div
            className="tc-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="tc-modal-header">

              <div>
                <span>CLASS DETAILS</span>

                <h2>
                  {selectedClass.className} -{" "}
                  {selectedClass.section}
                </h2>

                <p>{selectedClass.subject}</p>
              </div>

              <button
                onClick={() => setSelectedClass(null)}
              >
                <X size={22} />
              </button>

            </div>

            <div className="tc-modal-summary">

              <div>
                <Users size={20} />

                <strong>{selectedStudents.length}</strong>

                <span>Students</span>
              </div>

              <div>
                <BookOpen size={20} />

                <strong>{selectedClass.subjectCode}</strong>

                <span>Subject code</span>
              </div>

            </div>

            <div className="tc-modal-students">

              <h3>Students in this section</h3>

              {selectedStudents.length === 0 ? (

                <div className="tc-empty">
                  <Users size={30} />
                  <p>No students found in this section.</p>
                </div>

              ) : (

                selectedStudents.map((student) => (

                  <div
                    className="tc-student-row"
                    key={student.studentId}
                  >

                    <div className="tc-student-avatar">
                      <UserRound size={19} />
                    </div>

                    <div className="tc-student-info">

                      <strong>{student.name}</strong>

                      <span>
                        Roll No: {student.rollNumber}
                      </span>

                    </div>

                    <a
                      href={`mailto:${student.email}`}
                      title="Send email"
                    >
                      <Mail size={17} />
                    </a>

                  </div>

                ))

              )}

            </div>

            <div className="tc-modal-actions">

              <Link
                to="/teacher/attendance"
                onClick={() => setSelectedClass(null)}
              >
                <ClipboardCheck size={16} />
                Attendance
              </Link>

              <Link
                to="/teacher/lessons"
                onClick={() => setSelectedClass(null)}
              >
                <BookMarked size={16} />
                Lessons
              </Link>

              <Link
                to="/teacher/gradebook"
                onClick={() => setSelectedClass(null)}
              >
                <GraduationCap size={16} />
                Gradebook
              </Link>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}