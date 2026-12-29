import React, { useCallback, useEffect, useState } from "react";
import { Search, Users } from "lucide-react";

import { instructorApi } from "../../services/instructorApi";
import {
  AvatarInitials,
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
  StatusBadge,
} from "../../components/dashboard/DashboardShared";

function InstructorLearners() {
  const [data, setData] = useState({ courses: [], learners: [] });
  const [courseFilter, setCourseFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLearners = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (courseFilter) params.courseId = courseFilter;
      if (search.trim()) params.search = search.trim();
      const result = await instructorApi.listLearners(params);
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load enrolled learners.");
    } finally {
      setLoading(false);
    }
  }, [courseFilter, search]);

  useEffect(() => {
    loadLearners();
  }, [loadLearners]);

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Enrolled Learners</h1>
          <p>Monitor learner engagement, completion progress, and activity across your courses.</p>
        </div>
        <span className="dash-badge badge-info">{data.learners.length} Enrollments</span>
      </div>

      <div className="dash-toolbar">
        <select
          className="dash-select"
          style={{ width: 260 }}
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">All Courses</option>
          {data.courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        <div className="dash-search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search learner name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading enrolled learners..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLearners} />
      ) : data.learners.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No learners match your filters"
          description="Enrollments will appear here once learners join your published courses."
        />
      ) : (
        <div className="dash-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Course</th>
                  <th>Progress</th>
                  <th>Status</th>
                  <th>Enrolled</th>
                  <th>Last Active</th>
                </tr>
              </thead>
              <tbody>
                {data.learners.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="dash-user-cell">
                        <AvatarInitials name={item.learnerName} size={36} />
                        <div>
                          <strong>{item.learnerName}</strong>
                          <small>{item.learnerEmail}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong style={{ color: "#1F2A44", fontSize: 13 }}>{item.courseTitle}</strong>
                      <div style={{ fontSize: 11, color: "#7D889D" }}>{item.courseCategory}</div>
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        <div className="dash-progress-track">
                          <div
                            className={`dash-progress-fill ${item.progressPercent >= 100 ? "complete" : ""}`}
                            style={{ width: `${Math.round(item.progressPercent)}%` }}
                          />
                        </div>
                        <small style={{ fontWeight: 700, color: "#1D356D", width: 34 }}>
                          {Math.round(item.progressPercent)}%
                        </small>
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>{formatDate(item.enrolledAt)}</td>
                    <td>{formatDate(item.lastAccessedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default InstructorLearners;
