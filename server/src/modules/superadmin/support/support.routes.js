import { Router } from "express";
import {
  getReportDetailsController,
  getSupportSummaryController,
  listReceivedReportsController,
  replyToReportController,
  updateReportStatusController,
} from "./support.controller.js";

const router = Router();

router.get("/summary", getSupportSummaryController);
router.get("/", listReceivedReportsController);
router.get("/:id", getReportDetailsController);
router.post("/:id/replies", replyToReportController);
router.patch("/:id/status", updateReportStatusController);

export default router;
