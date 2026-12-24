import { getTeacherAnalytics } from "./analytics.service.js";

export async function analyticsController(req, res, next) {
  try {
    const analytics = await getTeacherAnalytics(req.user.id);

    res.status(200).json(analytics);
  } catch (error) {
    next(error);
  }
}