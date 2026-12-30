import { EventEmitter } from "node:events";
import { prisma } from "../../../config/database.js";
import { httpError, parsePagination } from "../superadmin.utils.js";

const notificationHub = new EventEmitter();
notificationHub.setMaxListeners(200);

export function subscribeRecipientNotifications(recipientId, listener) {
  const channel = `recipient:${recipientId}`;
  notificationHub.on(channel, listener);
  return () => notificationHub.off(channel, listener);
}

export function emitToRecipient(recipientId, payload) {
  if (!recipientId) return;
  notificationHub.emit(`recipient:${recipientId}`, payload);
}

/**
 * Create a persisted PostgreSQL Notification for a single user
 * and broadcast it immediately over SSE to connected sessions.
 */
export async function notifyUser({
  recipientId,
  title,
  message,
  type = "GENERAL",
  eventKey = null,
  actorName = null,
  actorEmail = null,
  actorRole = null,
  requestStatus = null,
  metadata = null,
  actionUrl = null,
}) {
  if (!recipientId) return null;

  const row = await prisma.notification.create({
    data: {
      recipientId,
      title: String(title || "Notification").trim(),
      message: String(message || "").trim(),
      type,
      eventKey,
      actorName,
      actorEmail,
      actorRole,
      requestStatus,
      metadata: metadata ?? undefined,
      actionUrl,
    },
  });

  emitToRecipient(recipientId, {
    event: "notification",
    data: row,
  });

  return row;
}

/**
 * Create a persisted PostgreSQL Notification for every active Super Admin
 * and broadcast it immediately over SSE to connected Super Admin sessions.
 */
export async function notifySuperAdmins({
  title,
  message,
  type = "GENERAL",
  eventKey = null,
  actorName = null,
  actorEmail = null,
  actorRole = null,
  requestStatus = null,
  metadata = null,
  actionUrl = null,
}) {
  const admins = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN", isActive: true },
    select: { id: true },
  });
  if (!admins.length) return [];

  const created = await prisma.$transaction(
    admins.map((admin) =>
      prisma.notification.create({
        data: {
          recipientId: admin.id,
          title: String(title || "Notification").trim(),
          message: String(message || "").trim(),
          type,
          eventKey,
          actorName,
          actorEmail,
          actorRole,
          requestStatus,
          metadata: metadata ?? undefined,
          actionUrl,
        },
      })
    )
  );

  for (const row of created) {
    emitToRecipient(row.recipientId, {
      event: "notification",
      data: row,
    });
  }

  return created;
}

/**
 * Update requestStatus on prior pending notifications (e.g. when an institution or instructor
 * request is approved/rejected) and trigger an SSE refresh for connected Super Admins.
 */
export async function syncSuperAdminNotificationStatus({ eventKey, actorEmail, nextStatus }) {
  if (!eventKey || !actorEmail || !nextStatus) return;

  const matching = await prisma.notification.findMany({
    where: {
      eventKey,
      actorEmail: { equals: actorEmail.trim().toLowerCase(), mode: "insensitive" },
      requestStatus: "PENDING",
    },
    select: { id: true, recipientId: true },
  });
  if (!matching.length) return;

  await prisma.notification.updateMany({
    where: { id: { in: matching.map((m) => m.id) } },
    data: { requestStatus: nextStatus },
  });

  const recipients = [...new Set(matching.map((m) => m.recipientId))];
  for (const recipientId of recipients) {
    emitToRecipient(recipientId, { event: "refresh" });
  }
}

/**
 * Update requestStatus on prior pending COURSE_SUBMITTED notifications for a given courseId
 * and notify connected Super Admins to refresh.
 */
export async function syncSuperAdminCourseNotification({ courseId, nextStatus }) {
  if (!courseId || !nextStatus) return;

  const pending = await prisma.notification.findMany({
    where: {
      eventKey: "COURSE_SUBMITTED",
      requestStatus: "PENDING",
    },
    select: { id: true, recipientId: true, metadata: true },
  });

  const matching = pending.filter(
    (item) => item.metadata && typeof item.metadata === "object" && item.metadata.courseId === courseId
  );
  if (!matching.length) return;

  await prisma.notification.updateMany({
    where: { id: { in: matching.map((m) => m.id) } },
    data: { requestStatus: nextStatus },
  });

  const recipients = [...new Set(matching.map((m) => m.recipientId))];
  for (const recipientId of recipients) {
    emitToRecipient(recipientId, { event: "refresh", data: { courseId, status: nextStatus } });
  }
}

export async function listNotifications(recipientId, query = {}) {
  const { page, limit, skip } = parsePagination({ ...query, limit: query.limit || 50 });

  const where = { recipientId };
  const filter = String(query.filter || "all").trim().toLowerCase();
  if (filter === "unread") where.isRead = false;
  else if (filter === "read") where.isRead = true;

  if (query.eventKey?.trim()) {
    where.eventKey = String(query.eventKey).trim();
  }

  const [data, total, totalStored, unreadCount, requestCount, authActivityCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { recipientId } }),
    prisma.notification.count({ where: { recipientId, isRead: false } }),
    prisma.notification.count({
      where: {
        recipientId,
        eventKey: { in: ["INSTITUTION_REQUEST", "INSTRUCTOR_REQUEST"] },
      },
    }),
    prisma.notification.count({
      where: {
        recipientId,
        eventKey: { in: ["USER_REGISTERED", "USER_LOGIN"] },
      },
    }),
  ]);

  return {
    data,
    unreadCount,
    total,
    summaryCounts: {
      totalStored,
      unreadCount,
      requests: requestCount,
      loginsAndSignups: authActivityCount,
    },
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function markNotificationRead(id, recipientId) {
  const existing = await prisma.notification.findFirst({
    where: { id, recipientId },
  });
  if (!existing) throw httpError(404, "Notification not found.");

  const updated = await prisma.notification.update({
    where: { id },
    data: {
      isRead: true,
      readAt: existing.readAt || new Date(),
    },
  });

  emitToRecipient(recipientId, { event: "refresh" });
  return updated;
}

export async function markAllNotificationsRead(recipientId) {
  const res = await prisma.notification.updateMany({
    where: { recipientId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });

  emitToRecipient(recipientId, { event: "refresh" });
  return { updatedCount: res.count };
}

export async function deleteNotification(id, recipientId) {
  const existing = await prisma.notification.findFirst({
    where: { id, recipientId },
  });
  if (!existing) throw httpError(404, "Notification not found.");

  await prisma.notification.delete({ where: { id } });
  emitToRecipient(recipientId, { event: "refresh" });
  return { id, deleted: true };
}
