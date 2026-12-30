
import { prisma } from "../../config/database.js";

const SUPPORT_ROLES = ["SUPPORT_ADMIN", "SUPER_ADMIN"];
const INSTITUTION_ADMIN = "INSTITUTION_ADMIN";
const INSTITUTION_USERS = ["STUDENT", "TEACHER"];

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
    orderBy: { createdAt: "asc" },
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

// Resolve the institution belonging to the logged-in user.
async function getUserInstitutionId(user) {
  if (user.role === "STUDENT") {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { institutionId: true },
    });

    return profile?.institutionId || null;
  }

  if (user.role === "TEACHER") {
    const profile = await prisma.teacherProfile.findUnique({
      where: { userId: user.id },
      select: { institutionId: true },
    });

    return profile?.institutionId || null;
  }

  if (user.role === INSTITUTION_ADMIN) {
    const profile = await prisma.institutionAdminProfile.findUnique({
      where: { userId: user.id },
      select: { institutionId: true },
    });

    return profile?.institutionId || null;
  }

  return null;
}

// Send notification to one user.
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

// Notify only Institution Admins belonging to this institution.
async function notifyInstitutionAdmins(
  institutionId,
  title,
  message,
  actionUrl
) {
  if (!institutionId) return;

  const admins = await prisma.institutionAdminProfile.findMany({
    where: {
      institutionId,
      user: {
        isActive: true,
      },
    },
    select: {
      userId: true,
    },
  });

  await Promise.all(
    admins.map((admin) =>
      notifyUser(admin.userId, title, message, actionUrl)
    )
  );
}

// Notify Super Admin / Support Admin only for explicitly escalated tickets.
async function notifyEscalatedSupportAdmins(
  title,
  message,
  actionUrl
) {
  const admins = await prisma.user.findMany({
    where: {
      role: { in: SUPPORT_ROLES },
      isActive: true,
    },
    select: { id: true },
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

  const randomPart = Math.floor(
    100000 + Math.random() * 900000
  );

  return `SUP-${datePart}-${randomPart}`;
}

// Check whether a user can access a ticket.
async function assertTicketAccess(user, ticket) {
  if (
    ticket.requesterId === user.id &&
    ["STUDENT", "TEACHER"].includes(user.role)
  ) {
    return;
  }

  if (user.role === INSTITUTION_ADMIN) {
    const institutionId = await getUserInstitutionId(user);

    if (
      institutionId &&
      ticket.institutionId === institutionId
    ) {
      return;
    }

    throw httpError(
      "You are not allowed to access this institution's ticket.",
      403
    );
  }

  if (
    isSupportAdmin(user.role) &&
    ticket.forwardedToSuperAdmin
  ) {
    return;
  }

  throw httpError(
    "You are not allowed to access this ticket.",
    403
  );
}

// Create a new support ticket.
export async function createTicket(userId, payload) {
  const {
    subject,
    description,
    category,
    priority,
    attachments,
  } = payload;

  if (
    !subject?.trim() ||
    !description?.trim() ||
    !category?.trim()
  ) {
    throw httpError(
      "Subject, description and category are required."
    );
  }

  if (subject.trim().length > 200) {
    throw httpError("Subject cannot exceed 200 characters.");
  }

  if (description.trim().length > 10000) {
    throw httpError(
      "Description cannot exceed 10,000 characters."
    );
  }

  const allowedPriorities = [
    "LOW",
    "MEDIUM",
    "HIGH",
    "URGENT",
  ];

  if (priority && !allowedPriorities.includes(priority)) {
    throw httpError("Invalid ticket priority.");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      role: true,
    },
  });

  if (!user) {
    throw httpError("User not found.", 404);
  }

  if (
    !INSTITUTION_USERS.includes(user.role) &&
    user.role !== INSTITUTION_ADMIN
  ) {
    throw httpError(
      "Only institution users can create institution support tickets.",
      403
    );
  }

  const institutionId = await getUserInstitutionId(user);

  if (!institutionId) {
    throw httpError(
      "Your account is not connected to an institution. Please contact your administrator.",
      403
    );
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      ticketNumber: generateTicketNumber(),
      subject: subject.trim(),
      description: description.trim(),
      category: category.trim(),
      priority: priority || "MEDIUM",
      requesterId: userId,
      institutionId,
      attachments: Array.isArray(attachments)
        ? attachments
        : [],
    },
    include: ticketInclude,
  });

  await notifyInstitutionAdmins(
    institutionId,
    "New support ticket",
    `${user.name || "A user"} created ticket ${ticket.ticketNumber}.`,
    `/support/tickets/${ticket.id}`
  );

  return ticket;
}

