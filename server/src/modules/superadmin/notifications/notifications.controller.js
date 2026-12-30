import * as notificationsService from "./notifications.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function listNotificationsController(req, res, next) {
  try {
    const result = await notificationsService.listNotifications(req.user.id, req.query);
    res.setHeader("Cache-Control", "no-store");
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function markReadController(req, res, next) {
  try {
    const data = await notificationsService.markNotificationRead(req.params.id, req.user.id);
    return sendSuccess(res, { success: true, message: "Notification marked as read.", data });
  } catch (error) {
    return next(error);
  }
}

export async function markAllReadController(req, res, next) {
  try {
    const data = await notificationsService.markAllNotificationsRead(req.user.id);
    return sendSuccess(res, { success: true, message: "All notifications marked as read.", data });
  } catch (error) {
    return next(error);
  }
}

export async function deleteNotificationController(req, res, next) {
  try {
    const data = await notificationsService.deleteNotification(req.params.id, req.user.id);
    return sendSuccess(res, { success: true, message: "Notification deleted.", data });
  } catch (error) {
    return next(error);
  }
}

export async function streamNotificationsController(req, res, next) {
  let closed = false;
  let heartbeat = null;
  let unsubscribe = null;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }
    if (unsubscribe) {
      try {
        unsubscribe();
      } catch {
        // ignore unsubscribe errors
      }
      unsubscribe = null;
    }
  };

  req.on("close", cleanup);
  req.on("aborted", cleanup);
  res.on("close", cleanup);
  res.on("error", cleanup);

  try {
    const recipientId = req.user.id;
    req.setTimeout?.(0);
    res.setTimeout?.(0);
    req.socket?.setTimeout?.(0);
    req.socket?.setNoDelay?.(true);
    req.socket?.setKeepAlive?.(true, 15000);

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const safeWrite = (chunk) => {
      if (closed || res.destroyed || res.writableEnded) return false;
      try {
        res.write(chunk);
        return true;
      } catch {
        cleanup();
        return false;
      }
    };

    const writeEvent = (eventName, payload) => {
      safeWrite(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    safeWrite("retry: 3000\n\n: connected\n\n");

    const initial = await notificationsService.listNotifications(recipientId, { limit: 25 });
    if (closed) return;

    writeEvent("init", { unreadCount: initial.unreadCount, items: initial.data });

    unsubscribe = notificationsService.subscribeRecipientNotifications(recipientId, (msg) => {
      writeEvent(msg.event || "notification", msg.data || {});
    });

    heartbeat = setInterval(() => {
      safeWrite(": keep-alive\n\n");
    }, 15000);
    heartbeat.unref?.();
  } catch (error) {
    cleanup();
    if (res.headersSent || res.destroyed || res.writableEnded) {
      try {
        res.end();
      } catch {
        // ignore
      }
      return;
    }
    return next(error);
  }
}
