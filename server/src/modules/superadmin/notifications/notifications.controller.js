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
  try {
    const recipientId = req.user.id;
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const writeEvent = (eventName, payload) => {
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const initial = await notificationsService.listNotifications(recipientId, { limit: 25 });
    writeEvent("init", { unreadCount: initial.unreadCount, items: initial.data });

    const unsubscribe = notificationsService.subscribeRecipientNotifications(recipientId, (msg) => {
      writeEvent(msg.event || "notification", msg.data || {});
    });

    const heartbeat = setInterval(() => {
      res.write(": keep-alive\n\n");
    }, 25000);

    req.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
      res.end();
    });
  } catch (error) {
    return next(error);
  }
}
