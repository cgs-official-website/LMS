import * as notificationService from "./notifications.service.js";

export async function getNotificationsController(req, res, next) {
  try {
    const notifications = await notificationService.getNotifications(
      req.user.id
    );

    res.status(200).json(notifications);
  } catch (error) {
    next(error);
  }
}

export async function getUnreadCountController(req, res, next) {
  try {
    const count = await notificationService.getUnreadCount(req.user.id);

    res.status(200).json({ count });
  } catch (error) {
    next(error);
  }
}

export async function markAsReadController(req, res, next) {
  try {
    const result = await notificationService.markAsRead(
      req.user.id,
      req.params.id
    );

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function markAllAsReadController(req, res, next) {
  try {
    const result = await notificationService.markAllAsRead(req.user.id);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}