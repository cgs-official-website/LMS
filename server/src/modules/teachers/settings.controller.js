import * as settingsService from "./settings.service.js";

export async function getSettingsController(req, res, next) {
  try {
    const result = await settingsService.getSettings(
      req.user.id
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function updatePreferencesController(req, res, next) {
  try {
    const result = await settingsService.updatePreferences(
      req.user.id,
      req.body
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function changePasswordController(req, res, next) {
  try {
    const result = await settingsService.changePassword(
      req.user.id,
      req.body
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}