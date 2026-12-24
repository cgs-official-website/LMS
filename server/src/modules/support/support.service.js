import { prisma } from "../../config/database.js";

const SUPPORT_ROLES = ["SUPPORT_ADMIN", "SUPER_ADMIN"];

const httpError = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const isSupportAdmin = (role) => SUPPORT_ROLES.includes(role);

const ticketInclude = {
  requester: {
    select: {
      id: true,
      name: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    },
  },
  replies: {
    orderBy: {
      createdAt: "asc",
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          firstName: true,
          lastName: true,
          role: true,
        },
      },
    },
  },
};

async function notifyUser(recipientId, title, message, actionUrl) {
  try {
    await prisma.notification.create({
      data: {
        recipientId,
        title,
        message,
        type: "SYSTEM",
        actionUrl,
      },
    });
  } catch (error) {
    console.error("Support notification error:", error.message);
  }
}

async function notifySupportAdmins(title, message, actionUrl) {
  const admins = await prisma.user.findMany({
    where: {
      role: {
        in: SUPPORT_ROLES,
      },
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  await Promise.all(
    admins.map((admin) =>
      notifyUser(admin.id, title, message, actionUrl)
    )
  );
}

function generateTicketNumber() {
  const date = new Date();
  const datePart = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("");

  const randomPart = Math.floor(100000 + Math.random() * 900000);

  return `SUP-${datePart}-${randomPart}`;
}

// Create a new ticket.
export async function createTicket(userId, payload) {
  const { subject, description, category, priority, attachments } = payload;

  if (!subject?.trim() || !description?.trim() || !category?.trim()) {
    throw httpError("Subject, description and category are required.");
  }

  if (subject.trim().length > 200) {
    throw httpError("Subject cannot exceed 200 characters.");
  }

  if (description.trim().length > 10000) {
    throw httpError("Description cannot exceed 10,000 characters.");
  }

  const allowedPriorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];

  if (priority && !allowedPriorities.includes(priority)) {
    throw httpError("Invalid ticket priority.");
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      ticketNumber: generateTicketNumber(),
      subject: subject.trim(),
      description: description.trim(),
      category: category.trim(),
      priority: priority || "MEDIUM",
      requesterId: userId,
      attachments: Array.isArray(attachments) ? attachments : [],
    },
    include: ticketInclude,
  });

  await notifySupportAdmins(
    "New support ticket",
    `${ticket.requester.name || "A user"} created ticket ${ticket.ticketNumber}.`,
    "/support"
  );

  return ticket;
}

// Get tickets based on the user's role.
export async function getTickets(user, filters = {}) {
  const where = {};

  if (!isSupportAdmin(user.role)) {
    where.requesterId = user.id;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.priority) {
    where.priority = filters.priority;
  }

  if (filters.search?.trim()) {
    where.OR = [
      {
        ticketNumber: {
          contains: filters.search.trim(),
          mode: "insensitive",
        },
      },
      {
        subject: {
          contains: filters.search.trim(),
          mode: "insensitive",
        },
      },
    ];
  }

  return prisma.supportTicket.findMany({
    where,
    include: ticketInclude,
    orderBy: {
      createdAt: "desc",
    },
  });
}

// Get one ticket.
export async function getTicketById(user, ticketId) {
  const ticket = await prisma.supportTicket.findUnique({
    where: {
      id: ticketId,
    },
    include: ticketInclude,
  });

  if (!ticket) {
    throw httpError("Support ticket not found.", 404);
  }

  if (!isSupportAdmin(user.role) && ticket.requesterId !== user.id) {
    throw httpError("You are not allowed to access this ticket.", 403);
  }

  return ticket;
}

// Add a reply to a ticket.
export async function addTicketReply(user, ticketId, message) {
  if (!message?.trim()) {
    throw httpError("Reply message cannot be empty.");
  }

  if (message.trim().length > 10000) {
    throw httpError("Reply cannot exceed 10,000 characters.");
  }

  const ticket = await getTicketById(user, ticketId);

  if (ticket.status === "CLOSED") {
    throw httpError("This ticket is closed and cannot receive new replies.");
  }

  const reply = await prisma.supportTicketReply.create({
    data: {
      ticketId,
      authorId: user.id,
      message: message.trim(),
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          firstName: true,
          lastName: true,
          role: true,
        },
      },
    },
  });

  if (isSupportAdmin(user.role)) {
    await notifyUser(
      ticket.requesterId,
      "Support team replied",
      `A support team member replied to ticket ${ticket.ticketNumber}.`,
      `/support/tickets/${ticket.id}`
    );
  } else {
    await notifySupportAdmins(
      "New ticket reply",
      `A teacher replied to ticket ${ticket.ticketNumber}.`,
      `/support/tickets/${ticket.id}`
    );
  }

  return reply;
}

// Update ticket status.
export async function updateTicketStatus(user, ticketId, status) {
  if (!isSupportAdmin(user.role)) {
    throw httpError("Only Support Admins and Super Admins can update ticket status.", 403);
  }

  const allowedStatuses = [
    "OPEN",
    "IN_PROGRESS",
    "RESOLVED",
    "CLOSED",
  ];

  if (!allowedStatuses.includes(status)) {
    throw httpError("Invalid ticket status.");
  }

  const ticket = await prisma.supportTicket.findUnique({
    where: {
      id: ticketId,
    },
  });

  if (!ticket) {
    throw httpError("Support ticket not found.", 404);
  }

  const updatedTicket = await prisma.supportTicket.update({
    where: {
      id: ticketId,
    },
    data: {
      status,
      resolvedAt:
        status === "RESOLVED" || status === "CLOSED"
          ? new Date()
          : null,
    },
    include: ticketInclude,
  });

  await notifyUser(
    ticket.requesterId,
    "Support ticket updated",
    `Your ticket ${ticket.ticketNumber} is now ${status.replace("_", " ")}.`,
    `/support/tickets/${ticket.id}`
  );

  return updatedTicket;
}

// Update ticket priority.
export async function updateTicketPriority(user, ticketId, priority) {
  if (!isSupportAdmin(user.role)) {
    throw httpError("Only Support Admins and Super Admins can update priority.", 403);
  }

  const allowedPriorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];

  if (!allowedPriorities.includes(priority)) {
    throw httpError("Invalid ticket priority.");
  }

  const ticket = await prisma.supportTicket.findUnique({
    where: {
      id: ticketId,
    },
  });

  if (!ticket) {
    throw httpError("Support ticket not found.", 404);
  }

  return prisma.supportTicket.update({
    where: {
      id: ticketId,
    },
    data: {
      priority,
    },
    include: ticketInclude,
  });
}