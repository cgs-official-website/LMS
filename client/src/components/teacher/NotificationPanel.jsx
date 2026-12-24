import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, Clock, X } from "lucide-react";
import api from "../../services/api";
import "../../styles/notifications.css";

export default function NotificationPanel() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const containerRef = useRef(null);

  async function fetchNotifications() {
    try {
      const [notificationResponse, countResponse] = await Promise.all([
        api.get("/notifications"),
        api.get("/notifications/unread-count"),
      ]);

      setNotifications(notificationResponse.data);
      setUnreadCount(countResponse.data.count);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }

  // Load notifications when the component mounts.
  useEffect(() => {
    fetchNotifications();
  }, []);

  // Refresh notifications whenever the panel opens.
  useEffect(() => {
    if (open) {
      fetchNotifications();
    }
  }, [open]);

  // Close panel when clicking outside.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function markAsRead(id) {
    try {
      await api.patch(`/notifications/${id}/read`);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                isRead: true,
                readAt: new Date().toISOString(),
              }
            : item
        )
      );

      setUnreadCount((count) => Math.max(0, count - 1));
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not update notification."
      );
    }
  }

  async function markAllAsRead() {
    try {
      await api.patch("/notifications/mark-all-read");

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
          readAt: new Date().toISOString(),
        }))
      );

      setUnreadCount(0);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not update notifications."
      );
    }
  }

  return (
    <div className="notification-container" ref={containerRef}>
      {/* Notification Bell */}
      <button
        className={`notification-trigger ${open ? "active" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label="Notifications"
        aria-expanded={open}
        title="Notifications"
      >
        <Bell size={21} />

        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Popup */}
      {open && (
        <div className="notification-panel">
          <div className="notification-header">
            <div>
              <h3>Notifications</h3>
              <span>
                {unreadCount} unread
              </span>
            </div>

            <button
              className="notification-close"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
            >
              <X size={19} />
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              className="mark-all-button"
              onClick={markAllAsRead}
            >
              <CheckCheck size={16} />
              Mark all as read
            </button>
          )}

          {error && (
            <p className="notification-error">{error}</p>
          )}

          <div className="notification-list">
            {loading ? (
              <p className="notification-empty">
                Loading notifications...
              </p>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                <Bell size={30} />
                <p>No notifications yet.</p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  className={`notification-item ${
                    item.isRead ? "read" : "unread"
                  }`}
                  key={item.id}
                >
                  <div className="notification-item-content">
                    <strong>{item.title}</strong>

                    <p>{item.message}</p>

                    <small>
                      <Clock size={13} />
                      {new Date(item.createdAt).toLocaleString()}
                    </small>
                  </div>

                  {!item.isRead && (
                    <button
                      className="mark-read-button"
                      onClick={() => markAsRead(item.id)}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}