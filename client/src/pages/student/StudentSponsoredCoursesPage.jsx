import { useEffect, useState } from "react";

import {
  BookOpen,
  GraduationCap,
  CheckCircle,
  Search,
  Sparkles,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/student/sponsored-learning.css";

export default function StudentSponsoredCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadCourses = async () => {
    try {
      const response = await api.get(
        "/student/sponsored-courses"
      );

      setCourses(response.data);
    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Unable to load available courses."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const enrol = async (item) => {
    setBusy(item.course.id);
    setError("");
    setMessage("");

    try {
      await api.post(
        `/student/sponsored-courses/${item.sponsorshipId}/${item.course.id}/enrol`
      );

      setMessage(
        `You have successfully enrolled in ${item.course.title}.`
      );

      await loadCourses();
    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Unable to enrol in this course."
      );
    } finally {
      setBusy("");
    }
  };

  const filtered = courses.filter((item) =>
    item.course.title
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="ssl-loading">Loading courses...</div>;
  }

  return (
    <div className="ssl-page">

      <div className="ssl-header">
        <div>
          <span className="ssl-eyebrow">
            <Sparkles size={14} />
            LEARN SOMETHING NEW
          </span>

          <h1>Additional Learning</h1>

          <p>
            Explore optional courses provided by your
            institution. Choose what interests you and
            enrol when you are ready.
          </p>
        </div>

        <div className="ssl-header-icon">
          <GraduationCap size={42} />
        </div>
      </div>

      {message && (
        <div className="ssl-message success">
          <CheckCircle size={17} />
          {message}
        </div>
      )}

      {error && (
        <div className="ssl-message error">
          {error}
        </div>
      )}

      <div className="ssl-search">
        <Search size={18} />

        <input
          placeholder="Search additional courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="ssl-grid">
        {filtered.map((item) => {
          const course = item.course;

          return (
            <div className="ssl-card" key={course.id}>
              <div className="ssl-image">
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                  />
                ) : (
                  <BookOpen size={38} />
                )}

                <span>
                  {course.category || "General"}
                </span>
              </div>

              <div className="ssl-card-body">
                <h3>{course.title}</h3>

                <p>
                  {course.description?.slice(0, 120)}
                </p>

                <div className="ssl-details">
                  <span>
                    {course.level || "All Levels"}
                  </span>

                  <span>
                    {item.seatsRemaining} seats available
                  </span>
                </div>

                {item.enrolled ? (
                  <button
                    className="ssl-enrolled"
                    disabled
                  >
                    <CheckCircle size={16} />
                    Enrolled
                  </button>
                ) : (
                  <button
                    className="ssl-enrol"
                    disabled={
                      !item.canEnrol ||
                      busy === course.id
                    }
                    onClick={() => enrol(item)}
                  >
                    {busy === course.id
                      ? "Enrolling..."
                      : item.canEnrol
                        ? "Enrol Now"
                        : "Seats Full"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="ssl-empty">
          <GraduationCap size={40} />

          <h3>No additional courses available</h3>

          <p>
            Your institution has not made any optional
            courses available to your class yet.
          </p>
        </div>
      )}
    </div>
  );
}