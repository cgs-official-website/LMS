import * as dashboardService from "./dashboard.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function getDashboardController(req, res, next) {
  try {
    const data = await dashboardService.getDashboardOverview();
    return sendSuccess(res, {
      success: true,
      message: "Super Admin dashboard overview retrieved.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}
