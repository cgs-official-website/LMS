import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Compass, Heart, Play, Star, Trash2 } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  CourseThumbnail,
  EmptyState,
  ErrorState,
  formatCurrency,
  formatLevel,
  LoadingState,
} from "../../components/dashboard/DashboardShared";

function LearnerWishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await learnerApi.listWishlist());
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load wishlist.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const handleRemove = async (courseId) => {
    try {
      await learnerApi.toggleWishlist(courseId);
      setItems((prev) => prev.filter((item) => item.courseId !== courseId));
    } catch (err) {
      alert(err.response?.data?.message || "Could not update wishlist.");
    }
  };

  if (loading) return <LoadingState label="Loading your saved courses..." />;
  if (error) return <ErrorState message={error} onRetry={loadWishlist} />;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>My Wishlist</h1>
          <p>Courses you saved to explore or enroll in later.</p>
        </div>
        <span className="dash-badge badge-info">{items.length} Saved</span>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart icon on any course in the Explore catalog to save it here."
          action={
            <Link to="/learner/explore" className="dash-btn dash-btn-primary dash-btn-sm">
              <Compass size={14} /> Explore Courses
            </Link>
          }
        />
      ) : (
        <div className="dash-course-grid">
          {items.map((item) => (
            <article className="dash-course-card" key={item.id}>
              <CourseThumbnail
                title={item.title}
                category={item.category}
                thumbnailUrl={item.thumbnailUrl}
                badge={
                  <span className={`dash-badge ${item.price === 0 ? "badge-success" : "badge-info"}`}>
                    {formatCurrency(item.price)}
                  </span>
                }
              />
              <div className="dash-course-card-body">
                <div className="dash-course-meta-row">
                  <span className="dash-pill">{formatLevel(item.level)}</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700, color: "#1D356D" }}>
                    <Star size={13} fill={item.averageRating ? "#E5A53B" : "transparent"} color="#E5A53B" />
                    {item.averageRating || "New"}
                  </span>
                </div>
                <h3 className="dash-course-card-title">{item.title}</h3>
                <p className="dash-course-card-sub">{item.subtitle || `By ${item.instructorName}`}</p>
                <div className="dash-course-stats">
                  <span><BookOpen size={13} /> {item.lessonCount} lessons</span>
                  <span>By {item.instructorName}</span>
                </div>
                <div className="dash-course-card-footer">
                  <Link to={`/learner/courses/${item.courseId}`} className="dash-btn dash-btn-primary dash-btn-sm">
                    <Play size={13} /> {item.isEnrolled ? "Continue" : "View Course"}
                  </Link>
                  <button
                    type="button"
                    className="dash-icon-btn danger"
                    onClick={() => handleRemove(item.courseId)}
                    title="Remove from Wishlist"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default LearnerWishlist;
