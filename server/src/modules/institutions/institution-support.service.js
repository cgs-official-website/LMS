import { prisma } from "../../config/database.js";

function httpError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

// Get the logged-in Institution Admin's institution
async function getInstitutionId(userId) {
  const admin = await prisma.institutionAdminProfile.findUnique({
    where: { userId },
    select: {
      institutionId: true,
    },
  });

  if (!admin) {
    throw httpError("Institution Admin profile not found.", 404);
  }

  return admin.institutionId;
}

// Get all tickets belonging to this institution
export async function getInstitutionTicketsService(userId) {
  const institutionId = await getInstitutionId(userId);

  return prisma.supportTicket.findMany({
    where: {
      institutionId,
    },
    include: {
      requester: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      replies: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      },
      institution: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

// Get one ticket belonging to this institution
export async function getInstitutionTicketService(userId, ticketId) {
  const institutionId = await getInstitutionId(userId);

  const ticket = await prisma.supportTicket.findFirst({
    where: {
      id: ticketId,
      institutionId,
    },
    include: {
      requester: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      replies: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      },
      institution: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!ticket) {
    throw httpError("Support ticket not found.", 404);
  }

  return ticket;
}

// Forward an institution ticket to Super Admin
export async function forwardInstitutionTicketService(
  userId,
  ticketId,
  escalationNote
) {
  const institutionId = await getInstitutionId(userId);

  const ticket = await prisma.supportTicket.findFirst({
    where: {
      id: ticketId,
      institutionId,
    },
  });

  if (!ticket) {
    throw httpError("Support ticket not found.", 404);
  }

  if (ticket.forwardedToSuperAdmin) {
    throw httpError("This ticket has already been forwarded.", 400);
  }

  if (
    !escalationNote ||
    typeof escalationNote !== "string" ||
    !escalationNote.trim()
  ) {
    throw httpError("Please provide a reason for forwarding this ticket.");
  }

  return prisma.supportTicket.update({
    where: {
      id: ticketId,
    },
    data: {
      forwardedToSuperAdmin: true,
      forwardedAt: new Date(),
      escalationNote: escalationNote.trim(),
      status: "IN_PROGRESS",
    },
    include: {
      requester: {
        select: {
          name: true,
          email: true,
          role: true,
        },
      },
      institution: {
        select: {
          name: true,
        },
      },
    },
  });
}