import * as reportsService from "./reports.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function getOverviewReportController(req, res, next) {
  try {
    const data = await reportsService.getOverviewReport(req.query);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function getInstitutionReportsController(req, res, next) {
  try {
    const data = await reportsService.getInstitutionReports(req.query);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function getUserReportsController(req, res, next) {
  try {
    const data = await reportsService.getUserRegistrationReports(req.query);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function getCourseReportsController(req, res, next) {
  try {
    const data = await reportsService.getCourseReports(req.query);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function getRevenueReportsController(req, res, next) {
  try {
    const data = await reportsService.getRevenueAndTransactionReports(req.query);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function getSubscriptionReportsController(req, res, next) {
  try {
    const data = await reportsService.getSubscriptionReports(req.query);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function exportReportCsvController(req, res, next) {
  try {
    const csv = await reportsService.exportReportCsv(req.query);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="superadmin-report.csv"');
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
}
