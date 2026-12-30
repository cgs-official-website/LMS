import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bell,
  BookOpen,
  Check,
  RefreshCw,
  Star,
  X,
} from "lucide-react";

const COVER_GRADIENTS = [
  "linear-gradient(135deg, var(--dash-navy, #2E1065) 0%, #4C1D95 55%, #C23E73 100%)",
  "linear-gradient(135deg, var(--dash-navy-dark, #2E1065) 0%, var(--dash-blue-mid, #4C1D95) 55%, #269B72 100%)",
  "linear-gradient(135deg, #2E1065 0%, #9D2F62 60%, #C23E73 100%)",
  "linear-gradient(135deg, var(--dash-navy, #2E1065) 0%, var(--dash-blue-soft, #5B21B6) 55%, #4C1D95 100%)",
  "linear-gradient(135deg, var(--dash-navy-mid, #2E1065) 0%, #1F7A6E 100%)",
  "linear-gradient(135deg, #4C1D95 0%, #9D2F62 65%, #E07A5F 100%)",
];

function hashString(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return "Free";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatMoney(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatLevel(level) {
  if (!level) return "All Levels";
  return level
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function getInitials(name = "U") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AvatarInitials({ name, size = 38, accent = false }) {
  return (
    <div
      className={`dash-avatar ${accent ? "dash-avatar-accent" : ""}`}
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, subtext, tone = "navy", trend }) {
  return (
    <div className={`dash-stat-card dash-tone-${tone}`}>
      <div className="dash-stat-top">
        <div className="dash-stat-icon">
          <Icon size={20} />
        </div>
        {trend && <span className="dash-stat-trend">{trend}</span>}
      </div>
      <div className="dash-stat-value">{value}</div>
      <div className="dash-stat-label">{label}</div>
      {subtext && <div className="dash-stat-subtext">{subtext}</div>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const normalized = (status || "").toUpperCase();
  const map = {
    PUBLISHED: { label: "Published", cls: "badge-success" },
    APPROVED: { label: "Approved", cls: "badge-success" },
    COMPLETED: { label: "Completed", cls: "badge-success" },
    ACTIVE: { label: "In Progress", cls: "badge-info" },
    PENDING: { label: "Pending Approval", cls: "badge-warning" },
    PENDING_REVIEW: { label: "Pending Approval", cls: "badge-warning" },
    CHANGES_REQUESTED: { label: "Changes Requested", cls: "badge-warning" },
    REJECTED: { label: "Rejected", cls: "badge-danger" },
    DRAFT: { label: "Draft", cls: "badge-warning" },
    ARCHIVED: { label: "Archived", cls: "badge-neutral" },
    DROPPED: { label: "Dropped", cls: "badge-danger" },
  };
  const info = map[normalized] || { label: status || "Unknown", cls: "badge-neutral" };
  return <span className={`dash-badge ${info.cls}`}>{info.label}</span>;
}

export function StarRating({ value = 0, size = 14, interactive = false, onChange }) {
  const [hoverValue, setHoverValue] = useState(0);
  const displayValue = interactive && hoverValue ? hoverValue : value;

  return (
    <div className="dash-stars" aria-label={`Rating ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(displayValue);
        if (!interactive) {
          return (
            <Star
              key={star}
              size={size}
              fill={filled ? "#E5A53B" : "transparent"}
              color={filled ? "#E5A53B" : "#C4B5FD"}
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            className="dash-star-btn"
            onMouseEnter={() => setHoverValue(star)}
            onMouseLeave={() => setHoverValue(0)}
            onClick={() => onChange?.(star)}
            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
          >
            <Star
              size={size}
              fill={filled ? "#E5A53B" : "transparent"}
              color={filled ? "#E5A53B" : "#C4B5FD"}
            />
          </button>
        );
      })}
    </div>
  );
}

export function CourseThumbnail({ title = "Course", category = "Learning", thumbnailUrl, height = 160, badge }) {
  const [imgFailed, setImgFailed] = useState(false);
  const gradient = COVER_GRADIENTS[hashString(title + category) % COVER_GRADIENTS.length];

  return (
    <div className="dash-course-cover" style={{ height, background: gradient }}>
      {thumbnailUrl && !imgFailed ? (
        <img
          src={thumbnailUrl}
          alt={title}
          onError={() => setImgFailed(true)}
          className="dash-course-cover-img"
        />
      ) : (
        <div className="dash-course-cover-art">
          <div className="dash-cover-orb dash-cover-orb-1" />
          <div className="dash-cover-orb dash-cover-orb-2" />
          <div className="dash-cover-icon">
            <BookOpen size={24} />
          </div>
          <span className="dash-cover-cat">{category}</span>
        </div>
      )}
      {badge && <div className="dash-course-cover-badge">{badge}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading workspace..." }) {
  return (
    <div className="dash-state-box">
      <div className="dash-spinner" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({ message = "Unable to load data right now.", onRetry }) {
  return (
    <div className="dash-state-box dash-error-box">
      <div className="dash-state-icon error">
        <AlertCircle size={26} />
      </div>
      <h3>Something went wrong</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="dash-btn dash-btn-primary" onClick={onRetry}>
          <RefreshCw size={15} /> Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = BookOpen, title, description, action }) {
  return (
    <div className="dash-state-box dash-empty-box">
      <div className="dash-state-icon">
        <Icon size={26} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="dash-empty-action">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, width = 560, children }) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="dash-modal-backdrop" onClick={onClose}>
      <div
        className="dash-modal"
        style={{ maxWidth: width }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="dash-modal-header">
          <div>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="dash-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="dash-modal-body">{children}</div>
      </div>
    </div>
  );
}

export function NotificationBell({ notifications = [], unreadCount = 0, onMarkRead, onViewAll }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="dash-notif-wrapper" ref={ref}>
      <button
        type="button"
        className="dash-topbar-icon-btn"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="dash-notif-count">{unreadCount > 9 ? "9+" : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="dash-notif-dropdown">
          <div className="dash-notif-head">
            <strong>Notifications</strong>
            <span>{unreadCount} unread</span>
          </div>
          <div className="dash-notif-list">
            {notifications.length === 0 ? (
              <div className="dash-notif-empty">No notifications yet.</div>
            ) : (
              notifications.slice(0, 6).map((n) => (
                <div key={n.id} className={`dash-notif-item ${n.isRead ? "" : "unread"}`}>
                  <div className="dash-notif-content">
                    <strong>{n.title}</strong>
                    <p>{n.message}</p>
                    <small>{formatDate(n.createdAt)}</small>
                  </div>
                  {!n.isRead && onMarkRead && (
                    <button
                      type="button"
                      className="dash-notif-read-btn"
                      onClick={() => onMarkRead(n.id)}
                      title="Mark as read"
                    >
                      <Check size={14} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
          {onViewAll && (
            <button
              type="button"
              className="dash-notif-footer"
              onClick={() => {
                setOpen(false);
                onViewAll();
              }}
            >
              View all updates
            </button>
          )}
        </div>
      )}
    </div>
  );
}
