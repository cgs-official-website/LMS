import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Clock,
  ExternalLink,
  Mail,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useNotifications } from "../../context/NotificationContext";

const EVENT_LABELS = {
  USER_REGISTERED: "User Registration",
  USER_LOGIN: "User Login",
  INSTITUTION_REQUEST: "Institution Request",
  INSTRUCTOR_REQUEST: "Instructor Request",
};

const formatTimestamp = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatRole = (role) =>
  role ? String(role).replace(/_/g, " ") : "SYSTEM";

export default function Notifications() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    total,
    summaryCounts,
    loading,
    error,
    clearError,
    streamConnected,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const [readFilter, setReadFilter] = useState("all");
  const [eventFilter, setEventFilter] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const [busyAll, setBusyAll] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    setActionError("");
    fetchNotifications({ filter: readFilter, eventKey: eventFilter, limit: 100, page: 1 });
  }, [readFilter, eventFilter, fetchNotifications]);

  const handleRefresh = async () => {
    setActionError("");
    clearError?.();
    setRefreshing(true);
    try {
      const result = await fetchNotifications({
        filter: readFilter,
        eventKey: eventFilter,
        limit: 100,
        page: 1,
      });
      if (result && result.ok === false) {
        setActionError(result.error || "Failed to refresh notifications.");
      }
    } catch (err) {
      setActionError(err.response?.data?.message || err.message || "Failed to refresh notifications.");
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notifications;
    return notifications.filter((n) =>
      [
        n.title,
        n.message,
        n.actorName,
        n.actorEmail,
        n.actorRole,
        n.requestStatus,
        n.eventKey,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [notifications, search]);

  const counts = useMemo(() => {
    if (summaryCounts && summaryCounts.totalStored >= 0) {
      return {
        requests: summaryCounts.requests ?? 0,
        loginsAndSignups: summaryCounts.loginsAndSignups ?? 0,
      };
    }
    const requests = notifications.filter(
      (n) => n.eventKey === "INSTITUTION_REQUEST" || n.eventKey === "INSTRUCTOR_REQUEST"
    ).length;
    const loginsAndSignups = notifications.filter(
      (n) => n.eventKey === "USER_REGISTERED" || n.eventKey === "USER_LOGIN"
    ).length;
    return { requests, loginsAndSignups };
  }, [summaryCounts, notifications]);

  const handleOpen = async (item) => {
    setActionError("");
    if (!item.isRead) {
      setBusyId(item.id);
      try {
        await markAsRead(item.id);
      } catch (err) {
        setActionError(err.response?.data?.message || err.message || "Failed to mark notification as read.");
        return;
      } finally {
        setBusyId("");
      }
    }
    if (item.actionUrl) {
      navigate(item.actionUrl);
    }
  };

  const handleMarkRead = async (item) => {
    if (item.isRead) return;
    setActionError("");
    setBusyId(item.id);
    try {
      await markAsRead(item.id);
    } catch (err) {
      setActionError(err.response?.data?.message || err.message || "Failed to mark notification as read.");
    } finally {
      setBusyId("");
    }
  };

  const handleMarkAll = async () => {
    if (unreadCount === 0) return;
    setActionError("");
    setBusyAll(true);
    try {
      await markAllAsRead();
    } catch (err) {
      setActionError(err.response?.data?.message || err.message || "Failed to mark all notifications as read.");
    } finally {
      setBusyAll(false);
    }
  };

  const handleDelete = async (id) => {
    setActionError("");
    setBusyId(id);
    try {
      await deleteNotification(id);
    } catch (err) {
      setActionError(err.response?.data?.message || err.message || "Failed to delete notification.");
    } finally {
      setBusyId("");
    }
  };

  const isBusyLoading = loading || refreshing;
  const visibleError = actionError || error;

  return (
    <div className="nf">
      <div className="nf-head">
        <div>
          <div className="nf-title-row">
            <h1>Notifications & Activity History</h1>
            <span className={`nf-live-pill${streamConnected ? " on" : ""}`}>
              <Radio size={13} />
              {streamConnected ? "Real-time Connected" : "Reconnecting..."}
            </span>
          </div>
          <p className="nf-sub">
            Live PostgreSQL audit alerts for user registrations, logins, institution requests, and instructor requests.
          </p>
        </div>

        <div className="nf-actions">
          <button
            type="button"
            className="nf-btn-ghost"
            onClick={handleRefresh}
            disabled={isBusyLoading}
            aria-busy={isBusyLoading}
          >
            <RefreshCw size={15} className={isBusyLoading ? "nf-spin" : ""} />
            {isBusyLoading ? "Refreshing..." : "Refresh"}
          </button>
          <button
            type="button"
            className="nf-btn-primary"
            onClick={handleMarkAll}
            disabled={unreadCount === 0 || busyAll || isBusyLoading}
          >
            <CheckCheck size={15} />
            {busyAll ? "Updating..." : `Mark All Read (${unreadCount})`}
          </button>
        </div>
      </div>

      <div className="nf-stats">
        <div className="nf-kpi">
          <span>Total Stored</span>
          <b>{total}</b>
        </div>
        <div className="nf-kpi accent">
          <span>Unread Alerts</span>
          <b>{unreadCount}</b>
        </div>
        <div className="nf-kpi">
          <span>Onboarding Requests</span>
          <b>{counts.requests}</b>
        </div>
        <div className="nf-kpi">
          <span>Logins & Signups</span>
          <b>{counts.loginsAndSignups}</b>
        </div>
      </div>

      {visibleError && (
        <div className="nf-error" role="alert">
          <span>{visibleError}</span>
          <button
            type="button"
            className="nf-error-retry"
            onClick={handleRefresh}
            disabled={isBusyLoading}
          >
            Retry
          </button>
        </div>
      )}

      {isBusyLoading && (
        <div className="nf-loading-bar" role="status" aria-live="polite">
          <RefreshCw size={14} className="nf-spin" />
          <span>Fetching latest notifications and counts...</span>
        </div>
      )}

      <div className="nf-panel">
        <div className="nf-toolbar">
          <div className="nf-tabs" role="tablist" aria-label="Notification status filter">
            {[
              ["all", "All"],
              ["unread", `Unread (${unreadCount})`],
              ["read", "Read"],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                role="tab"
                aria-selected={readFilter === val}
                className={readFilter === val ? "active" : ""}
                onClick={() => setReadFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="nf-filters">
            <select
              aria-label="Filter by notification event"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
            >
              <option value="">All Event Types</option>
              <option value="USER_REGISTERED">New Registrations</option>
              <option value="USER_LOGIN">User Logins</option>
              <option value="INSTITUTION_REQUEST">Institution Requests</option>
              <option value="INSTRUCTOR_REQUEST">Instructor Requests</option>
            </select>

            <div className="nf-search">
              <Search size={15} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name, email, status..."
                aria-label="Search notifications"
              />
            </div>
          </div>
        </div>

        {loading && !filtered.length ? (
          <div className="nf-empty">
            <Bell size={28} />
            <p>Loading notification history from PostgreSQL...</p>
          </div>
        ) : !filtered.length ? (
          <div className="nf-empty">
            <Bell size={28} />
            <b>No notifications found</b>
            <p>New registrations, logins, and onboarding requests will appear here in real time.</p>
          </div>
        ) : (
          <div className="nf-list">
            {filtered.map((n) => {
              const statusText = n.requestStatus || (n.isRead ? "READ" : "NEW");
              return (
                <article
                  key={n.id}
                  className={`nf-item${n.isRead ? "" : " unread"}`}
                >
                  <div className="nf-item-main">
                    <div className="nf-item-top">
                      <span className={`nf-dot${n.isRead ? " read" : ""}`} title={n.isRead ? "Read" : "Unread"} />
                      <h3>{n.title}</h3>
                      {n.eventKey && (
                        <span className="nf-event-chip">
                          {EVENT_LABELS[n.eventKey] || n.eventKey}
                        </span>
                      )}
                      <span className={`nf-status-pill s-${String(statusText).toLowerCase()}`}>
                        {statusText}
                      </span>
                    </div>

                    <p className="nf-item-msg">{n.message}</p>

                    <div className="nf-meta-row">
                      {n.actorName && (
                        <span>
                          <UserCheck size={13} />
                          {n.actorName}
                          {n.actorRole ? ` (${formatRole(n.actorRole)})` : ""}
                        </span>
                      )}
                      {n.actorEmail && (
                        <span>
                          <Mail size={13} />
                          {n.actorEmail}
                        </span>
                      )}
                      <span>
                        <Clock size={13} />
                        {formatTimestamp(n.createdAt)}
                      </span>
                      {n.isRead && n.readAt && (
                        <span className="nf-read-at">
                          Read {formatTimestamp(n.readAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="nf-item-actions">
                    {!n.isRead && (
                      <button
                        type="button"
                        className="nf-act-read"
                        disabled={busyId === n.id}
                        onClick={() => handleMarkRead(n)}
                      >
                        Mark Read
                      </button>
                    )}
                    {n.actionUrl && (
                      <button
                        type="button"
                        className="nf-act-open"
                        disabled={busyId === n.id}
                        onClick={() => handleOpen(n)}
                      >
                        View
                        <ExternalLink size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="nf-act-del"
                      title="Delete notification"
                      aria-label="Delete notification"
                      disabled={busyId === n.id}
                      onClick={() => handleDelete(n.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
