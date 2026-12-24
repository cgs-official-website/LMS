import * as studentService from "./students.service.js";

export async function dashboardController(req, res, next) {
  try {
    res.json(await studentService.getDashboard(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function coursesController(req, res, next) {
  try {
    res.json(await studentService.getCourses(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function getProfileController(req, res, next) {
  try {
    res.json(await studentService.getProfile(req.user.id));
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
      await studentService.updateProfile(req.user.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      })
    );
  } catch (err) {
    next(err);
  }
}