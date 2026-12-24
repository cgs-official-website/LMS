import * as paymentsService from "./payments.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function getPaymentSummaryController(req, res, next) {
  try {
    const data = await paymentsService.getPaymentSummary(req.query);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function listPaymentsController(req, res, next) {
  try {
    const result = await paymentsService.listPayments(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function getPaymentController(req, res, next) {
  try {
    const data = await paymentsService.getPaymentById(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function recordGatewayTransactionController(req, res, next) {
  try {
    const data = await paymentsService.recordGatewayTransaction(req.body || {});
    return sendSuccess(res, { success: true, message: "Transaction recorded.", data }, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updatePaymentController(req, res, next) {
  try {
    const data = await paymentsService.updatePaymentTransaction(req.params.id, req.body || {});
    return sendSuccess(res, { success: true, message: "Transaction updated.", data });
  } catch (error) {
    return next(error);
  }
}
