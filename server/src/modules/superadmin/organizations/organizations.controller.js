import * as orgService from "./organizations.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function listOrganizationsController(req, res, next) {
  try {
    const result = await orgService.listOrganizations(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function getOrganizationController(req, res, next) {
  try {
    const data = await orgService.getOrganizationById(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function createOrganizationController(req, res, next) {
  try {
    const data = await orgService.createOrganization(req.body);
    return sendSuccess(
      res,
      { success: true, message: "Institution created successfully.", data },
      201
    );
  } catch (error) {
    return next(error);
  }
}

export async function updateOrganizationController(req, res, next) {
  try {
    const data = await orgService.updateOrganization(req.params.id, req.body);
    return sendSuccess(res, {
      success: true,
      message: "Institution updated successfully.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function approveOrganizationController(req, res, next) {
  try {
    const data = await orgService.approveOrganization(req.params.id);
    return sendSuccess(res, {
      success: true,
      message: "Institution approved and activated.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateOrganizationStatusController(req, res, next) {
  try {
    const data = await orgService.updateOrganizationStatus(req.params.id, req.body?.status);
    return sendSuccess(res, {
      success: true,
      message: `Institution status updated to ${data.status}.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function initiateOrganizationPaymentController(req, res, next) {
  try {
    const data = await orgService.initiateOrganizationPayment(req.params.id, req.body);
    return sendSuccess(res, {
      success: true,
      message: "Subscription payment checkout initiated.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function confirmOrganizationPaymentController(req, res, next) {
  try {
    const data = await orgService.confirmOrganizationPayment(req.params.id, req.body);
    return sendSuccess(res, {
      success: true,
      message: data.activated
        ? "Payment confirmed. Institution activated and subscribed modules unlocked."
        : `Payment recorded as ${data.outcome}. Institution remains inactive.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteOrganizationController(req, res, next) {
  try {
    const force = req.query.force === "true";
    const data = await orgService.deleteOrganization(req.params.id, { force });
    return sendSuccess(res, {
      success: true,
      message: "Institution deleted safely.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}
