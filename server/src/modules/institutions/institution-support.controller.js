import {
  getInstitutionTicketsService,
  getInstitutionTicketService,
  forwardInstitutionTicketService,
} from "./institution-support.service.js";

// Get all institution tickets
export const getInstitutionTickets = async (req, res, next) => {
  try {
    const tickets = await getInstitutionTicketsService(req.user.id);

    res.status(200).json({
      success: true,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

// Get a single ticket
export const getInstitutionTicket = async (req, res, next) => {
  try {
    const ticket = await getInstitutionTicketService(
      req.user.id,
      req.params.ticketId
    );

    res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

// Forward ticket to Super Admin
export const forwardInstitutionTicket = async (req, res, next) => {
  try {
    const ticket = await forwardInstitutionTicketService(
      req.user.id,
      req.params.ticketId,
      req.body.escalationNote
    );

    res.status(200).json({
      success: true,
      message: "Ticket forwarded to Super Admin successfully.",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};