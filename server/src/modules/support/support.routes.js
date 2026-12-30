
import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";

import {
  createTicketController,
  getTicketsController,
  getTicketController,
  addTicketReplyController,
  updateTicketStatusController,
  updateTicketPriorityController,
  forwardTicketController,
} from "./support.controller.js";

const router = Router();

router.use(authenticate);

router.post("/tickets", createTicketController);
router.get("/tickets", getTicketsController);
router.get("/tickets/:ticketId", getTicketController);

router.post(
  "/tickets/:ticketId/replies",
  addTicketReplyController
);

router.patch(
  "/tickets/:ticketId/status",
  updateTicketStatusController
);

router.patch(
  "/tickets/:ticketId/priority",
  updateTicketPriorityController
);

// Institution Admin forwards a ticket to Super Admin.
router.post(
  "/tickets/:ticketId/forward",
  forwardTicketController
);

export default router;