// Retrieve tickets according to the logged-in role.
export async function getTickets(user, filters = {}) {
  const where = {};

  if (
    user.role === "STUDENT" ||
    user.role === "TEACHER"
  ) {
    // Students and teachers see only their own tickets.
    where.requesterId = user.id;
  } else if (user.role === INSTITUTION_ADMIN) {
    // Institution Admin sees tickets from their own institution.
    const institutionId = await getUserInstitutionId(user);

    if (!institutionId) {
      throw httpError(
        "Institution Admin profile not found.",
        403
      );
    }

    where.institutionId = institutionId;
  } else if (isSupportAdmin(user.role)) {
    // Platform Support Admin sees only escalated tickets.
    where.forwardedToSuperAdmin = true;
  } else {
    throw httpError("You are not allowed to view support tickets.", 403);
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

// Retrieve one ticket.
export async function getTicketById(user, ticketId) {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: ticketInclude,
  });

  if (!ticket) {
    throw httpError("Support ticket not found.", 404);
  }

  await assertTicketAccess(user, ticket);

  return ticket;
}

// Add a reply to a ticket.
export async function addTicketReply(
  user,
  ticketId,
  message
) {
  if (!message?.trim()) {
    throw httpError("Reply message cannot be empty.");
  }

  if (message.trim().length > 10000) {
    throw httpError("Reply cannot exceed 10,000 characters.");
  }

  const ticket = await getTicketById(user, ticketId);

  if (ticket.status === "CLOSED") {
    throw httpError(
      "This ticket is closed and cannot receive new replies."
    );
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

  if (
    user.role === INSTITUTION_ADMIN ||
    isSupportAdmin(user.role)
  ) {
    // Admin response goes to the original requester.
    await notifyUser(
      ticket.requesterId,
      "Support team replied",
      `An administrator replied to ticket ${ticket.ticketNumber}.`,
      `/support/tickets/${ticket.id}`
    );
  } else if (ticket.forwardedToSuperAdmin) {
    await notifyEscalatedSupportAdmins(
      "New ticket reply",
      `A user replied to escalated ticket ${ticket.ticketNumber}.`,
      `/support/tickets/${ticket.id}`
    );
  } else {
    // Teacher/student response goes to their Institution Admin.
    await notifyInstitutionAdmins(
      ticket.institutionId,
      "New ticket reply",
      `A user replied to ticket ${ticket.ticketNumber}.`,
      `/support/tickets/${ticket.id}`
    );
  }

  return reply;
}

// Update ticket status.
export async function updateTicketStatus(
  user,
  ticketId,
  status
) {
  if (
    user.role !== INSTITUTION_ADMIN &&
    !isSupportAdmin(user.role)
  ) {
    throw httpError(
      "Only Institution Admins or authorized Support Admins can update ticket status.",
      403
    );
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

  const ticket = await getTicketById(user, ticketId);

  const updatedTicket = await prisma.supportTicket.update({
    where: { id: ticketId },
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
export async function updateTicketPriority(
  user,
  ticketId,
  priority
) {
  if (
    user.role !== INSTITUTION_ADMIN &&
    !isSupportAdmin(user.role)
  ) {
    throw httpError(
      "Only Institution Admins or authorized Support Admins can update ticket priority.",
      403
    );
  }

  const allowedPriorities = [
    "LOW",
    "MEDIUM",
    "HIGH",
    "URGENT",
  ];

  if (!allowedPriorities.includes(priority)) {
    throw httpError("Invalid ticket priority.");
  }

  const ticket = await getTicketById(user, ticketId);

  return prisma.supportTicket.update({
    where: { id: ticketId },
    data: { priority },
    include: ticketInclude,
  });
}
// Forward an Institution Admin ticket to the Super Admin team.
export async function forwardTicketToSuperAdmin(
  user,
  ticketId,
  escalationNote
) {
  if (user.role !== INSTITUTION_ADMIN) {
    throw httpError(
      "Only Institution Admins can forward tickets to Super Admin.",
      403
    );
  }

  const ticket = await getTicketById(user, ticketId);

  if (ticket.forwardedToSuperAdmin) {
    throw httpError(
      "This ticket has already been forwarded to Super Admin."
    );
  }

  const note = String(escalationNote || "").trim();

  if (note.length > 5000) {
    throw httpError(
      "Forwarding note cannot exceed 5,000 characters."
    );
  }

  const updatedTicket = await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      forwardedToSuperAdmin: true,
      forwardedAt: new Date(),
      escalationNote: note || null,
      status: "IN_PROGRESS",
    },
    include: ticketInclude,
  });

  await notifyEscalatedSupportAdmins(
    "New forwarded support ticket",
    `Institution Admin forwarded ticket ${ticket.ticketNumber}: ${ticket.subject}`,
    `/superadmin/support/tickets/${ticket.id}`
  );

  await notifyUser(
    ticket.requesterId,
    "Your support ticket was escalated",
    `Your ticket ${ticket.ticketNumber} has been forwarded to the Super Admin team.`,
    `/support/tickets/${ticket.id}`
  );

  return updatedTicket;
}
