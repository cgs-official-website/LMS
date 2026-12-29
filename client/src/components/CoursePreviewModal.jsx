import React, { useState } from "react";

export default function CoursePreviewModal({ course, onClose, onRequestEnroll, onOpenCertificate }) {
  const [tab, setTab] = useState("summary");
  const [learnerName, setLearnerName] = useState("S. Sribhuvaneswari");
  const [learnerEmail, setLearnerEmail] = useState("sri@example.com");

  if (!course) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onRequestEnroll(course, { learnerName, learnerEmail });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{course.title}</h2>
            <p className="muted">
              By {course.instructor} | {course.institute}
            </p>
          </div>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="tab-row">
          {["info", "summary", "outline", "video", "certificate"].map((t) => (
            <button
              key={t}
              className={`tab-btn ${tab === t ? "active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>

        {tab === "info" && (
          <div className="tab-panel">
            <img src={course.thumbnail} alt={course.title} className="preview-img" />
            <p>{course.summary}</p>
          </div>
        )}

        {tab === "summary" && (
          <table className="info-table">
            <tbody>
              <tr><td>Course Status</td><td>{course.status}</td></tr>
              <tr><td>Course Level</td><td>{course.level}</td></tr>
              <tr><td>Course Type</td><td>{course.courseType}</td></tr>
              <tr><td>Category</td><td>{course.category}</td></tr>
              <tr><td>Duration</td><td>{course.duration}</td></tr>
              <tr><td>Credit Points</td><td>{course.credits}</td></tr>
              <tr><td>Access</td><td>{course.pricingType === "Free" ? "Free" : `Paid (₹${course.price})`}</td></tr>
            </tbody>
          </table>
        )}

        {tab === "outline" && (
          <ul className="module-list">
            {course.modules.map((m, idx) => (
              <li key={idx}>
                <b>{m.week}:</b> {m.title} ({m.duration})
              </li>
            ))}
          </ul>
        )}

        {tab === "video" && (
          <div className="tab-panel">
            {course.videoUrl ? (
              <video src={course.videoUrl} controls className="preview-video" />
            ) : (
              <p className="muted">No lecture video uploaded yet. Instructor can upload in Instructor Studio.</p>
            )}
          </div>
        )}

        {tab === "certificate" && (
          <div className="tab-panel">
            <p>Completion certificate is generated after course & exam verification.</p>
            <button className="btn-secondary" onClick={() => onOpenCertificate(course, learnerName)}>
              Preview Certificate
            </button>
          </div>
        )}

        <form className="enroll-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={learnerName}
            onChange={(e) => setLearnerName(e.target.value)}
            placeholder="Learner Name"
            required
          />
          <input
            type="email"
            value={learnerEmail}
            onChange={(e) => setLearnerEmail(e.target.value)}
            placeholder="Learner Email"
            required
          />
          <button type="submit" className="btn-primary">
            {course.pricingType === "Free"
              ? "Send Free Enrollment Request to Super Admin"
              : `Pay ₹${course.price} & Send Request to Super Admin`}
          </button>
        </form>
      </div>
    </div>
  );
}