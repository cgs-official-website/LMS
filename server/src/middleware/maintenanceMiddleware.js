import { isMaintenanceModeEnabled } from "../modules/superadmin/settings/settings.service.js";

export async function enforceMaintenanceMode(req, res, next) {
  try {
    if (req.user?.role === "SUPER_ADMIN") {
      return next();
    }

    const maintenance = await isMaintenanceModeEnabled();
    if (maintenance) {
      return res.status(503).json({
        message: "Platform is currently in maintenance mode. Only Super Admins have access.",
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
}
