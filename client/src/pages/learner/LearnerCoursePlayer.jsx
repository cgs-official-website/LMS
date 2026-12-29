import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  Lock,
  Megaphone,
  MessageSquare,
  Paperclip,
  Play,
  Send,
  Star,
  Video,
} from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  AvatarInitials,
  EmptyState,
  ErrorState,
  formatCurrency,
  formatDate,
  formatLevel,
  LoadingState,
  Modal,
  StarRating,
} from "../../components/dashboard/DashboardShared";

const TYPE_ICON = {
  VIDEO: Video,
  ARTICLE: FileText,
  RESOURCE: Paperclip,
};

function LearnerCoursePlayer() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [updatingLesson, setUpdatingLesson] = useState(false);
  const [celebration, setCelebration] = useState("");

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState("");

  // Checkout modal for paid courses
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("CARD");

  // Q&A discussions state
  const [discussions, setDiscussions] = useState([]);
  const [qTitle, setQTitle] = useState("");
  const [qBody, setQBody] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await learnerApi.getCourseDetail(courseId);
      setCourse(data);
      if (data.myReview) {
        setRating(data.myReview.rating);
        setComment(data.myReview.comment);
      }
      const allLessons = data.modules.flatMap((m) => m.lessons);
      setActiveLessonId((prev) => {
        if (prev && allLessons.some((l) => l.id === prev)) return prev;
        const firstIncomplete = allLessons.find((l) => !l.isCompleted);
        return firstIncomplete?.id || allLessons[0]?.id || null;
      });
    } catch (err) {
      setError(err.response?.data?.message || "Could not load course.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const loadDiscussions = useCallback(async () => {
    if (!course?.isEnrolled) return;
    try {
      const list = await learnerApi.listCourseDiscussions(course.id);
      setDiscussions(list);
    } catch {
      // ignore
    }
  }, [course?.id, course?.isEnrolled]);

  useEffect(() => {
    if (activeTab === "qa" && course?.isEnrolled) {
      loadDiscussions();
    }
  }, [activeTab, course?.isEnrolled, loadDiscussions]);

  if (loading) return <LoadingState label="Opening course workspace..." />;
  if (error) return <ErrorState message={error} onRetry={loadCourse} />;
  if (!course) return null;

  const allLessons = course.modules.flatMap((m) => m.lessons);
  const activeLesson = allLessons.find((l) => l.id === activeLessonId) || allLessons[0] || null;
  const activeIndex = activeLesson ? allLessons.findIndex((l) => l.id === activeLesson.id) : -1;
  const nextLesson = activeIndex >= 0 && activeIndex < allLessons.length - 1 ? allLessons[activeIndex + 1] : null;
  const completedCount = allLessons.filter((l) => l.isCompleted).length;
  const canViewLesson = activeLesson && (course.isEnrolled || activeLesson.isFreePreview);

  const handleEnroll = async (bypassCheckout = false) => {
    if (course.price > 0 && !bypassCheckout) {
      setCheckoutOpen(true);
      return;
    }
    setEnrolling(true);
    try {
      await learnerApi.enrollInCourse(course.id, paymentMethod);
      setCheckoutOpen(false);
      await loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to enroll in course.");
    } finally {
      setEnrolling(false);
    }
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    try {
      await learnerApi.createCourseDiscussion(course.id, { title: qTitle, body: qBody });
      setQTitle("");
      setQBody("");
      loadDiscussions();
    } catch (err) {
      alert(err.response?.data?.message || "Could not post question.");
    }
  };

  const handleReplyQuestion = async (e, discussionId) => {
    e.preventDefault();
    const text = replyDrafts[discussionId]?.trim();
    if (!text) return;
    try {
      await learnerApi.replyDiscussion(discussionId, text);
      setReplyDrafts((prev) => ({ ...prev, [discussionId]: "" }));
      loadDiscussions();
    } catch (err) {
      alert(err.response?.data?.message || "Could not post reply.");
    }
  };

  const handleToggleComplete = async (lesson, markDone) => {
    if (!course.enrollment) return;
    setUpdatingLesson(true);
    try {
      const res = await learnerApi.toggleLessonProgress(course.enrollment.id, lesson.id, markDone);
      if (res.certificateJustIssued) {
        setCelebration(
          `Congratulations! You completed this course and earned certificate ${res.certificate.certificateNumber}.`
        );
      }
      await loadCourse();
      if (markDone && nextLesson) {
        setActiveLessonId(nextLesson.id);
      }
    } catch (err) {
      alert(err.response?.data?.message || "Could not update lesson progress.");
    } finally {
      setUpdatingLesson(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewMsg("");
    try {
      await learnerApi.upsertReview(course.id, { rating, comment });
      setReviewMsg("Your review has been saved. Thank you!");
      loadCourse();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <div>
          <Link to={course.isEnrolled ? "/learner/my-courses" : "/learner/explore"} className="inst-builder-back">
            <ArrowLeft size={14} /> {course.isEnrolled ? "Back to My Learning" : "Back to Explore"}
          </Link>
          <h1 style={{ fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', fontSize: 26, color: "#2E1065", margin: 0 }}>
            {course.title}
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, flexWrap: "wrap", fontSize: 12.5, color: "#6B768B" }}>
            <span>By <strong style={{ color: "#52366F" }}>{course.instructorName}</strong></span>
            <span>·</span>
            <span>{course.category}</span>
            <span>·</span>
            <span>{formatLevel(course.level)}</span>
            <span>·</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Star size={13} fill="#E5A53B" color="#E5A53B" /> {course.averageRating || "New"} ({course.reviewCount})
            </span>
          </div>
        </div>

        {!course.isEnrolled && (
          <button
            type="button"
            className="dash-btn dash-btn-accent"
            onClick={() => handleEnroll(false)}
            disabled={enrolling}
          >
            {enrolling ? "Enrolling..." : `Enroll Now · ${formatCurrency(course.price)}`}
          </button>
        )}
      </div>

      {celebration && (
        <div className="dash-alert success" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Award size={18} /> {celebration}
          </span>
          <Link to="/learner/certificates" className="dash-btn dash-btn-primary dash-btn-sm">
            View Certificate
          </Link>
        </div>
      )}

      <div className="lrn-player-layout">
        {/* Main Stage */}
        <div>
          <div className="lrn-stage-card">
            {activeLesson && canViewLesson ? (
              <>
                {activeLesson.type === "VIDEO" && (
                  <div className="lrn-video-stage">
                    {activeLesson.videoUrl ? (
                      <iframe
                        src={activeLesson.videoUrl}
                        title={activeLesson.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div className="lrn-video-placeholder">
                        <div className="lrn-video-placeholder-icon">
                          <Play size={28} fill="#FFFFFF" />
                        </div>
                        <h3 style={{ color: "#FFFFFF", margin: "0 0 6px" }}>{activeLesson.title}</h3>
                        <p style={{ color: "rgba(237,233,254,0.85)", fontSize: 13, margin: 0 }}>
                          Video lecture ({activeLesson.durationMinutes || 0} min). Read the lesson notes below and mark complete when finished.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="lrn-stage-content">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <span className="dash-pill accent">{activeLesson.type}</span>
                    <small style={{ color: "#748096" }}>{activeLesson.durationMinutes || 0} min</small>
                  </div>
                  <h2 style={{ fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', fontSize: 22, color: "#2E1065", margin: "10px 0 4px" }}>
                    {activeLesson.title}
                  </h2>

                  {activeLesson.content && (
                    <div className="lrn-article-body">{activeLesson.content}</div>
                  )}

                  {activeLesson.resourceUrl && (
                    <a
                      href={activeLesson.resourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="dash-btn dash-btn-outline dash-btn-sm"
                      style={{ marginBottom: 16 }}
                    >
                      <ExternalLink size={14} /> Open Learning Resource
                    </a>
                  )}

                  {course.isEnrolled ? (
                    <div className="lrn-lesson-actions">
                      <button
                        type="button"
                        className={`dash-btn ${activeLesson.isCompleted ? "dash-btn-outline" : "dash-btn-primary"}`}
                        disabled={updatingLesson}
                        onClick={() => handleToggleComplete(activeLesson, !activeLesson.isCompleted)}
                      >
                        <CheckCircle2 size={16} />
                        {updatingLesson
                          ? "Saving..."
                          : activeLesson.isCompleted
                          ? "Completed (Undo)"
                          : nextLesson
                          ? "Mark Complete & Next"
                          : "Complete Course"}
                      </button>

                      {nextLesson && (
                        <button
                          type="button"
                          className="dash-btn dash-btn-outline dash-btn-sm"
                          onClick={() => setActiveLessonId(nextLesson.id)}
                        >
                          Next: {nextLesson.title.slice(0, 22)}{nextLesson.title.length > 22 ? "…" : ""} <ChevronRight size={14} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="lrn-lesson-actions">
                      <span style={{ fontSize: 13, color: "#6B768B" }}>
                        You are viewing a free preview lesson. Enroll to unlock the full curriculum & certificate.
                      </span>
                      <button
                        type="button"
                        className="dash-btn dash-btn-accent dash-btn-sm"
                        onClick={() => handleEnroll(false)}
                        disabled={enrolling}
                      >
                        Enroll Now
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : activeLesson ? (
              <div className="lrn-video-stage" style={{ padding: 36, textAlign: "center" }}>
                <Lock size={38} color="#F49BBF" style={{ marginBottom: 14 }} />
                <h3 style={{ color: "#FFFFFF", margin: "0 0 8px" }}>Enroll to unlock this lesson</h3>
                <p style={{ color: "rgba(237,233,254,0.85)", fontSize: 13.5, maxWidth: 420, margin: "0 0 18px" }}>
                  Get full access to all {allLessons.length} lessons, instructor announcements, and your completion certificate.
                </p>
                <button
                  type="button"
                  className="dash-btn dash-btn-mint"
                  onClick={() => handleEnroll(false)}
                  disabled={enrolling}
                >
                  {enrolling ? "Enrolling..." : `Enroll Now · ${formatCurrency(course.price)}`}
                </button>
              </div>
            ) : (
              <div style={{ padding: 32 }}>
                <EmptyState
                  icon={FileText}
                  title="No lessons published yet"
                  description="The instructor is preparing lessons for this course."
                />
              </div>
            )}
          </div>

          {/* Info Tabs */}
          <div className="dash-card" style={{ marginTop: 22 }}>
            <div className="dash-tabs" style={{ marginBottom: 18 }}>
              <button
                type="button"
                className={`dash-tab ${activeTab === "overview" ? "active" : ""}`}
                onClick={() => setActiveTab("overview")}
              >
                Overview
              </button>
              <button
                type="button"
                className={`dash-tab ${activeTab === "announcements" ? "active" : ""}`}
                onClick={() => setActiveTab("announcements")}
              >
                Announcements ({course.announcements.length})
              </button>
              <button
                type="button"
                className={`dash-tab ${activeTab === "reviews" ? "active" : ""}`}
                onClick={() => setActiveTab("reviews")}
              >
                Reviews ({course.reviews.length})
              </button>
              <button
                type="button"
                className={`dash-tab ${activeTab === "qa" ? "active" : ""}`}
                onClick={() => setActiveTab("qa")}
              >
                Q&A Discussions
              </button>
            </div>

            {activeTab === "overview" && (
              <div>
                <h3 style={{ color: "#2E1065", fontSize: 16, marginTop: 0 }}>About This Course</h3>
                <p style={{ color: "#4A5670", lineHeight: 1.75, fontSize: 14 }}>{course.description}</p>
                {course.learningObjectives?.length > 0 && (
                  <div style={{ marginTop: 18 }}>
                    <h4 style={{ color: "#2E1065", fontSize: 14, margin: "0 0 10px" }}>What You Will Learn</h4>
                    <ul style={{ margin: 0, paddingLeft: 20, color: "#3B4963", fontSize: 13.5, lineHeight: 1.8 }}>
                      {course.learningObjectives.map((obj, idx) => (
                        <li key={idx}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {activeTab === "announcements" && (
              course.announcements.length === 0 ? (
                <EmptyState
                  icon={Megaphone}
                  title="No announcements yet"
                  description={
                    course.isEnrolled
                      ? "Updates from your instructor will appear here."
                      : "Enroll in the course to receive instructor announcements."
                  }
                />
              ) : (
                course.announcements.map((a) => (
                  <div className="inst-announcement-item" key={a.id}>
                    <small style={{ color: "#748096" }}>{formatDate(a.createdAt)}</small>
                    <h4>{a.title}</h4>
                    <p>{a.message}</p>
                  </div>
                ))
              )
            )}

            {activeTab === "reviews" && (
              <div>
                {course.isEnrolled && (
                  <form
                    onSubmit={handleSubmitReview}
                    style={{
                      background: "#F8F7FC",
                      border: "1px solid #E9E5F2",
                      borderRadius: 12,
                      padding: 18,
                      marginBottom: 20,
                    }}
                  >
                    <h4 style={{ margin: "0 0 10px", fontSize: 14, color: "#2E1065" }}>
                      {course.myReview ? "Update Your Rating" : "Rate This Course"}
                    </h4>
                    {reviewMsg && <div className="dash-alert success">{reviewMsg}</div>}
                    <div style={{ marginBottom: 12 }}>
                      <StarRating value={rating} size={22} interactive onChange={setRating} />
                    </div>
                    <textarea
                      className="dash-textarea"
                      placeholder="Share what you liked or what could be improved..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      style={{ marginBottom: 10 }}
                    />
                    <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm" disabled={submittingReview}>
                      {submittingReview ? "Saving..." : "Submit Review"}
                    </button>
                  </form>
                )}

                {course.reviews.length === 0 ? (
                  <p style={{ color: "#748096", fontSize: 13 }}>No reviews yet. Be the first to review!</p>
                ) : (
                  course.reviews.map((r) => (
                    <div className="inst-review-item" key={r.id}>
                      <div className="inst-review-head">
                        <div>
                          <strong style={{ color: "#2E1065" }}>
                            {r.learnerName} {r.isMine && <span className="dash-pill accent">You</span>}
                          </strong>
                          <div style={{ marginTop: 4 }}>
                            <StarRating value={r.rating} />
                          </div>
                        </div>
                        <small style={{ color: "#748096" }}>{formatDate(r.createdAt)}</small>
                      </div>
                      {r.comment && <p style={{ margin: 0, color: "#4A5670", fontSize: 13.5 }}>{r.comment}</p>}
                    </div>
                  ))
                )}
              </div>
            )}
            {activeTab === "qa" && (
              !course.isEnrolled ? (
                <EmptyState
                  icon={MessageSquare}
                  title="Enroll to join course discussions"
                  description="Ask questions directly to your instructor and learn alongside peers."
                />
              ) : (
                <div>
                  <form
                    onSubmit={handleAskQuestion}
                    style={{ background: "#F8F7FC", border: "1px solid #E9E5F2", borderRadius: 12, padding: 16, marginBottom: 18 }}
                  >
                    <h4 style={{ margin: "0 0 10px", fontSize: 14, color: "#2E1065" }}>Ask a Question</h4>
                    <input
                      className="dash-input"
                      placeholder="Short question title..."
                      value={qTitle}
                      onChange={(e) => setQTitle(e.target.value)}
                      required
                      style={{ marginBottom: 10 }}
                    />
                    <textarea
                      className="dash-textarea"
                      placeholder="Describe what you're stuck on..."
                      value={qBody}
                      onChange={(e) => setQBody(e.target.value)}
                      required
                      style={{ marginBottom: 10, minHeight: 74 }}
                    />
                    <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm">
                      <Send size={13} /> Post Question
                    </button>
                  </form>

                  {discussions.length === 0 ? (
                    <p style={{ color: "#748096", fontSize: 13 }}>No discussions yet. Start the first thread!</p>
                  ) : (
                    discussions.map((d) => (
                      <div key={d.id} className="inst-announcement-item">
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                          <div className="dash-user-cell">
                            <AvatarInitials name={d.author.name} size={30} />
                            <div>
                              <strong>{d.author.name}</strong>
                              <small>{formatDate(d.createdAt)}</small>
                            </div>
                          </div>
                          {d.isResolved && <span className="dash-badge badge-success">Resolved</span>}
                        </div>
                        <h4>{d.title}</h4>
                        <p>{d.body}</p>
                        {d.replies?.length > 0 && (
                          <div style={{ borderLeft: "3px solid #E9E5F2", paddingLeft: 12, marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                            {d.replies.map((r) => (
                              <div key={r.id} style={{ background: "#FFFFFF", padding: "8px 12px", borderRadius: 8 }}>
                                <strong style={{ fontSize: 12, color: "#2E1065" }}>
                                  {r.author.name} {r.author.role === "INSTRUCTOR" && <span className="dash-pill accent">Instructor</span>}
                                </strong>
                                <p style={{ margin: "3px 0 0", fontSize: 12.5 }}>{r.body}</p>
                              </div>
                            ))}
                          </div>
                        )}
                        <form onSubmit={(e) => handleReplyQuestion(e, d.id)} style={{ display: "flex", gap: 8, marginTop: 10 }}>
                          <input
                            className="dash-input"
                            placeholder="Add a reply..."
                            value={replyDrafts[d.id] || ""}
                            onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))}
                          />
                          <button type="submit" className="dash-btn dash-btn-outline dash-btn-sm">Reply</button>
                        </form>
                      </div>
                    ))
                  )}
                </div>
              )
            )}
          </div>
        </div>

        {/* Paid Course Checkout Modal */}
        <Modal
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          title="Complete Course Enrollment"
          subtitle="Secure checkout (records transaction & receipt in your Payment History)"
        >
          <div style={{ padding: "14px 16px", background: "#F8F7FC", borderRadius: 12, marginBottom: 16 }}>
            <strong style={{ color: "#2E1065", display: "block" }}>{course.title}</strong>
            <small style={{ color: "#748096" }}>By {course.instructorName}</small>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#C23E73", marginTop: 8 }}>
              {formatCurrency(course.price)}
            </div>
          </div>
          <div className="dash-field">
            <label>Payment Method</label>
            <select
              className="dash-select"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="CARD">Credit / Debit Card</option>
              <option value="UPI">UPI</option>
              <option value="NET_BANKING">Net Banking</option>
            </select>
          </div>
          <div className="dash-modal-actions">
            <button type="button" className="dash-btn dash-btn-outline" onClick={() => setCheckoutOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="dash-btn dash-btn-accent"
              disabled={enrolling}
              onClick={() => handleEnroll(true)}
            >
              {enrolling ? "Processing..." : `Pay ${formatCurrency(course.price)} & Enroll`}
            </button>
          </div>
        </Modal>

        {/* Right Syllabus */}
        <aside className="lrn-syllabus-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <strong style={{ fontSize: 15, color: "#2E1065" }}>Course Content</strong>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#C23E73" }}>
              {completedCount}/{allLessons.length}
            </span>
          </div>

          {course.isEnrolled && (
            <div style={{ marginBottom: 12 }}>
              <div className="dash-progress-track">
                <div
                  className={`dash-progress-fill ${course.enrollment.progressPercent >= 100 ? "complete" : ""}`}
                  style={{ width: `${course.enrollment.progressPercent}%` }}
                />
              </div>
              <small style={{ display: "block", marginTop: 5, color: "#748096" }}>
                {course.enrollment.progressPercent}% complete
              </small>
            </div>
          )}

          {course.modules.map((mod, mIdx) => (
            <div className="lrn-syllabus-module" key={mod.id}>
              <div className="lrn-syllabus-module-head">
                {mIdx + 1}. {mod.title}
              </div>
              {mod.lessons.map((lesson) => {
                const TypeIcon = TYPE_ICON[lesson.type] || FileText;
                const locked = !course.isEnrolled && !lesson.isFreePreview;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    className={`lrn-syllabus-lesson ${activeLesson?.id === lesson.id ? "active" : ""} ${
                      lesson.isCompleted ? "completed" : ""
                    }`}
                    onClick={() => setActiveLessonId(lesson.id)}
                  >
                    <span className="lrn-check-circle">
                      {lesson.isCompleted ? (
                        <Check size={12} />
                      ) : locked ? (
                        <Lock size={10} />
                      ) : (
                        <TypeIcon size={10} />
                      )}
                    </span>
                    <span className="lrn-syllabus-lesson-meta">
                      <span>{lesson.title}</span>
                      <small>
                        {lesson.durationMinutes || 0} min
                        {!course.isEnrolled && lesson.isFreePreview ? " · Preview" : ""}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}

export default LearnerCoursePlayer;
