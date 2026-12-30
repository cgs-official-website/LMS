import { prisma } from "../../config/database.js";

// Get all notifications for the logged-in user
export async function getNotifications(userId) {
  return prisma.notification.findMany({
    where: {
      recipientId: userId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

// Get unread notification count
export async function getUnreadCount(userId) {
  return prisma.notification.count({
    where: {
      recipientId: userId,
      isRead: false,
    },
  });
}

// Mark one notification as read
export async function markAsRead(userId, notificationId) {
  const notification = await prisma.notification.findFirst({
    where: {
      id: notificationId,
      recipientId: userId,
    },
  });

  if (!notification) {
    throw Object.assign(new Error("Notification not found."), {
      status: 404,
    });
  }

  if (!notification.isRead) {
    await prisma.notification.update({
      where: {
        id: notificationId,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  return {
    message: "Notification marked as read.",
  };
}

// Mark all notifications as read
export async function markAllAsRead(userId) {
  await prisma.notification.updateMany({
    where: {
      recipientId: userId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  return {
    message: "All notifications marked as read.",
  };
}

// Create a notification for one user
export async function createNotification({
  recipientId,
  title,
  message,
  type = "GENERAL",
  actionUrl = null,
}) {
  if (!recipientId || !title?.trim() || !message?.trim()) {
    throw Object.assign(
      new Error("Recipient, title and message are required."),
      { status: 400 }
    );
  }

  return prisma.notification.create({
    data: {
      recipientId,
      title: title.trim(),
      message: message.trim(),
      type,
      actionUrl,
    },
  });
}

// Create notifications for multiple users
export async function createBulkNotifications({
  recipientIds,
  title,
  message,
  type = "GENERAL",
  actionUrl = null,
}) {
  if (
    !Array.isArray(recipientIds) ||
    recipientIds.length === 0 ||
    !title?.trim() ||
    !message?.trim()
  ) {
    throw Object.assign(
      new Error("Recipients, title and message are required."),
      { status: 400 }
    );
  }

  const uniqueRecipientIds = [...new Set(recipientIds)];

  return prisma.notification.createMany({
    data: uniqueRecipientIds.map((recipientId) => ({
      recipientId,
      title: title.trim(),
      message: message.trim(),
      type,
      actionUrl,
    })),
  });
}