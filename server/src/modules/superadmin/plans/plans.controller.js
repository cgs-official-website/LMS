import * as plansService from "./plans.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function listPlansController(req, res, next) {
  try {
    const result = await plansService.listPlans(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function getPlanController(req, res, next) {
  try {
    const data = await plansService.getPlanById(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function createPlanController(req, res, next) {
  try {
    const data = await plansService.createPlan(req.body || {});
    return sendSuccess(res, { success: true, message: "Subscription plan created.", data }, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updatePlanController(req, res, next) {
  try {
    const data = await plansService.updatePlan(req.params.id, req.body || {});
    return sendSuccess(res, { success: true, message: "Subscription plan updated.", data });
  } catch (error) {
    return next(error);
  }
}

export async function setPlanStatusController(req, res, next) {
  try {
    const data = await plansService.setPlanActive(req.params.id, req.body?.isActive);
    return sendSuccess(res, {
      success: true,
      message: `Plan ${data.isActive ? "activated" : "deactivated"}.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deletePlanController(req, res, next) {
  try {
    const data = await plansService.deletePlan(req.params.id);
    return sendSuccess(res, { success: true, message: "Subscription plan deleted.", data });
  } catch (error) {
    return next(error);
  }
}

export async function listSubscriptionsController(req, res, next) {
  try {
    const result = await plansService.listSubscriptions(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function assignSubscriptionController(req, res, next) {
  try {
    const data = await plansService.assignSubscription(req.params.id, req.body || {});
    return sendSuccess(res, { success: true, message: "Institution subscription assigned.", data }, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateSubscriptionController(req, res, next) {
  try {
    const data = await plansService.updateSubscription(req.params.subscriptionId, req.body || {});
    return sendSuccess(res, { success: true, message: "Subscription updated.", data });
  } catch (error) {
    return next(error);
  }
}
