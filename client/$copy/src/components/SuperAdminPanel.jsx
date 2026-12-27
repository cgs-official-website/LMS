import React from "react";

export default function SuperAdminPanel({ requests, onApprove, onReject }) {
  return (
    <section className="panel-card">
      <h2>Super Admin — Enrollment & Approval Queue</h2>
      <p className="muted">
        Learner request செய்தவுடன் இங்கே வரும். Approve செய்தால் Instructor-க்கு approval message அனுப்பப்படும்.
      </p>

      {requests.length === 0 ? (
        <p className="muted">No enrollment requests yet.</p>
      ) : (
        <table className="info-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Learner</th>
              <th>Course</th>
              <th>Type</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => (
              <tr key={req.id}>
                <td>{req.id}</td>
                <td>{req.learnerName}</td>
                <td>{req.courseTitle}</td>
                <td>{req.pricingType === "Free" ? "Free" : `₹${req.amount}`}</td>
                <td><b>{req.status}</b></td>
                <td>
                  {req.status === "Pending" ? (
                    <div className="action-row">
                      <button className="btn-approve" onClick={() => onApprove(req.id)}>
                        Approve & Notify Instructor
                      </button>
                      <button className="btn-reject" onClick={() => onReject(req.id)}>
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span>Processed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}