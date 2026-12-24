import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, Compass, Printer } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  EmptyState,
  ErrorState,
  formatDate,
  formatLevel,
  LoadingState,
  Modal,
} from "../../components/dashboard/DashboardShared";

function LearnerCertificates() {
  const [certificates, setCertificates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCertificates = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await learnerApi.listCertificates();
      setCertificates(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your certificates.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  return (
    <div>
      <div className="dash-page-header lrn-no-print">
        <div>
          <h1>My Certificates</h1>
          <p>Verified credentials automatically issued when you complete a course.</p>
        </div>
        <span className="dash-badge badge-success">{certificates.length} Earned</span>
      </div>

      {loading ? (
        <LoadingState label="Loading your certificates..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCertificates} />
      ) : certificates.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates earned yet"
          description="Finish all lessons in any enrolled course to automatically earn your printable Unified LMS certificate."
          action={
            <Link to="/learner/my-courses" className="dash-btn dash-btn-primary dash-btn-sm">
              <Compass size={14} /> Continue My Courses
            </Link>
          }
        />
      ) : (
        <div className="lrn-cert-grid lrn-no-print">
          {certificates.map((cert) => (
            <article className="lrn-cert-card" key={cert.id}>
              <div className="lrn-cert-banner">
                <div className="lrn-cert-seal">
                  <Award size={26} />
                </div>
                <h3>{cert.courseTitle}</h3>
                <span>Certificate of Completion</span>
              </div>
              <div className="lrn-cert-body">
                <div className="lrn-cert-meta-grid">
                  <div>
                    <small>Awarded To</small>
                    <strong>{cert.learnerName}</strong>
                  </div>
                  <div>
                    <small>Instructor</small>
                    <strong>{cert.instructorName}</strong>
                  </div>
                  <div>
                    <small>Credential ID</small>
                    <strong>{cert.certificateNumber}</strong>
                  </div>
                  <div>
                    <small>Issued On</small>
                    <strong>{formatDate(cert.issuedAt)}</strong>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button
                    type="button"
                    className="dash-btn dash-btn-primary dash-btn-sm"
                    onClick={() => setSelected(cert)}
                  >
                    <Award size={14} /> View Certificate
                  </button>
                  <button
                    type="button"
                    className="dash-btn dash-btn-outline dash-btn-sm"
                    onClick={() => {
                      setSelected(cert);
                      setTimeout(() => window.print(), 250);
                    }}
                  >
                    <Printer size={14} /> Print / PDF
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Certificate Preview"
        subtitle="Use Print / Save as PDF to download an official copy."
        width={760}
      >
        {selected && (
          <div>
            <div className="lrn-cert-printable">
              <div className="lrn-cert-sheet">
                <div className="lrn-cert-sheet-eyebrow">Unified LMS · Official Credential</div>
                <h2>Certificate of Completion</h2>
                <p style={{ margin: "0 0 6px", color: "#6B768B", fontSize: 13 }}>
                  This certifies that
                </p>
                <div className="lrn-cert-sheet-recipient">{selected.learnerName}</div>
                <p style={{ margin: "6px 0 4px", color: "#6B768B", fontSize: 13 }}>
                  has successfully completed the online course
                </p>
                <div className="lrn-cert-sheet-course">{selected.courseTitle}</div>
                <p style={{ fontSize: 12.5, color: "#748096", margin: 0 }}>
                  {selected.category} · {formatLevel(selected.level)} · {selected.durationHours || 0} hours
                </p>

                <div className="lrn-cert-sheet-footer">
                  <div>
                    <strong style={{ display: "block", color: "#1D356D" }}>{selected.instructorName}</strong>
                    <span>Course Instructor</span>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <strong style={{ display: "block", color: "#C23E73" }}>{selected.certificateNumber}</strong>
                    <span>Certificate ID</span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <strong style={{ display: "block", color: "#1D356D" }}>{formatDate(selected.issuedAt)}</strong>
                    <span>Date Issued</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="dash-modal-actions lrn-no-print">
              <button type="button" className="dash-btn dash-btn-outline" onClick={() => setSelected(null)}>
                Close
              </button>
              <button type="button" className="dash-btn dash-btn-primary" onClick={() => window.print()}>
                <Printer size={15} /> Print / Save PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default LearnerCertificates;
