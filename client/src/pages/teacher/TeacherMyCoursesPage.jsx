import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Search,
  Clock3,
  GraduationCap,
  Heart,
  PlayCircle,
  CheckCircle2,
  Bookmark,
  BookMarked,
  RefreshCw,
  ArrowRight,
  UserRound,
  X,
} from "lucide-react";

import api, { API_BASE_URL } from "../../services/api";
import "../../styles/teacher/teacher-my-courses.css";

const TABS = [
  { id: "learning", label: "Currently Learning", icon: PlayCircle },
  { id: "completed", label: "Completed", icon: CheckCircle2 },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "explore", label: "Explore Courses", icon: Search },
];

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    "Unable to load courses. Please try again."
  );
}

// Resolve uploaded course thumbnail paths.
function getCourseImage(course) {
  const thumbnail =
    course?.thumbnail ||
    course?.thumbnailUrl ||
    course?.imageUrl ||
    "";

  if (!thumbnail || typeof thumbnail !== "string") return "";

  const image = thumbnail.trim();

  if (/^(https?:|data:|blob:)/i.test(image)) {
    return image;
  }

  const backendOrigin = API_BASE_URL.startsWith("http")
    ? new URL(API_BASE_URL).origin
    : "";

  if (image.startsWith("/api/uploads/")) {
    return `${backendOrigin}${image}`;
  }

  if (image.startsWith("/uploads/")) {
    return `${backendOrigin}/api${image}`;
  }

  if (image.startsWith("uploads/")) {
    return `${API_BASE_URL}/${image}`;
  }

  return `${API_BASE_URL}/uploads/${image.replace(/^\/+/, "")}`;
}

// Get the correct free or paid course label.
function getCoursePrice(course) {
  const price = Number(course?.price ?? 0);

  if (course?.isFree === true || price <= 0) {
    return {
      label: "FREE",
      isFree: true,
    };
  }

  return {
    label: `₹${price.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`,
    isFree: false,
  };
}

function getInstructor(course) {
  return (
    course?.instructor?.name ||
    course?.instructorName ||
    course?.instructor?.firstName ||
    "Independent Instructor"
  );
}

function getProgress(course) {
  const value = Number(
    course?.progress ??
      course?.progressPercentage ??
      course?.enrollment?.progress ??
      0
  );

  return Math.min(100, Math.max(0, value));
}

function getDuration(course) {
  if (course?.durationHours) {
    return `${course.durationHours} hours`;
  }

  if (course?.duration) {
    return course.duration;
  }

  return "Self-paced";
}

function getCourseId(course) {
  return course?.courseId || course?.course?.id || course?.id;
}

function getCourseDetails(item) {
  return item?.course || item;
}

