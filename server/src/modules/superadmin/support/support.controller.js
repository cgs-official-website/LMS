import * as supportService from "./support.service.js";
import { sendSuccess } from "../superadmin.utils.js";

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
