import * as settingsService from "./settings.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function getSettingsController(req, res, next) {
  try {
    const data = await settingsService.getAllSettings();
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function updateBulkSettingsController(req, res, next) {
  try {
    const data = await settingsService.updateBulkSettings(req.body, req.user.id);
    return sendSuccess(res, { success: true, message: "System settings updated.", data });
  } catch (error) {
    return next(error);
  }
}

export async function updateSettingsCategoryController(req, res, next) {
  try {
    const data = await settingsService.updateSettingsCategory(
      req.params.category,
      req.body,
      req.user.id
    );
    return sendSuccess(res, {
      success: true,
      message: `Settings section '${req.params.category}' updated.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
}
