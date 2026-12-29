import * as supportService from "./support.service.js";
import { sendSuccess } from "../superadmin.utils.js";
import * as ticketService from "../../support/support.service.js";

export async function getSupportSummaryController(req, res, next) {
  try {
    const data = await supportService.getSupportSummary();
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function listReceivedReportsController(req, res, next) {
  try {
    const result = await supportService.listReceivedReports(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function getReportDetailsController(req, res, next) {
  try {
    const data = await supportService.getReportDetails(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function replyToReportController(req, res, next) {
  try {
    const data = await supportService.replyToReport(req.params.id, req.user.id, req.body || {});
    return sendSuccess(res, { success: true, message: "Response sent to Institution Admin.", data }, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateReportStatusController(req, res, next) {
  try {
    const data = await supportService.updateReportStatus(req.params.id, req.body?.status);
    return sendSuccess(res, { success: true, message: `Report status updated to ${data.status}.`, data });
  } catch (error) {
    return next(error);
  }
}
// GET /api/superadmin/support/tickets
export async function listForwardedTicketsController(req, res, next) {
  try {
    const tickets = await ticketService.getTickets(req.user, {
      status: req.query.status,
      priority: req.query.priority,
      search: req.query.search,
    });

    return sendSuccess(res, {
      success: true,
      tickets,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/superadmin/support/tickets/:ticketId
export async function getForwardedTicketDetailsController(req, res, next) {
  try {
    const ticket = await ticketService.getTicketById(
      req.user,
      req.params.ticketId
    );

    return sendSuccess(res, {
      success: true,
      ticket,
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/superadmin/support/tickets/:ticketId/replies
export async function replyToForwardedTicketController(req, res, next) {
  try {
    const reply = await ticketService.addTicketReply(
      req.user,
      req.params.ticketId,
      req.body?.message
    );

    return sendSuccess(
      res,
      {
        success: true,
        message: "Ticket reply sent successfully.",
        reply,
      },
      201
    );
  } catch (error) {
    return next(error);
  }
}

// PATCH /api/superadmin/support/tickets/:ticketId/status
export async function updateForwardedTicketStatusController(req, res, next) {
  try {
    const ticket = await ticketService.updateTicketStatus(
      req.user,
      req.params.ticketId,
      req.body?.status
    );

    return sendSuccess(res, {
      success: true,
      message: "Ticket status updated successfully.",
      ticket,
    });
  } catch (error) {
    return next(error);
  }
}
