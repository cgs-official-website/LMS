import { Router } from "express";
import {
  exportReportCsvController,
  getCourseReportsController,
  getInstitutionReportsController,
  getOverviewReportController,
  getRevenueReportsController,
  getSubscriptionReportsController,
  getUserReportsController,
} from "./reports.controller.js";

const router = Router();

router.get("/overview", getOverviewReportController);
router.get("/institutions", getInstitutionReportsController);
router.get("/users", getUserReportsController);
router.get("/courses", getCourseReportsController);
router.get("/revenue", getRevenueReportsController);
router.get("/transactions", getRevenueReportsController);
router.get("/subscriptions", getSubscriptionReportsController);
router.get("/export", exportReportCsvController);

export default router;
