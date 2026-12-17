import * as teacherService from "./teachers.service.js";

export async function dashboardController(req, res, next) {
  try {
    res.json(await teacherService.getDashboard(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function classesController(req, res, next) {
  try {
    res.json(await teacherService.getClasses(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function studentsController(req, res, next) {
  try {
    res.json(await teacherService.getStudents(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function getProfileController(req, res, next) {
  try {
    res.json(await teacherService.getProfile(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function updateProfileController(req, res, next) {
  try {
    const { firstName, lastName } = req.body;
    if (!firstName?.trim() || !lastName?.trim()) {
      return res.status(400).json({ message: "First name and last name are required" });
    }
    res.json(
      await teacherService.updateProfile(req.user.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      })
    );
  } catch (err) {
    next(err);
  }
}
export async function todayScheduleController(req, res, next) {
  try {
    res.json(await teacherService.getTodaySchedule(req.user.id));
  } catch (err) {
    next(err);
  }
}