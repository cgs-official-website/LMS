import React, { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  AvatarInitials,
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
  StarRating,
} from "../../components/dashboard/DashboardShared";

function InstructorReviews() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await instructorApi.getReviews();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  if (loading) return <LoadingState label="Loading learner feedback..." />;
  if (error) return <ErrorState message={error} onRetry={loadReviews} />;

  const { summary, reviews } = data;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Reviews & Ratings</h1>
          <p>Understand how learners experience your courses and content.</p>
        </div>
      </div>

      <div className="dash-card" style={{ marginBottom: 24 }}>
        <div className="inst-rating-summary">
          <div className="inst-rating-big">
            <div className="score">{summary.totalReviews ? summary.averageRating : "—"}</div>
            <StarRating value={summary.averageRating} size={18} />
            <small>
              Based on {summary.totalReviews} review{summary.totalReviews === 1 ? "" : "s"}
            </small>
          </div>

          <div className="inst-rating-bars">
            {summary.distribution.map((row) => (
              <div className="inst-rating-bar-row" key={row.stars}>
                <span>{row.stars} ★</span>
                <div className="dash-progress-track" style={{ flex: 1 }}>
                  <div
                    className="dash-progress-fill"
                    style={{ width: `${row.percentage}%`, background: "#E5A53B" }}
                  />
                </div>
                <span>{row.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <div>
            <h3>All Learner Reviews</h3>
            <p>Latest ratings submitted across your courses</p>
          </div>
        </div>

        {reviews.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No reviews yet"
            description="Reviews submitted by learners inside the course player will appear here."
          />
        ) : (
          reviews.map((review) => (
            <div className="inst-review-item" key={review.id}>
              <div className="inst-review-head">
                <div className="dash-user-cell">
                  <AvatarInitials name={review.learnerName} size={38} />
                  <div>
                    <strong>{review.learnerName}</strong>
                    <small>{review.courseTitle}</small>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <StarRating value={review.rating} size={15} />
                  <div style={{ fontSize: 11, color: "#7E8A9F", marginTop: 3 }}>
                    {formatDate(review.createdAt)}
                  </div>
                </div>
              </div>
              {review.comment && (
                <p style={{ margin: "6px 0 0 49px", color: "#3D4962", fontSize: 13.5, lineHeight: 1.6 }}>
                  {review.comment}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default InstructorReviews;
