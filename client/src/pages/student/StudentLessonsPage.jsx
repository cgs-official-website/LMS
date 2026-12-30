import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Search,
  Clock,
  UserRound,
  CalendarDays,
  ChevronRight,
  ArrowLeft,
  BookMarked,
  GraduationCap,
  X,
  Library,
  FileText,
  Play,
Video,
Layers,
Download,
ChevronDown,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/student/student-lessons.css";

function formatDate(date) {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function StudentLessonsPage() {
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All Subjects");
  const [selectedLesson, setSelectedLesson] = useState(null);
 const [academicCourses, setAcademicCourses] = useState([]);
const [selectedCourse, setSelectedCourse] = useState(null);
const [selectedVideoLesson, setSelectedVideoLesson] = useState(null);
  useEffect(() => {
    let active = true;

    async function fetchLessons() {
      try {
        setLoading(true);
        setError("");

        const [lessonsResponse, coursesResponse] = await Promise.all([
  api.get("/student/lessons"),
  api.get("/student/academic-courses"),
]);

if (active) {
  setLessons(
    Array.isArray(lessonsResponse.data)
      ? lessonsResponse.data
      : []
  );

  setAcademicCourses(
    Array.isArray(coursesResponse.data)
      ? coursesResponse.data
      : []
  );
}
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to load your lessons. Please try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchLessons();

    return () => {
      active = false;
    };
  }, []);

  const subjects = useMemo(() => {
    return [
      "All Subjects",
      ...new Set(
        lessons
          .map((lesson) => lesson.subject)
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
      ),
    ];
  }, [lessons]);

  const filteredLessons = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return lessons.filter((lesson) => {
      const matchesSubject =
        selectedSubject === "All Subjects" ||
        lesson.subject === selectedSubject;

      const matchesSearch =
        !keyword ||
        lesson.title?.toLowerCase().includes(keyword) ||
        lesson.content?.toLowerCase().includes(keyword) ||
        lesson.subject?.toLowerCase().includes(keyword) ||
        lesson.teacher?.toLowerCase().includes(keyword);

      return matchesSubject && matchesSearch;
    });
  }, [lessons, search, selectedSubject]);

  const groupedLessons = useMemo(() => {
    return filteredLessons.reduce((groups, lesson) => {
      const subject = lesson.subject || "Other Lessons";

      if (!groups[subject]) {
        groups[subject] = [];
      }

      groups[subject].push(lesson);

      return groups;
    }, {});
  }, [filteredLessons]);

  const totalSubjects = subjects.length - 1;

  function closeLesson() {
    setSelectedLesson(null);
  }

  if (loading) {
    return (
      <div className="student-lessons-loading">
        <div className="student-lessons-spinner" />
        <h3>Loading your lessons</h3>
        <p>Please wait while we organize your learning materials.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="student-lessons-error">
        <div className="student-lessons-error-icon">
          <BookOpen size={28} />
        </div>

        <h2>Unable to load lessons</h2>
        <p>{error}</p>

        <button onClick={() => window.location.reload()}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="student-lessons-page">

      {/* PAGE HEADER */}

      <div className="student-lessons-header">
        <div>
          <span className="student-lessons-eyebrow">
            YOUR LEARNING SPACE
          </span>

          <h1>Lessons & Learning</h1>

          <p>
            Explore your classroom lessons and continue learning
            at your own pace.
          </p>
        </div>

        <div className="student-lessons-header-icon">
          <BookOpen size={38} />
        </div>
      </div>

      {/* SUMMARY CARDS */}

      <div className="student-lessons-stats">

        <div className="student-lessons-stat">
          <div className="student-lessons-stat-icon navy">
            <BookOpen size={21} />
          </div>

          <div>
            <span>Total Lessons</span>
            <strong>{lessons.length}</strong>
            <small>Published lessons</small>
          </div>
        </div>

        <div className="student-lessons-stat">
          <div className="student-lessons-stat-icon purple">
            <Library size={21} />
          </div>

          <div>
            <span>Subjects</span>
            <strong>{totalSubjects}</strong>
            <small>Available subjects</small>
          </div>
        </div>

        <div className="student-lessons-stat">
          <div className="student-lessons-stat-icon berry">
            <GraduationCap size={22} />
          </div>

          <div>
            <span>Showing</span>
            <strong>{filteredLessons.length}</strong>
            <small>Matching lessons</small>
          </div>
        </div>

      </div>

      {/* SEARCH AND FILTER */}

      <div className="student-lessons-toolbar">

        <div className="student-lessons-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search lessons, subjects or teachers..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <div className="student-lessons-filter">
          <label htmlFor="lesson-subject-filter">
            Subject
          </label>

          <select
            id="lesson-subject-filter"
            value={selectedSubject}
            onChange={(event) => setSelectedSubject(event.target.value)}
          >
            {subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>

      </div>

      {/* SUBJECT FILTER CHIPS */}

      <div className="student-lessons-subject-chips">

        {subjects.map((subject) => (
          <button
            key={subject}
            type="button"
            className={
              selectedSubject === subject ? "active" : ""
            }
            onClick={() => setSelectedSubject(subject)}
          >
            {subject}
          </button>
        ))}

      </div>

      {/* LESSON LIST */}

      {filteredLessons.length === 0 && academicCourses.length === 0 ? (
        <div className="student-lessons-empty">

          <div className="student-lessons-empty-icon">
            <BookMarked size={34} />
          </div>

          <h2>
            {lessons.length === 0
              ? "No lessons published yet"
              : "No matching lessons found"}
          </h2>

          <p>
            {lessons.length === 0
              ? "Your teachers have not published any lessons for your class yet. Check again later."
              : "Try another search term or select a different subject."}
          </p>

          {lessons.length > 0 && (
            <button
              onClick={() => {
                setSearch("");
                setSelectedSubject("All Subjects");
              }}
            >
              Clear Filters
            </button>
          )}

        </div>
      ) : (

        <div className="student-lessons-groups">

          {Object.entries(groupedLessons).map(
            ([subject, subjectLessons]) => (

              <section
                className="student-lessons-subject-section"
                key={subject}
              >

                <div className="student-lessons-subject-heading">

                  <div className="student-lessons-subject-icon">
                    <GraduationCap size={21} />
                  </div>

                  <div>
                    <h2>{subject}</h2>
                    <p>
                      {subjectLessons.length}{" "}
                      {subjectLessons.length === 1
                        ? "lesson"
                        : "lessons"}{" "}
                      available
                    </p>
                  </div>

                </div>

                <div className="student-lessons-grid">

                  {subjectLessons.map((lesson) => (

                    <article
                      className="student-lesson-card"
                      key={lesson.id}
                    >

                      <div className="student-lesson-card-top">

                        <div className="student-lesson-card-icon">
                          <FileText size={23} />
                        </div>

                        <span className="student-lesson-available">
                          Available
                        </span>

                      </div>

                      <div className="student-lesson-card-content">

                        <span className="student-lesson-subject">
                          {lesson.subject}
                        </span>

                        <h3>{lesson.title}</h3>

                        <p className="student-lesson-description">
                          {lesson.content
                            ? lesson.content.slice(0, 125) +
                              (lesson.content.length > 125 ? "..." : "")
                            : "Open this lesson to view the learning content."}
                        </p>

                      </div>

                      <div className="student-lesson-card-meta">

                        <span>
                          <UserRound size={14} />
                          {lesson.teacher || "Teacher"}
                        </span>

                        <span>
                          <CalendarDays size={14} />
                          {formatDate(lesson.createdAt)}
                        </span>

                      </div>

                      <button
                        className="student-lesson-open-button"
                        onClick={() => setSelectedLesson(lesson)}
                      >
                        Open Lesson
                        <ChevronRight size={17} />
                      </button>

                    </article>

                  ))}

                </div>

              </section>

            )
          )}

        </div>

      )}
      {/* ==========================================
    INSTITUTION ACADEMIC COURSES
========================================== */}

{academicCourses.length > 0 && (
  <section className="student-academic-courses">

    <div className="student-academic-heading">
      <div>
        <span>YOUR CLASSROOM LEARNING</span>
        <h2>Academic Courses</h2>
        <p>
          Courses published by your institution teachers.
        </p>
      </div>

      <div className="student-academic-count">
        <BookOpen size={19} />
        {academicCourses.length} Courses
      </div>
    </div>

    <div className="student-academic-grid">

      {academicCourses.map((course) => {

        const totalLessons = course.chapters.reduce(
          (total, chapter) =>
            total + chapter.lessons.length,
          0
        );

        return (
          <article
            className="student-academic-card"
            key={course.id}
          >

            <div className="student-academic-card-banner">
              <div className="student-academic-banner-icon">
                <GraduationCap size={34} />
              </div>

              <span className="student-academic-published">
                Published
              </span>
            </div>

            <div className="student-academic-card-body">

              <span className="student-academic-subject">
                {course.subject}
              </span>

              <h3>{course.title}</h3>

              <p>
                {course.description ||
                  "Explore the lessons and learning videos in this course."}
              </p>

              <div className="student-academic-meta">
                <span>
                  <UserRound size={14} />
                  {course.teacher || "Teacher"}
                </span>

                <span>
                  <Layers size={14} />
                  {course.chapters.length} Chapters
                </span>

                <span>
                  <Video size={14} />
                  {totalLessons} Lessons
                </span>
              </div>

              <button
                className="student-academic-open"
                onClick={() => setSelectedCourse(course)}
              >
                Explore Course
                <ChevronRight size={17} />
              </button>

            </div>
          </article>
        );
      })}

    </div>
  </section>
)}

      {/* LESSON READING VIEW */}

      {selectedLesson && (

        <div
          className="student-lesson-modal-overlay"
          onClick={closeLesson}
        >

          <div
            className="student-lesson-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="student-lesson-modal-header">

              <button
                className="student-lesson-back-button"
                onClick={closeLesson}
              >
                <ArrowLeft size={18} />
                Back to Lessons
              </button>

              <button
                className="student-lesson-close-button"
                onClick={closeLesson}
                aria-label="Close lesson"
              >
                <X size={20} />
              </button>

            </div>

            <div className="student-lesson-modal-body">

              <span className="student-lesson-modal-subject">
                {selectedLesson.subject}
              </span>

              <h1>{selectedLesson.title}</h1>

              <div className="student-lesson-modal-meta">

                <span>
                  <UserRound size={16} />
                  {selectedLesson.teacher || "Teacher"}
                </span>

                <span>
                  <CalendarDays size={16} />
                  {formatDate(selectedLesson.createdAt)}
                </span>

              </div>

              <div className="student-lesson-content">

                <div className="student-lesson-content-heading">
                  <BookOpen size={21} />
                  <h2>Lesson Content</h2>
                </div>

                <div className="student-lesson-content-text">
                  {selectedLesson.content || "No lesson content available."}
                </div>

              </div>

              <div className="student-lesson-reading-footer">
                <Clock size={16} />
                Take your time and study this lesson carefully.
              </div>

            </div>

          </div>

        </div>

      )}
      {/* ==========================================
    ACADEMIC COURSE VIDEO PLAYER
========================================== */}

{selectedCourse && (
  <div
    className="student-lesson-modal-overlay"
    onClick={() => {
      setSelectedCourse(null);
      setSelectedVideoLesson(null);
    }}
  >
    <div
      className="student-lesson-modal academic-course-modal"
      onClick={(event) => event.stopPropagation()}
    >

      <div className="student-lesson-modal-header">

        <button
          className="student-lesson-back-button"
          onClick={() => {
            setSelectedCourse(null);
            setSelectedVideoLesson(null);
          }}
        >
          <ArrowLeft size={18} />
          Back to Lessons
        </button>

        <button
          className="student-lesson-close-button"
          onClick={() => {
            setSelectedCourse(null);
            setSelectedVideoLesson(null);
          }}
        >
          <X size={20} />
        </button>

      </div>

      <div className="academic-course-body">

        <span className="student-lesson-modal-subject">
          {selectedCourse.subject}
        </span>

        <h1>{selectedCourse.title}</h1>

        <p>{selectedCourse.description}</p>

        <div className="academic-course-teacher">
          <GraduationCap size={17} />
          Teacher: {selectedCourse.teacher}
        </div>

        {selectedVideoLesson ? (
          <div className="academic-video-section">

            <h2>{selectedVideoLesson.title}</h2>

            {selectedVideoLesson.videoUrl ? (
              <video
                key={selectedVideoLesson.id}
                controls
                autoPlay
                playsInline
                className="academic-video-player"
              >
                <source
                  src={selectedVideoLesson.videoUrl.startsWith("http")
                    ? selectedVideoLesson.videoUrl
                    : `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"}${selectedVideoLesson.videoUrl}`}
                />

                Your browser does not support video playback.
              </video>
            ) : (
              <div className="academic-no-video">
                <Video size={35} />
                <p>No video has been added to this lesson.</p>
              </div>
            )}

            <p>{selectedVideoLesson.description}</p>

            {selectedVideoLesson.content && (
              <div className="academic-video-content">
                <h3>Lesson Notes</h3>
                <p>{selectedVideoLesson.content}</p>
              </div>
            )}

            {selectedVideoLesson.materials?.length > 0 && (
              <div className="academic-materials">

                <h3>Learning Materials</h3>

                {selectedVideoLesson.materials.map((material) => (
                  <a
                    key={material.id}
                    href={
                      material.fileUrl.startsWith("http")
                        ? material.fileUrl
                        : `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"}${material.fileUrl}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="academic-material-link"
                  >
                    <FileText size={18} />
                    {material.title}
                    <Download size={16} />
                  </a>
                ))}

              </div>
            )}

          </div>
        ) : (
          <div className="academic-chapters">

            {selectedCourse.chapters.map((chapter, index) => (

              <div
                className="academic-chapter"
                key={chapter.id}
              >

                <div className="academic-chapter-heading">
                  <div>
                    <span>CHAPTER {index + 1}</span>
                    <h3>{chapter.title}</h3>
                  </div>

                  <span>
                    {chapter.lessons.length} Lessons
                  </span>
                </div>

                {chapter.lessons.map((lesson, lessonIndex) => (

                  <button
                    key={lesson.id}
                    className="academic-video-lesson"
                    onClick={() => setSelectedVideoLesson(lesson)}
                  >

                    <div className="academic-video-icon">
                      <Play size={17} />
                    </div>

                    <div className="academic-video-info">
                      <strong>{lesson.title}</strong>

                      <span>
                        Lesson {lessonIndex + 1}
                      </span>
                    </div>

                    <ChevronRight size={18} />

                  </button>

                ))}

              </div>

            ))}

          </div>
        )}

      </div>

    </div>
  </div>
)}

    </div>
  );
}