function CourseCard({
  course,
  type,
  onEnroll,
  onWishlist,
  onRemoveWishlist,
  onProgress,
  busy,
}) {
  const image = getCourseImage(course);
  const price = getCoursePrice(course);
  const progress = getProgress(course);
  const id = getCourseId(course);

  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="tm-course-card">
      <div className="tm-course-image">
        {image && !imageFailed ? (
          <img
            src={image}
            alt={course.title || "Course thumbnail"}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="tm-image-placeholder">
            <GraduationCap size={42} />
          </div>
        )}

        <span
          className={`tm-price-badge ${price.isFree ? "free" : "paid"}`}
          style={{
            position: "absolute",
            top: "12px",
            right: "12px",
            zIndex: 2,
            padding: "7px 13px",
            borderRadius: "20px",
            fontSize: "12px",
            fontWeight: 800,
            color: "#ffffff",
            background: price.isFree ? "#16845B" : "#71328B",
            boxShadow: "0 3px 10px rgba(0,0,0,0.16)",
          }}
        >
          {price.label}
        </span>

        {type === "completed" && (
          <span className="tm-status-badge completed">
            <CheckCircle2 size={13} />
            Completed
          </span>
        )}

        {type === "learning" && (
          <span className="tm-status-badge learning">
            Currently Learning
          </span>
        )}
      </div>

      <div className="tm-course-body">
        <div className="tm-course-category">
          {course.category || "General Learning"}
        </div>

        <h3>{course.title || "Untitled Course"}</h3>

        <p className="tm-course-description">
          {course.description ||
            "Explore this course and develop new skills."}
        </p>

        <div className="tm-course-instructor">
          <UserRound size={15} />
          <span>{getInstructor(course)}</span>
        </div>

        <div className="tm-course-meta">
          <span>
            <Clock3 size={14} />
            {getDuration(course)}
          </span>

          <span>
            <BookOpen size={14} />
            {course.lessonCount ??
              course._count?.lessons ??
              "Self-paced"}
            {typeof (course.lessonCount ?? course._count?.lessons) ===
            "number"
              ? " lessons"
              : ""}
          </span>
        </div>

        {type === "learning" && (
          <div className="tm-progress-section">
            <div className="tm-progress-heading">
              <span>Your Progress</span>
              <strong>{progress}%</strong>
            </div>

            <div className="tm-progress-track">
              <div
                className="tm-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>

            <button
              className="tm-primary-button tm-card-action"
              onClick={() => onProgress(course)}
              disabled={busy}
            >
              <PlayCircle size={16} />
              Continue Learning
            </button>
          </div>
        )}

        {type === "completed" && (
          <div className="tm-completed-footer">
            <span>
              <CheckCircle2 size={16} />
              Course completed
            </span>
          </div>
        )}

        {type === "wishlist" && (
          <div className="tm-card-actions">
            <button
              className="tm-primary-button"
              onClick={() => onEnroll(id)}
              disabled={busy}
            >
              Enroll Now
              <ArrowRight size={16} />
            </button>

            <button
              className="tm-icon-button remove"
              onClick={() => onRemoveWishlist(id)}
              disabled={busy}
              title="Remove from wishlist"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {type === "explore" && (
          <div className="tm-card-actions">
            <button
              className="tm-primary-button"
              onClick={() => onEnroll(id)}
              disabled={busy}
            >
              Enroll Now
              <ArrowRight size={16} />
            </button>

            <button
              className="tm-icon-button"
              onClick={() => onWishlist(id)}
              disabled={busy}
              title="Add to wishlist"
            >
              <Heart size={18} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default function TeacherMyCoursesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("learning");
  const [learning, setLearning] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [catalog, setCatalog] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadCourses() {
  setLoading(true);
  setError("");

  try {
    const [
      myCoursesResponse,
      catalogResponse,
      wishlistResponse,
    ] = await Promise.all([
      api.get("/public-learning/my-learning"),
      api.get("/public-learning/catalog"),
      api.get("/public-learning/wishlist"),
    ]);

    const myData = myCoursesResponse.data || {};
    const catalogData = catalogResponse.data || {};
    const wishlistData = wishlistResponse.data || {};

    const enrollments = myData.enrollments || myData.courses || [];

    const learningCourses = [];
    const completedCourses = [];

    enrollments.forEach((item) => {
      const course = {
        ...getCourseDetails(item),
        enrollmentId: item.id || item.enrollmentId,
        progress: item.progress ?? item.course?.progress ?? 0,
        status: item.status || item.course?.status,
      };

      if (
        String(item.status || course.status).toUpperCase() ===
        "COMPLETED"
      ) {
        completedCourses.push(course);
      } else {
        learningCourses.push(course);
      }
    });

    setLearning(learningCourses);
    setCompleted(completedCourses);

    // Load wishlist from its dedicated backend endpoint.
    setWishlist(
      (wishlistData.wishlist || []).map(getCourseDetails)
    );

    setCatalog(catalogData.courses || []);
  } catch (err) {
    setError(getErrorMessage(err));
  } finally {
    setLoading(false);
  }
}

  useEffect(() => {
    loadCourses();
  }, []);

  const currentCourses = useMemo(() => {
    switch (activeTab) {
      case "learning":
        return learning;
      case "completed":
        return completed;
      case "wishlist":
        return wishlist;
      case "explore":
        return catalog;
      default:
        return [];
    }
  }, [activeTab, learning, completed, wishlist, catalog]);

  const filteredCourses = currentCourses.filter((course) => {
    const query = search.toLowerCase();

    return (
      (course.title || "").toLowerCase().includes(query) ||
      getInstructor(course).toLowerCase().includes(query) ||
      (course.category || "").toLowerCase().includes(query)
    );
  });

  async function enrollCourse(courseId) {
    if (!courseId) return;

    setBusyId(courseId);
    setError("");
    setMessage("");

    try {
      await api.post(`/public-learning/enroll/${courseId}`);

      setMessage("Successfully enrolled in the course.");
      await loadCourses();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function addWishlist(courseId) {
    if (!courseId) return;

    setBusyId(courseId);
    setError("");
    setMessage("");

    try {
      await api.post(`/public-learning/wishlist/${courseId}`);

      setMessage("Course added to your wishlist.");
      await loadCourses();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function removeWishlist(courseId) {
    if (!courseId) return;

    setBusyId(courseId);
    setError("");
    setMessage("");

    try {
      await api.delete(`/public-learning/wishlist/${courseId}`);

      setMessage("Course removed from your wishlist.");
      await loadCourses();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function continueCourse(course) {
  const id = getCourseId(course);

  if (!id) {
    setError("Unable to open this course. Course ID is missing.");
    return;
  }

  const panelPrefix = location.pathname.startsWith("/student")
    ? "/student"
    : "/teacher";

  navigate(
    `${panelPrefix}/courses/${encodeURIComponent(id)}/learn`
  );
}
  function getCount(tab) {
    if (tab === "learning") return learning.length;
    if (tab === "completed") return completed.length;
    if (tab === "wishlist") return wishlist.length;
    return catalog.length;
  }

  return (
    <div className="tm-page">
      <div className="tm-header">
        <div>
          <span className="tm-eyebrow">PUBLIC LEARNING</span>
          <h1>My Courses</h1>
          <p>
            Explore new skills, continue learning and track your progress.
          </p>
        </div>

        <div className="tm-header-icon">
          <GraduationCap size={35} />
        </div>
      </div>

      <div className="tm-stats-grid">
        <div className="tm-stat-card">
          <div className="tm-stat-icon purple">
            <BookOpen size={21} />
          </div>
          <div>
            <span>Currently Learning</span>
            <strong>{learning.length}</strong>
          </div>
        </div>

        <div className="tm-stat-card">
          <div className="tm-stat-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Completed</span>
            <strong>{completed.length}</strong>
          </div>
        </div>

        <div className="tm-stat-card">
          <div className="tm-stat-icon pink">
            <Heart size={21} />
          </div>
          <div>
            <span>Wishlist</span>
            <strong>{wishlist.length}</strong>
          </div>
        </div>

        <div className="tm-stat-card">
          <div className="tm-stat-icon gold">
            <Bookmark size={21} />
          </div>
          <div>
            <span>Available Courses</span>
            <strong>{catalog.length}</strong>
          </div>
        </div>
      </div>

      <div className="tm-toolbar">
        <div className="tm-tabs">
          {TABS.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                className={`tm-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearch("");
                  setMessage("");
                }}
              >
                <Icon size={16} />
                {tab.label}
                <span>{getCount(tab.id)}</span>
              </button>
            );
          })}
        </div>

        <div className="tm-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="tm-alert error">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {message && (
        <div className="tm-alert success">
          {message}
          <button onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="tm-section-heading">
        <div>
          <h2>
            {TABS.find((tab) => tab.id === activeTab)?.label}
          </h2>
          <p>
            {activeTab === "learning" &&
              "Continue with the courses you have enrolled in."}
            {activeTab === "completed" &&
              "Your successfully completed courses."}
            {activeTab === "wishlist" &&
              "Courses you have saved to learn later."}
            {activeTab === "explore" &&
              "Discover courses published by independent instructors."}
          </p>
        </div>

        <button
          className="tm-refresh-button"
          onClick={loadCourses}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="tm-loading">
          <RefreshCw size={25} className="tm-spin" />
          <p>Loading your courses...</p>
        </div>
      ) : filteredCourses.length > 0 ? (
        <div className="tm-course-grid">
          {filteredCourses.map((course, index) => {
            const id = getCourseId(course);

            return (
              <CourseCard
                key={id || index}
                course={course}
                type={activeTab}
                onEnroll={enrollCourse}
                onWishlist={addWishlist}
                onRemoveWishlist={removeWishlist}
                onProgress={continueCourse}
                busy={busyId === id}
              />
            );
          })}
        </div>
      ) : (
        <div className="tm-empty-state">
          <div className="tm-empty-icon">
            {activeTab === "wishlist" ? (
              <Heart size={32} />
            ) : activeTab === "completed" ? (
              <CheckCircle2 size={32} />
            ) : activeTab === "explore" ? (
              <Search size={32} />
            ) : (
              <BookMarked size={32} />
            )}
          </div>

          <h3>
            {search
              ? "No matching courses found"
              : activeTab === "learning"
              ? "No courses in progress"
              : activeTab === "completed"
              ? "No completed courses yet"
              : activeTab === "wishlist"
              ? "Your wishlist is empty"
              : "No public courses available"}
          </h3>

          <p>
            {search
              ? "Try searching with a different course or instructor name."
              : activeTab === "learning"
              ? "Enroll in a public course to start learning."
              : activeTab === "completed"
              ? "Your completed courses will appear here."
              : activeTab === "wishlist"
              ? "Save interesting courses here and explore them later."
              : "Published courses from independent instructors will appear here."}
          </p>

          {activeTab !== "explore" && !search && (
            <button
              className="tm-primary-button"
              onClick={() => setActiveTab("explore")}
            >
              Explore Courses
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
