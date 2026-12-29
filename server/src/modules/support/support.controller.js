
import * as supportService from "./support.service.js";

const handleError = (res, error) => {
  console.error("Support controller error:", error);

  return res.status(error.status || 500).json({
    message: error.status
      ? error.message
      : "Something went wrong while processing your support request.",
  });
};

export async function createTicketController(req, res) {
  try {
    const ticket = await supportService.createTicket(
      req.user.id,
      req.body
    );

    return res.status(201).json({
      message: "Support ticket created successfully.",
      ticket,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getTicketsController(req, res) {
  try {
    const tickets = await supportService.getTickets(req.user, {
      status: req.query.status,
      priority: req.query.priority,
      search: req.query.search,
    });

    return res.status(200).json({ tickets });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getTicketController(req, res) {
  try {
    const ticket = await supportService.getTicketById(
      req.user,
      req.params.ticketId
    );

    return res.status(200).json({ ticket });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function addTicketReplyController(req, res) {
  try {
    const reply = await supportService.addTicketReply(
      req.user,
      req.params.ticketId,
      req.body.message
    );

    return res.status(201).json({
      message: "Reply added successfully.",
      reply,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateTicketStatusController(req, res) {
  try {
    const ticket = await supportService.updateTicketStatus(
      req.user,
      req.params.ticketId,
      req.body.status
    );

    return res.status(200).json({
      message: "Ticket status updated successfully.",
      ticket,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateTicketPriorityController(req, res) {
  try {
    const ticket = await supportService.updateTicketPriority(
      req.user,
      req.params.ticketId,
      req.body.priority
    );

    return res.status(200).json({
      message: "Ticket priority updated successfully.",
      ticket,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function forwardTicketController(req, res) {
  try {
    const ticket =
      await supportService.forwardTicketToSuperAdmin(
        req.user,
        req.params.ticketId,
        req.body?.escalationNote
      );

    return res.status(200).json({
      message: "Ticket forwarded to Super Admin successfully.",
      ticket,
    });
  } catch (error) {
    return handleError(res, error);
  }
}
