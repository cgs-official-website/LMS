import React from "react";

export default function CertificateModal({ certData, onClose }) {
  if (!certData) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="cert-card" onClick={(e) => e.stopPropagation()}>
        <div className="cert-border">
          <div className="cert-tag">CERTIFICATE OF COMPLETION</div>
          <h2>{certData.learnerName}</h2>
          <p>has successfully completed</p>
          <h3>{certData.course.title}</h3>
          <p className="muted">
            Category: {certData.course.category} • Duration: {certData.course.duration}
          </p>
          <div className="cert-actions">
            <button className="btn-primary" onClick={() => window.print()}>
              Print / Save PDF
            </button>
            <button className="btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}