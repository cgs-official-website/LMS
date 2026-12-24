import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Clock, Globe, Layers, Search } from "lucide-react";

import Navbar from "../../components/public/Navbar";
import Footer from "../../components/public/Footer";
import CourseDetailModal from "../../components/public/CourseDetailModal";
import api from "../../services/api";
import "../../styles/public/landing-page.css";

function PublicCoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    const activeQ = searchParams.get("q") || "";
    api
      .get("/public/courses", { params: { ...(activeQ ? { q: activeQ } : {}), limit: 50 } })
      .then((res) => {
        if (mounted) setCourses(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch((err) => {
        if (mounted) setError(err.response?.data?.message || "Failed to load published courses.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    setSearchParams(q ? { q } : {});
  };

  return (
    <div className="pub-shell">
      <Navbar forceSolid />

      <section className="pub-subpage-hero">
        <div className="pub-container">
          <span className="pub-hero-badge">Course Catalog</span>
          <h1>All Published Programs</h1>
          <p>
            Browse every approved course currently published on Unified LMS.
          </p>
        </div>
      </section>

      <section className="pub-section pub-section-light">
        <div className="pub-container">
          <form
            onSubmit={handleSearch}
            className="pub-search-form"
            style={{ maxWidth: 620, margin: "0 auto 32px" }}
          >
            <Search size={18} style={{ alignSelf: "center", color: "#64748B", marginLeft: 6 }} />
            <input
              type="search"
              placeholder="Search by course title, category, or instructor..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>

          {error && <div className="pub-alert-err">{error}</div>}

          {loading ? (
            <div className="pub-card-panel" style={{ textAlign: "center", color: "#64748B" }}>
              Loading published programs...
            </div>
          ) : courses.length > 0 ? (
            <div className="pub-courses-grid">
              {courses.map((course) => (
                <article className="pub-course-card" key={course.id}>
                  <div className="pub-course-cover">
                    {course.thumbnailUrl && <img src={course.thumbnailUrl} alt={course.title} />}
                    <div className="pub-course-cover-top">
                      <span className="pub-course-cat">{course.category?.name || "General"}</span>
                      <span className="pub-course-price-pill">
                        {course.type === "FREE" || !course.price
                          ? "Free"
                          : `₹${Number(course.price).toLocaleString("en-IN")}`}
                      </span>
                    </div>
                  </div>
                  <div className="pub-course-body">
                    <h3>{course.title}</h3>
                    <p className="pub-course-instructor">
                      Instructor: {course.instructor?.name || "Expert Instructor"}
                    </p>
                    <div className="pub-course-meta">
                      <span><Clock size={14} /> {course.durationHours || 0} hrs</span>
                      <span><Globe size={14} /> {course.language || "English"}</span>
                      <span><Layers size={14} /> {course._count?.modules ?? 0} modules</span>
                    </div>
                    <p style={{ color: "#64748B", fontSize: 14, lineHeight: 1.6, margin: "0 0 16px", flex: 1 }}>
                      {course.description}
                    </p>
                    <div className="pub-course-footer">
                      <span className="pub-price-text">
                        {course.type === "FREE" || !course.price
                          ? "Free"
                          : `₹${Number(course.price).toLocaleString("en-IN")}`}
                      </span>
                      <button
                        type="button"
                        className="pub-btn-outline-sm"
                        onClick={() => setSelectedCourse(course)}
                      >
                        View Course
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="pub-card-panel" style={{ textAlign: "center", color: "#64748B" }}>
              No published courses matched your search.
            </div>
          )}
        </div>
      </section>

      <Footer />

      {selectedCourse && (
        <CourseDetailModal
          courseSummary={selectedCourse}
          onClose={() => setSelectedCourse(null)}
        />
      )}
    </div>
  );
}

export default PublicCoursesPage;
