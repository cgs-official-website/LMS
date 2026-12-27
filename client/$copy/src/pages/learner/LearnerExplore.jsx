import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  BookOpen,
  Clock,
  Compass,
  Heart,
  Play,
  Search,
  Star,
  Users,
} from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  CourseThumbnail,
  EmptyState,
  ErrorState,
  formatCurrency,
  formatLevel,
  LoadingState,
} from "../../components/dashboard/DashboardShared";

function LearnerExplore() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [catalog, setCatalog] = useState({ categories: [], courses: [] });
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState("ALL");
  const [level, setLevel] = useState("ALL");
  const [priceType, setPriceType] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrollingId, setEnrollingId] = useState(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== "ALL") params.category = category;
      if (level !== "ALL") params.level = level;
      if (priceType !== "ALL") params.priceType = priceType;
      const result = await learnerApi.exploreCourses(params);
      setCatalog(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load course catalog.");
    } finally {
      setLoading(false);
    }
  }, [search, category, level, priceType]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleToggleWishlist = async (courseId) => {
    try {
      const res = await learnerApi.toggleWishlist(courseId);
      setCatalog((prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === courseId ? { ...c, isWishlisted: res.saved } : c
        ),
      }));
    } catch (err) {
      alert(err.response?.data?.message || "Could not update wishlist.");
    }
  };

  const handleEnroll = async (courseId) => {
    setEnrollingId(courseId);
    try {
      await learnerApi.enrollInCourse(courseId);
      navigate(`/learner/courses/${courseId}`);
    } catch (err) {
      alert(err.response?.data?.message || "Could not enroll in this course.");
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div>
      <section className="lrn-explore-hero">
        <h1>Discover Courses Built for Real Growth</h1>
        <p>
          Explore expert-led courses published by independent instructors. Learn on your schedule and earn verified certificates.
        </p>
        <div className="lrn-explore-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by topic, skill, or course name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="dash-btn dash-btn-outline dash-btn-sm"
              onClick={() => setSearch("")}
            >
              Clear
            </button>
          )}
        </div>
      </section>

      <div className="dash-toolbar">
        <div className="lrn-filter-chips">
          <button
            type="button"
            className={`lrn-chip ${category === "ALL" ? "active" : ""}`}
            onClick={() => setCategory("ALL")}
          >
            All Categories
          </button>
          {catalog.categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`lrn-chip ${category === cat ? "active" : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <select
            className="dash-select"
            style={{ width: 150 }}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="ALL">All Levels</option>
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
            <option value="ALL_LEVELS">General</option>
          </select>
          <select
            className="dash-select"
            style={{ width: 130 }}
            value={priceType}
            onChange={(e) => setPriceType(e.target.value)}
          >
            <option value="ALL">Any Price</option>
            <option value="free">Free Only</option>
            <option value="paid">Paid Only</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Discovering published courses..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCatalog} />
      ) : catalog.courses.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching courses found"
          description="Try broadening your search keywords or switching category filters."
          action={
            <button
              type="button"
              className="dash-btn dash-btn-outline dash-btn-sm"
              onClick={() => {
                setSearch("");
                setCategory("ALL");
                setLevel("ALL");
                setPriceType("ALL");
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="dash-course-grid">
          {catalog.courses.map((course) => (
            <article className="dash-course-card" key={course.id}>
              <CourseThumbnail
                title={course.title}
                category={course.category}
                thumbnailUrl={course.thumbnailUrl}
                badge={
                  <span className={`dash-badge ${course.price === 0 ? "badge-success" : "badge-info"}`}>
                    {formatCurrency(course.price)}
                  </span>
                }
              />
              <div className="dash-course-card-body">
                <div className="dash-course-meta-row">
                  <span className="dash-pill">{formatLevel(course.level)}</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700, color: "#1D356D" }}>
                    <Star size={13} fill={course.averageRating ? "#E5A53B" : "transparent"} color="#E5A53B" />
                    {course.averageRating || "New"} ({course.reviewCount})
                  </span>
                </div>

                <h3 className="dash-course-card-title">{course.title}</h3>
                <p className="dash-course-card-sub">
                  {course.subtitle || course.description}
                </p>
                <div style={{ fontSize: 12, color: "#52366F", fontWeight: 600, marginBottom: 10 }}>
                  By {course.instructorName}
                </div>

                <div className="dash-course-stats">
                  <span>
                    <BookOpen size={13} /> {course.lessonCount} lessons
                  </span>
                  <span>
                    <Clock size={13} /> {course.durationHours || 0}h
                  </span>
                  <span>
                    <Users size={13} /> {course.enrollmentCount}
                  </span>
                </div>

                <div className="dash-course-card-footer">
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <Link
                      to={`/learner/courses/${course.id}`}
                      className="dash-btn dash-btn-outline dash-btn-sm"
                    >
                      Preview
                    </Link>
                    <button
                      type="button"
                      className="dash-icon-btn"
                      onClick={() => handleToggleWishlist(course.id)}
                      title={course.isWishlisted ? "Remove from Wishlist" : "Save to Wishlist"}
                    >
                      <Heart
                        size={15}
                        color={course.isWishlisted ? "#C23E73" : "#64748B"}
                        fill={course.isWishlisted ? "#C23E73" : "transparent"}
                      />
                    </button>
                  </div>
                  {course.isEnrolled ? (
                    <Link
                      to={`/learner/courses/${course.id}`}
                      className="dash-btn dash-btn-primary dash-btn-sm"
                    >
                      <Play size={13} /> Continue ({Math.round(course.progressPercent)}%)
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="dash-btn dash-btn-accent dash-btn-sm"
                      onClick={() => handleEnroll(course.id)}
                      disabled={enrollingId === course.id}
                    >
                      {enrollingId === course.id ? "Enrolling..." : "Enroll Now"}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default LearnerExplore;
