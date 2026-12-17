import * as notificationService from "./notifications.service.js";

export async function getNotificationsController(req, res, next) {
  try {
    res.json(await notificationService.getNotifications(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function getUnreadCountController(req, res, next) {
  try {
    res.json({
      count: await notificationService.getUnreadCount(req.user.id),
    });
  } catch (err) {
    next(err);
  }
}

export async function markAsReadController(req, res, next) {
  try {
    res.json(
      await notificationService.markAsRead(req.user.id, req.params.id)
    );
  } catch (err) {
    next(err);
  }
}

export async function markAllAsReadController(req, res, next) {
  try {
    res.json(
      await notificationService.markAllAsRead(req.user.id)
    );
  } catch (err) {
    next(err);
  }
}
