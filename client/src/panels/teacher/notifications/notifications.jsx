import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  ClipboardList,
  BookOpen,
  CalendarDays,
  Megaphone,
  Settings,
  Clock,
  LoaderCircle,
} from "lucide-react";

import api from "../../../services/api";
import "../../../styles/notifications.css";

const icons = {
  GENERAL: Bell,
  ASSIGNMENT_DEADLINE: ClipboardList,
  NEW_SUBMISSION: BookOpen,
  CLASS_REMINDER: CalendarDays,
  ANNOUNCEMENT: Megaphone,
  SYSTEM: Settings,
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadNotifications() {
    try {
      setLoading(true);

      const response = await api.get("/notifications");

      setNotifications(response.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  async function markAsRead(id) {
    try {
      await api.patch(`/notifications/${id}/read`);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, isRead: true } : item
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update notification."
      );
    }
  }

  async function markAllAsRead() {
    try {
      await api.patch("/notifications/mark-all-read");

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update notifications."
      );
    }
  }

  const unreadCount = notifications.filter(
    (item) => !item.isRead
  ).length;

  const filteredNotifications = notifications.filter((item) => {
    if (filter === "UNREAD") return !item.isRead;
    if (filter === "READ") return item.isRead;
    return true;
  });

  return (
    <div className="notifications-page">
      <div className="notifications-page-header">
        <div>
          <span className="notifications-eyebrow">
            TEACHER WORKSPACE
          </span>

          <h1>Notifications</h1>

          <p>
            Stay updated with your classes, assessments and students.
          </p>
        </div>

        <button
          className="notifications-mark-all"
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
        >
          <CheckCheck size={17} />
          Mark all as read
        </button>
      </div>

      <div className="notification-summary">
        <div className="notification-summary-card">
          <div className="summary-icon">
            <Bell size={21} />
          </div>
          <div>
            <span>Total notifications</span>
            <h2>{notifications.length}</h2>
          </div>
        </div>

        <div className="notification-summary-card">
          <div className="summary-icon unread-icon">
            <Clock size={21} />
          </div>
          <div>
            <span>Unread notifications</span>
            <h2>{unreadCount}</h2>
          </div>
        </div>
      </div>

      <div className="notifications-content">
        <div className="notifications-toolbar">
          <h2>Recent activity</h2>

          <div className="notification-filters">
            {["ALL", "UNREAD", "READ"].map((value) => (
              <button
                key={value}
                className={filter === value ? "selected" : ""}
                onClick={() => setFilter(value)}
              >
                {value.charAt(0) + value.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="notifications-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="notifications-loading">
            <LoaderCircle className="loading-spinner" size={28} />
            <p>Loading notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="notifications-empty">
            <Bell size={38} />
            <h3>No notifications found</h3>
            <p>
              {filter === "UNREAD"
                ? "You have no unread notifications."
                : "Your notifications will appear here."}
            </p>
          </div>
        ) : (
          <div className="notifications-full-list">
            {filteredNotifications.map((item) => {
              const Icon = icons[item.type] || Bell;

              return (
                <div
                  key={item.id}
                  className={`notification-full-item ${
                    item.isRead ? "is-read" : "is-unread"
                  }`}
                >
                  <div className="notification-full-icon">
                    <Icon size={21} />
                  </div>

                  <div className="notification-full-details">
                    <div className="notification-full-title">
                      <h3>{item.title}</h3>

                      {!item.isRead && (
                        <span className="unread-indicator">
                          New
                        </span>
                      )}
                    </div>

                    <p>{item.message}</p>

                    <small>
                      <Clock size={13} />
                      {new Date(item.createdAt).toLocaleString()}
                    </small>
                  </div>

                  <div className="notification-full-actions">
                    {!item.isRead && (
                      <button onClick={() => markAsRead(item.id)}>
                        Mark as read
                      </button>
                    )}

                    {item.actionUrl && (
                      <button
                        onClick={async () => {
                          if (!item.isRead) {
                            await markAsRead(item.id);
                          }

                          window.location.href = item.actionUrl;
                        }}
                      >
                        View
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}