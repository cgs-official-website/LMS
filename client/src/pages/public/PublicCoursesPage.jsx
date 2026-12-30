
import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Clock,
  Globe,
  Layers,
  Search,
  Filter,
  X,
} from "lucide-react";

import Navbar from "../../components/public/Navbar";
import Footer from "../../components/public/Footer";
import CourseDetailModal from "../../components/public/CourseDetailModal";
import api from "../../services/api";
import "../../styles/public/landing-page.css";

function PublicCoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(
    searchParams.get("category") || ""
  );

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);

  // Load the complete published catalogue.
  useEffect(() => {
    let mounted = true;

    const loadCourses = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/public/courses", {
          params: {
            limit: 100,
          },
        });

        if (mounted) {
          setCourses(
            Array.isArray(response.data?.data)
              ? response.data.data
              : []
          );
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              "Failed to load published courses."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadCourses();

    return () => {
      mounted = false;
    };
  }, []);

  // Keep filters synchronised with URL parameters.
  useEffect(() => {
    setQuery(searchParams.get("q") || "");
    setCategory(searchParams.get("category") || "");
  }, [searchParams]);

  // Build category options from the published catalogue.
  const categories = useMemo(() => {
    const uniqueCategories = courses
      .map((course) => course.category?.name?.trim())
      .filter(Boolean);

    return [...new Set(uniqueCategories)].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [courses]);

  // Apply search and category filters.
  const filteredCourses = useMemo(() => {
    const searchText = query.trim().toLowerCase();

    return courses.filter((course) => {
      const matchesSearch =
        !searchText ||
        course.title?.toLowerCase().includes(searchText) ||
        course.description?.toLowerCase().includes(searchText) ||
        course.category?.name?.toLowerCase().includes(searchText) ||
        course.instructor?.name?.toLowerCase().includes(searchText);

      const matchesCategory =
        !category || course.category?.name === category;

      return matchesSearch && matchesCategory;
    });
  }, [courses, query, category]);

  const handleSearch = (e) => {
    e.preventDefault();

    const params = {};

    if (query.trim()) {
      params.q = query.trim();
    }

    if (category) {
      params.category = category;
    }

    setSearchParams(params);
  };

  const handleCategoryChange = (value) => {
    setCategory(value);

    const params = {};

    if (query.trim()) {
      params.q = query.trim();
    }

    if (value) {
      params.category = value;
    }

    setSearchParams(params);
  };

  const clearFilters = () => {
    setQuery("");
    setCategory("");
    setSearchParams({});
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

          {/* SEARCH AND CATEGORY FILTER */}

          <div
            style={{
              maxWidth: 850,
              margin: "0 auto 32px",
            }}
          >
            <form
              onSubmit={handleSearch}
              className="pub-search-form"
              style={{
                maxWidth: "100%",
                margin: "0 0 14px",
              }}
            >
              <Search
                size={18}
                style={{
                  alignSelf: "center",
                  color: "#64748B",
                  marginLeft: 6,
                }}
              />

              <input
                type="search"
                placeholder="Search by course title, category, or instructor..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />

              <button type="submit">Search</button>
            </form>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flex: 1,
                  minWidth: 220,
                }}
              >
                <Filter size={18} color="#64748B" />

                <select
                  value={category}
                  onChange={(e) =>
                    handleCategoryChange(e.target.value)
                  }
                  style={{
                    flex: 1,
                    minWidth: 180,
                    padding: "12px 14px",
                    border: "1px solid #CBD5E1",
                    borderRadius: 8,
                    background: "#FFFFFF",
                    color: "#334155",
                    fontSize: 14,
                    outline: "none",
                  }}
                >
                  <option value="">All categories</option>

                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {(query || category) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    border: "none",
                    background: "transparent",
                    color: "#475569",
                    cursor: "pointer",
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  <X size={15} />
                  Clear filters
                </button>
              )}
            </div>

            {!loading && !error && (
              <p
                style={{
                  color: "#64748B",
                  fontSize: 13,
                  marginTop: 14,
                }}
              >
                Showing {filteredCourses.length} of {courses.length} published courses
              </p>
            )}
          </div>

          {error && (
            <div className="pub-alert-err">
              {error}
            </div>
          )}

          {loading ? (
            <div
              className="pub-card-panel"
              style={{
                textAlign: "center",
                color: "#64748B",
              }}
            >
              Loading published programs...
            </div>
          ) : filteredCourses.length > 0 ? (
            <div className="pub-courses-grid">
              {filteredCourses.map((course) => (
                <article
                  className="pub-course-card"
                  key={course.id}
                >
                  <div className="pub-course-cover">
                    {course.thumbnailUrl && (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                      />
                    )}

                    <div className="pub-course-cover-top">
                      <span className="pub-course-cat">
                        {course.category?.name || "General"}
                      </span>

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
                      Instructor:{" "}
                      {course.instructor?.name || "Expert Instructor"}
                    </p>

                    <div className="pub-course-meta">
                      <span>
                        <Clock size={14} />
                        {course.durationHours || 0} hrs
                      </span>

                      <span>
                        <Globe size={14} />
                        {course.language || "English"}
                      </span>

                      <span>
                        <Layers size={14} />
                        {course._count?.modules ?? 0} modules
                      </span>
                    </div>

                    <p
                      style={{
                        color: "#64748B",
                        fontSize: 14,
                        lineHeight: 1.6,
                        margin: "0 0 16px",
                        flex: 1,
                      }}
                    >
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
            <div
              className="pub-card-panel"
              style={{
                textAlign: "center",
                color: "#64748B",
              }}
            >
              <h3>No published courses found</h3>

              <p>
                Try another search term or select a different category.
              </p>

              {(query || category) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="pub-btn-outline-sm"
                >
                  Clear filters
                </button>
              )}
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
