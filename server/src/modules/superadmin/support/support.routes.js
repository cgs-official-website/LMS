
import { Router } from "express";

import {
  getReportDetailsController,
  getSupportSummaryController,
  listReceivedReportsController,
  replyToReportController,
  updateReportStatusController,
  listForwardedTicketsController,
  getForwardedTicketDetailsController,
  replyToForwardedTicketController,
  updateForwardedTicketStatusController,
} from "./support.controller.js";

const router = Router();

// Forwarded teacher/student tickets.
router.get("/tickets", listForwardedTicketsController);
router.get(
  "/tickets/:ticketId",
  getForwardedTicketDetailsController
);
router.post(
  "/tickets/:ticketId/replies",
  replyToForwardedTicketController
);
router.patch(
  "/tickets/:ticketId/status",
  updateForwardedTicketStatusController
);

// Existing Institution Admin reports — preserve these routes.
router.get("/summary", getSupportSummaryController);
router.get("/", listReceivedReportsController);
router.get("/:id", getReportDetailsController);
router.post("/:id/replies", replyToReportController);
router.patch("/:id/status", updateReportStatusController);

export default router;
