import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Clock, Globe, Layers, UserCheck } from "lucide-react";
import api from "../../services/api";

function CourseDetailModal({ courseSummary, onClose }) {
  const [course, setCourse] = useState(courseSummary);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get(`/public/courses/${courseSummary.id}`)
      .then((res) => {
        if (mounted && res.data?.data) setCourse(res.data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [courseSummary.id]);

  const modules = Array.isArray(course.modules) ? course.modules : [];
  const totalLessons = modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);

  return (
    <div
      className="pub-modal-overlay"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="pub-modal" role="dialog" aria-modal="true" aria-label={course.title}>
        <div className="pub-modal-head">
          <h3>{course.title}</h3>
          <button type="button" className="pub-modal-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="pub-modal-body">
          {course.thumbnailUrl && (
            <div
              style={{
                borderRadius: 14,
                overflow: "hidden",
                marginBottom: 16,
                maxHeight: 220,
                border: "1px solid #E9E5F2",
              }}
            >
              <img
                src={course.thumbnailUrl}
                alt={course.title}
                style={{ width: "100%", height: 220, objectFit: "cover", display: "block" }}
              />
            </div>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
            <span className="pub-course-cat">{course.category?.name || "General"}</span>
            <span className="pub-course-cat">
              {course.type === "FREE" || !course.price
                ? "Free"
                : `₹${Number(course.price).toLocaleString("en-IN")}`}
            </span>
          </div>

          <p style={{ margin: "0 0 18px", color: "#475569", lineHeight: 1.7 }}>
            {course.description}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 12,
              padding: 14,
              borderRadius: 12,
              background: "#F8F7FC",
              border: "1px solid #E9E5F2",
              marginBottom: 20,
              fontSize: 13,
            }}
          >
            <div>
              <span style={{ color: "#64748B", display: "block" }}>Instructor</span>
              <b><UserCheck size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />{course.instructor?.name || "Expert Instructor"}</b>
            </div>
            <div>
              <span style={{ color: "#64748B", display: "block" }}>Duration</span>
              <b><Clock size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />{course.durationHours || 0} hours</b>
            </div>
            <div>
              <span style={{ color: "#64748B", display: "block" }}>Language</span>
              <b><Globe size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />{course.language || "English"}</b>
            </div>
            <div>
              <span style={{ color: "#64748B", display: "block" }}>Curriculum</span>
              <b><Layers size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />{modules.length} modules · {totalLessons} lessons</b>
            </div>
            {(course._count?.materials > 0 || course._count?.assignments > 0 || course._count?.quizzes > 0) && (
              <div>
                <span style={{ color: "#64748B", display: "block" }}>Included</span>
                <b>
                  {course._count?.materials || 0} materials · {course._count?.assignments || 0} assignments · {course._count?.quizzes || 0} tests
                </b>
              </div>
            )}
          </div>

          {Array.isArray(course.learnOutcomes) && course.learnOutcomes.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ margin: "0 0 8px", color: "#1F2937" }}>What You Will Learn</h4>
              <ul style={{ margin: 0, paddingLeft: 20, color: "#475569", lineHeight: 1.7 }}>
                {course.learnOutcomes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <h4 style={{ margin: "0 0 10px", color: "#1F2937" }}>
            <BookOpen size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Course Syllabus
          </h4>
          {loading && !modules.length ? (
            <p style={{ color: "#64748B", fontSize: 14 }}>Loading full syllabus...</p>
          ) : modules.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {modules.map((m, idx) => (
                <details
                  key={m.id}
                  open={idx === 0}
                  style={{
                    border: "1px solid #E9E5F2",
                    borderRadius: 12,
                    padding: "10px 14px",
                    background: "#FFFFFF",
                  }}
                >
                  <summary style={{ cursor: "pointer", fontWeight: 700, color: "#1F2937" }}>
                    Module {idx + 1}: {m.title} ({m.lessons?.length || 0} lessons)
                  </summary>
                  {m.lessons?.length ? (
                    <ul style={{ margin: "8px 0 0", paddingLeft: 18, color: "#64748B", fontSize: 13 }}>
                      {m.lessons.map((l) => (
                        <li key={l.id} style={{ marginBottom: 4 }}>
                          {l.title} {l.durationMinutes ? `(${l.durationMinutes} min)` : ""}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </details>
              ))}
            </div>
          ) : (
            <p style={{ color: "#64748B", fontSize: 14 }}>Syllabus outline will be available upon enrollment.</p>
          )}

          <div style={{ marginTop: 22, display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="pub-btn-outline-sm" onClick={onClose}>
              Close
            </button>
            <Link to="/register" className="pub-btn-primary">
              Sign Up to Enroll →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CourseDetailModal;
