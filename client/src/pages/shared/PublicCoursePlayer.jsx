
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock3,
  GraduationCap,
  LoaderCircle,
  PlayCircle,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/shared/public-course-player.css";
export default function PublicCoursePlayer() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/public-learning/my-learning");
      const enrollments = response.data?.enrollments || [];

      const selected = enrollments.find((item) => {
        const itemCourse = item.course || item;
        return String(itemCourse.id || item.courseId) === String(courseId);
      });

      if (!selected) {
        throw new Error(
          "This course was not found in your enrolled courses."
        );
      }

      const selectedCourse = selected.course || selected;

      const chapters = [...(selectedCourse.chapters || [])]
        .sort((a, b) => (a.position || 0) - (b.position || 0))
        .map((chapter) => ({
          ...chapter,
          lessons: [...(chapter.lessons || [])].sort(
            (a, b) => (a.position || 0) - (b.position || 0)
          ),
        }));

      const normalizedCourse = {
        ...selectedCourse,
        chapters,
      };

      const lessons = chapters.flatMap((chapter) => chapter.lessons);

      if (!lessons.length) {
        setCourse(normalizedCourse);
        setEnrollment(selected);
        setActiveLesson(null);
        setCompletedLessons([]);
        return;
      }

      const completed = lessons
        .filter(
          (lesson) =>
            lesson.isCompleted === true ||
            lesson.completed === true ||
            lesson.progress?.some?.((item) => item.completed === true)
        )
        .map((lesson) => lesson.id);

      setCourse(normalizedCourse);
      setEnrollment(selected);
      setCompletedLessons(completed);
      setActiveLesson((current) => {
        if (current && lessons.some((lesson) => lesson.id === current.id)) {
          return lessons.find((lesson) => lesson.id === current.id);
        }

        return (
          lessons.find((lesson) => !completed.includes(lesson.id)) ||
          lessons[0]
        );
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load this course."
      );
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const lessons = useMemo(
    () => course?.chapters?.flatMap((chapter) => chapter.lessons) || [],
    [course]
  );

  const progress = lessons.length
    ? Math.round((completedLessons.length / lessons.length) * 100)
    : 0;

  async function markLessonComplete(lesson) {
    if (!lesson?.id || saving) return;

    const alreadyCompleted = completedLessons.includes(lesson.id);
    const nextCompleted = !alreadyCompleted;

    setSaving(true);
    setError("");

    try {
      await api.patch(
        `/public-learning/lessons/${lesson.id}/progress`,
        { completed: nextCompleted }
      );

      setCompletedLessons((current) =>
        nextCompleted
          ? [...current, lesson.id]
          : current.filter((id) => id !== lesson.id)
      );

      if (nextCompleted) {
        const nextLesson = lessons.find(
          (item) =>
            !completedLessons.includes(item.id) &&
            item.id !== lesson.id
        );

        if (nextLesson) {
          setActiveLesson(nextLesson);
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update lesson progress."
      );
    } finally {
      setSaving(false);
    }
  }

  function getVideoUrl(url) {
    if (!url) return "";

    const value = String(url).trim();

    if (value.includes("youtube.com/watch?v=")) {
      const id = new URL(value).searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : value;
    }

    if (value.includes("youtu.be/")) {
      const id = value.split("youtu.be/")[1]?.split(/[?&]/)[0];
      return id ? `https://www.youtube.com/embed/${id}` : value;
    }

    if (value.includes("vimeo.com/") && !value.includes("player.vimeo.com")) {
      const id = value.split("vimeo.com/")[1]?.split(/[?&]/)[0];
      return id ? `https://player.vimeo.com/video/${id}` : value;
    }

    return value;
  }

  function isDirectVideo(url) {
    return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url || "");
  }

  if (loading) {
    return (
      <div className="pcp-state">
        <LoaderCircle className="pcp-spin" size={32} />
        <p>Loading your course...</p>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="pcp-state">
        <h2>Unable to open course</h2>
        <p>{error}</p>
        <button onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Go back
        </button>
      </div>
    );
  }

  const videoUrl = getVideoUrl(activeLesson?.videoUrl);

  return (
    <main className="pcp-page">
      <header className="pcp-header">
        <button
          className="pcp-back"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Back to My Courses
        </button>

        <div className="pcp-course-heading">
          <div className="pcp-course-icon">
            <GraduationCap size={27} />
          </div>

          <div>
            <h1>{course?.title}</h1>
            <p>{course?.category || "Public Learning"}</p>
          </div>
        </div>
      </header>

      {error && <div className="pcp-error">{error}</div>}

      <section className="pcp-layout">
        <div className="pcp-main">
          <div className="pcp-video">
            {videoUrl ? (
              isDirectVideo(videoUrl) ? (
                <video
                  key={videoUrl}
                  src={videoUrl}
                  controls
                  controlsList="nodownload"
                  playsInline
                />
              ) : (
                <iframe
                  key={videoUrl}
                  src={videoUrl}
                  title={activeLesson?.title || "Course video"}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              )
            ) : (
              <div className="pcp-no-video">
                <PlayCircle size={54} />
                <h3>No video available</h3>
                <p>
                  {activeLesson?.content ||
                    "This lesson does not have a video attached."}
                </p>
              </div>
            )}
          </div>

          <div className="pcp-lesson-details">
            <div>
              <span className="pcp-eyebrow">CURRENT LESSON</span>
              <h2>{activeLesson?.title || "No lessons available"}</h2>
            </div>

            {activeLesson && (
              <button
                className="pcp-complete-button"
                onClick={() => markLessonComplete(activeLesson)}
                disabled={saving}
              >
                {saving ? (
                  <RefreshCw size={17} className="pcp-spin" />
                ) : completedLessons.includes(activeLesson.id) ? (
                  <CheckCircle2 size={17} />
                ) : (
                  <Circle size={17} />
                )}

                {completedLessons.includes(activeLesson.id)
                  ? "Mark as incomplete"
                  : "Mark as completed"}
              </button>
            )}
          </div>

          {activeLesson?.description && (
            <p className="pcp-description">
              {activeLesson.description}
            </p>
          )}

          {activeLesson?.content && (
            <div className="pcp-content">
              <h3>Lesson Notes</h3>
              <p>{activeLesson.content}</p>
            </div>
          )}

          {course?.description && (
            <div className="pcp-content">
              <h3>About this course</h3>
              <p>{course.description}</p>
            </div>
          )}
        </div>

        <aside className="pcp-sidebar">
          <div className="pcp-progress-card">
            <h3>Your Learning Progress</h3>

            <div className="pcp-progress-numbers">
              <strong>{progress}%</strong>
              <span>
                {completedLessons.length}/{lessons.length} lessons
              </span>
            </div>

            <div className="pcp-progress-track">
              <div style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="pcp-curriculum">
            <div className="pcp-curriculum-heading">
              <h3>Course Content</h3>
              <span>
                <BookOpen size={15} />
                {lessons.length} lessons
              </span>
            </div>

            {course?.chapters?.map((chapter, index) => (
              <div className="pcp-chapter" key={chapter.id}>
                <h4>
                  <span>Section {index + 1}</span>
                  {chapter.title}
                </h4>

                {chapter.lessons.map((lesson) => {
                  const isActive = activeLesson?.id === lesson.id;
                  const isCompleted = completedLessons.includes(lesson.id);

                  return (
                    <button
                      key={lesson.id}
                      className={`pcp-lesson ${
                        isActive ? "active" : ""
                      }`}
                      onClick={() => setActiveLesson(lesson)}
                    >
                      <span className="pcp-lesson-icon">
                        {isCompleted ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <PlayCircle size={18} />
                        )}
                      </span>

                      <span className="pcp-lesson-title">
                        {lesson.title}
                      </span>

                      {isActive && (
                        <span className="pcp-playing">Playing</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}

            {!lessons.length && (
              <p className="pcp-empty">
                No lessons have been added to this course yet.
              </p>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}
