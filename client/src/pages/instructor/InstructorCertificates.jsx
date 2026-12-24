import React, { useCallback, useEffect, useState } from "react";
import { Award } from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  AvatarInitials,
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
} from "../../components/dashboard/DashboardShared";

function InstructorCertificates() {
  const [data, setData] = useState({ certificates: [], unissued: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await instructorApi.listCertificates();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load certificates.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleIssue = async (courseId, learnerId, name) => {
    try {
      await instructorApi.issueCertificate(courseId, learnerId);
      setToast(`Certificate issued to ${name}!`);
      setTimeout(() => setToast(""), 3000);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not issue certificate.");
    }
  };

  if (loading) return <LoadingState label="Loading issued certificates..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div>
      {toast && <div className="dash-alert success">{toast}</div>}

      <div className="dash-page-header">
        <div>
          <h1>Certificate Management</h1>
          <p>View verified certificates issued to learners who completed your courses.</p>
        </div>
        <span className="dash-badge badge-success">{data.certificates.length} Issued</span>
      </div>

      {data.unissued.length > 0 && (
        <div className="dash-card" style={{ marginBottom: 22 }}>
          <div className="dash-card-header">
            <div>
              <h3>Eligible for Manual Issue</h3>
              <p>Completed learners without a certificate record yet</p>
            </div>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Course</th>
                  <th>Completed</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.unissued.map((item) => (
                  <tr key={item.enrollmentId}>
                    <td>
                      <div className="dash-user-cell">
                        <AvatarInitials name={item.learnerName} size={34} />
                        <div>
                          <strong>{item.learnerName}</strong>
                          <small>{item.learnerEmail}</small>
                        </div>
                      </div>
                    </td>
                    <td>{item.courseTitle}</td>
                    <td>{formatDate(item.completedAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="dash-btn dash-btn-accent dash-btn-sm"
                        onClick={() => handleIssue(item.courseId, item.learnerId, item.learnerName)}
                      >
                        <Award size={13} /> Issue Certificate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="dash-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="dash-card-header" style={{ padding: "20px 24px 0" }}>
          <div>
            <h3>Issued Certificates</h3>
            <p>All completion credentials awarded across your courses</p>
          </div>
        </div>

        {data.certificates.length === 0 ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              icon={Award}
              title="No certificates issued yet"
              description="Certificates are automatically issued when learners complete 100% of your course."
            />
          </div>
        ) : (
          <div className="dash-table-wrap" style={{ marginTop: 14 }}>
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Credential ID</th>
                  <th>Learner</th>
                  <th>Course</th>
                  <th>Issued On</th>
                </tr>
              </thead>
              <tbody>
                {data.certificates.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="dash-badge badge-success">{c.certificateNumber}</span>
                    </td>
                    <td>
                      <div className="dash-user-cell">
                        <AvatarInitials name={c.learnerName} size={34} />
                        <div>
                          <strong>{c.learnerName}</strong>
                          <small>{c.learnerEmail}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{c.courseTitle}</strong>
                      <div style={{ fontSize: 11, color: "#7D889D" }}>{c.category}</div>
                    </td>
                    <td>{formatDate(c.issuedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default InstructorCertificates;
