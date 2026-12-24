import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";

import {
  createTicketController,
  getTicketsController,
  getTicketController,
  addTicketReplyController,
  updateTicketStatusController,
  updateTicketPriorityController,
} from "./support.controller.js";

const router = Router();

router.use(authenticate);

// Ticket creation and retrieval.
router.post("/tickets", createTicketController);
router.get("/tickets", getTicketsController);
router.get("/tickets/:ticketId", getTicketController);

// Ticket conversations.
router.post(
  "/tickets/:ticketId/replies",
  addTicketReplyController
);

// Support Admin and Super Admin operations.
// Role validation is performed inside the service.
router.patch(
  "/tickets/:ticketId/status",
  updateTicketStatusController
);

router.patch(
  "/tickets/:ticketId/priority",
  updateTicketPriorityController
);

export default router;