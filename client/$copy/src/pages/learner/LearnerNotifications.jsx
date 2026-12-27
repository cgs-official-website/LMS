import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Check, CheckCheck } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  EmptyState,
  ErrorState,
  formatDate,
  LoadingState,
} from "../../components/dashboard/DashboardShared";

function LearnerNotifications() {
  const [data, setData] = useState({ unreadCount: 0, notifications: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await learnerApi.getNotifications();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load updates.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await learnerApi.markNotificationRead(id);
      setData((prev) => ({
        unreadCount: Math.max(0, prev.unreadCount - 1),
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      }));
    } catch {
      // ignore
    }
  };

  const handleMarkAll = async () => {
    try {
      await learnerApi.markAllNotificationsRead();
      setData((prev) => ({
        unreadCount: 0,
        notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
      }));
    } catch {
      // ignore
    }
  };

  if (loading) return <LoadingState label="Loading your updates..." />;
  if (error) return <ErrorState message={error} onRetry={loadNotifications} />;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Updates & Announcements</h1>
          <p>Stay up to date with course news, instructor announcements, and earned certificates.</p>
        </div>
        {data.unreadCount > 0 && (
          <button type="button" className="dash-btn dash-btn-outline" onClick={handleMarkAll}>
            <CheckCheck size={16} /> Mark All Read ({data.unreadCount})
          </button>
        )}
      </div>

      {data.notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Course announcements and certificate alerts will show up here."
        />
      ) : (
        data.notifications.map((item) => (
          <div key={item.id} className={`lrn-notif-card ${item.isRead ? "" : "unread"}`}>
            <div className="lrn-notif-icon">
              <Bell size={18} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <strong style={{ color: "#1D356D", fontSize: 14 }}>{item.title}</strong>
                <small style={{ color: "#7E8A9F" }}>{formatDate(item.createdAt)}</small>
              </div>
              <p style={{ margin: "6px 0 8px", color: "#4A5670", fontSize: 13.5, lineHeight: 1.6 }}>
                {item.message}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {item.actionUrl && (
                  <Link to={item.actionUrl} className="dash-btn dash-btn-outline dash-btn-sm">
                    Open Link
                  </Link>
                )}
                {!item.isRead && (
                  <button
                    type="button"
                    className="dash-btn dash-btn-sm"
                    style={{ background: "#E5F6EE", color: "#1D7A54" }}
                    onClick={() => handleMarkRead(item.id)}
                  >
                    <Check size={13} /> Mark Read
                  </button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default LearnerNotifications;
