import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import api, { API_BASE_URL } from "../services/api";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

const TOKEN_KEY = "unified_lms_token";

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const isSuperAdmin = isAuthenticated && user?.role === "SUPER_ADMIN";

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [summaryCounts, setSummaryCounts] = useState({
    totalStored: 0,
    unreadCount: 0,
    requests: 0,
    loginsAndSignups: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [streamConnected, setStreamConnected] = useState(false);
  const [latestAlert, setLatestAlert] = useState(null);
  const [liveTick, setLiveTick] = useState(0);

  const activeParamsRef = useRef({ filter: "all", eventKey: "", limit: 50, page: 1 });
  const alertTimerRef = useRef(null);

  const dismissLatestAlert = useCallback(() => {
    if (alertTimerRef.current) {
      clearTimeout(alertTimerRef.current);
      alertTimerRef.current = null;
    }
    setLatestAlert(null);
  }, []);

  const showLiveToast = useCallback(
    (item) => {
      if (!item) return;
      dismissLatestAlert();
      setLatestAlert(item);
      alertTimerRef.current = setTimeout(() => {
        setLatestAlert(null);
      }, 6500);
    },
    [dismissLatestAlert]
  );

  const fetchNotifications = useCallback(
    async (params = {}, { silent = false } = {}) => {
      if (!isSuperAdmin) return null;
      const merged = { ...activeParamsRef.current, ...params };
      activeParamsRef.current = merged;

      if (!silent) setLoading(true);
      setError("");
      try {
        const res = await api.get("/superadmin/notifications", {
          params: {
            filter: merged.filter || "all",
            eventKey: merged.eventKey || undefined,
            limit: merged.limit || 50,
            page: merged.page || 1,
            _t: Date.now(),
          },
        });
        const items = Array.isArray(res.data?.data) ? res.data.data : [];
        const nextUnread = Number(res.data?.unreadCount ?? 0);
        const nextSummary = res.data?.summaryCounts;

        setNotifications(items);
        setUnreadCount(nextUnread);
        setTotal(Number(nextSummary?.totalStored ?? res.data?.total ?? items.length));
        if (nextSummary) {
          setSummaryCounts({
            totalStored: Number(nextSummary.totalStored ?? 0),
            unreadCount: Number(nextSummary.unreadCount ?? nextUnread),
            requests: Number(nextSummary.requests ?? 0),
            loginsAndSignups: Number(nextSummary.loginsAndSignups ?? 0),
          });
        } else {
          setSummaryCounts({
            totalStored: Number(res.data?.total ?? items.length),
            unreadCount: nextUnread,
            requests: items.filter(
              (n) => n.eventKey === "INSTITUTION_REQUEST" || n.eventKey === "INSTRUCTOR_REQUEST"
            ).length,
            loginsAndSignups: items.filter(
              (n) => n.eventKey === "USER_REGISTERED" || n.eventKey === "USER_LOGIN"
            ).length,
          });
        }
        return { ok: true, data: res.data };
      } catch (err) {
        const msg = err.response?.data?.message || err.message || "Failed to load notifications.";
        setError(msg);
        return { ok: false, error: msg };
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [isSuperAdmin]
  );

  const markAsRead = useCallback(
    async (id) => {
      if (!isSuperAdmin || !id) return;
      const target = notifications.find((n) => n.id === id);
      const wasUnread = target && !target.isRead;

      setNotifications((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, isRead: true, readAt: item.readAt || new Date().toISOString() }
            : item
        )
      );
      if (wasUnread) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }

      try {
        const res = await api.patch(`/superadmin/notifications/${id}/read`);
        const updated = res.data?.data;
        if (updated) {
          setNotifications((prev) => prev.map((item) => (item.id === id ? updated : item)));
        }
      } catch (err) {
        await fetchNotifications({}, { silent: true });
        throw err;
      }
    },
    [isSuperAdmin, notifications, fetchNotifications]
  );

  const markAllAsRead = useCallback(async () => {
    if (!isSuperAdmin) return;
    const nowIso = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((item) => (item.isRead ? item : { ...item, isRead: true, readAt: nowIso }))
    );
    setUnreadCount(0);

    try {
      await api.patch("/superadmin/notifications/read-all");
      await fetchNotifications({}, { silent: true });
    } catch (err) {
      await fetchNotifications({}, { silent: true });
      throw err;
    }
  }, [isSuperAdmin, fetchNotifications]);

  const deleteNotification = useCallback(
    async (id) => {
      if (!isSuperAdmin || !id) return;
      const target = notifications.find((n) => n.id === id);
      setNotifications((prev) => prev.filter((item) => item.id !== id));
      setTotal((t) => Math.max(0, t - 1));
      if (target && !target.isRead) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }

      try {
        await api.delete(`/superadmin/notifications/${id}`);
      } catch (err) {
        await fetchNotifications({}, { silent: true });
        throw err;
      }
    },
    [isSuperAdmin, notifications, fetchNotifications]
  );

  useEffect(() => {
    if (!isSuperAdmin) {
      setNotifications([]);
      setUnreadCount(0);
      setTotal(0);
      setStreamConnected(false);
      dismissLatestAlert();
      return;
    }

    fetchNotifications({ filter: "all", eventKey: "", limit: 50, page: 1 });

    let cancelled = false;
    let reconnectTimer = null;
    let controller = null;
    let attempt = 0;

    const handleSseBlock = (block) => {
      if (!block || !block.trim()) return;
      let eventName = "message";
      const dataLines = [];

      for (const rawLine of block.split(/\r?\n/)) {
        if (!rawLine || rawLine.startsWith(":")) continue;
        if (rawLine.startsWith("event:")) {
          eventName = rawLine.slice(6).trim();
        } else if (rawLine.startsWith("data:")) {
          dataLines.push(rawLine.slice(5).trimStart());
        }
      }

      if (!dataLines.length) return;
      let payload;
      try {
        payload = JSON.parse(dataLines.join("\n"));
      } catch {
        return;
      }

      if (eventName === "init") {
        setUnreadCount(Number(payload?.unreadCount ?? 0));
        if (
          Array.isArray(payload?.items) &&
          activeParamsRef.current.filter === "all" &&
          !activeParamsRef.current.eventKey &&
          activeParamsRef.current.page === 1
        ) {
          setNotifications((prev) => {
            if (prev.length > payload.items.length) return prev;
            return payload.items;
          });
        }
      } else if (eventName === "notification") {
        setLiveTick((t) => t + 1);
        showLiveToast(payload);
        if (!payload?.isRead) {
          setUnreadCount((c) => c + 1);
        }
        setTotal((t) => t + 1);
        setSummaryCounts((prev) => ({
          totalStored: prev.totalStored + 1,
          unreadCount: prev.unreadCount + (payload?.isRead ? 0 : 1),
          requests:
            prev.requests +
            (payload?.eventKey === "INSTITUTION_REQUEST" || payload?.eventKey === "INSTRUCTOR_REQUEST" ? 1 : 0),
          loginsAndSignups:
            prev.loginsAndSignups +
            (payload?.eventKey === "USER_REGISTERED" || payload?.eventKey === "USER_LOGIN" ? 1 : 0),
        }));

        const { filter, eventKey, page } = activeParamsRef.current;
        const matchesFilter = filter !== "read";
        const matchesEvent = !eventKey || payload?.eventKey === eventKey;
        if (matchesFilter && matchesEvent && page === 1) {
          setNotifications((prev) => {
            if (prev.some((n) => n.id === payload.id)) return prev;
            return [payload, ...prev];
          });
        } else {
          fetchNotifications({}, { silent: true });
        }
      } else if (eventName === "refresh") {
        setLiveTick((t) => t + 1);
        fetchNotifications({}, { silent: true });
      }
    };

    const connectStream = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || cancelled) return;

      controller = new AbortController();
      try {
        const res = await fetch(`${API_BASE_URL}/superadmin/notifications/stream`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "text/event-stream",
          },
          signal: controller.signal,
        });

        if (res.status === 401 || res.status === 403) {
          cancelled = true;
          if (res.status === 401 && typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("auth:unauthorized"));
          }
          return;
        }

        if (!res.ok || !res.body) {
          throw new Error(`Stream connection failed (${res.status})`);
        }

        attempt = 0;
        setStreamConnected(true);

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const chunks = buffer.split(/\r?\n\r?\n/);
          buffer = chunks.pop() || "";
          for (const chunk of chunks) {
            handleSseBlock(chunk);
          }
        }
      } catch (err) {
        if (err?.name === "AbortError" || cancelled) return;
      } finally {
        setStreamConnected(false);
      }

      if (!cancelled) {
        const delayMs = Math.min(15000, 1500 * Math.pow(2, attempt));
        attempt += 1;
        reconnectTimer = setTimeout(connectStream, delayMs);
      }
    };

    connectStream();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (controller) controller.abort();
      dismissLatestAlert();
    };
  }, [isSuperAdmin, fetchNotifications, showLiveToast, dismissLatestAlert]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        total,
        summaryCounts,
        loading,
        error,
        clearError: () => setError(""),
        streamConnected,
        liveTick,
        latestAlert,
        dismissLatestAlert,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used inside NotificationProvider");
  }
  return ctx;
}
