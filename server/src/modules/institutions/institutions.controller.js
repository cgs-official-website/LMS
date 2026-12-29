import * as institutionService from "./institutions.service.js";

export async function dashboardController(req, res, next) {
  try {
    res.json(await institutionService.getDashboard(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function listTeachersController(req, res, next) {
  try {
    res.json(await institutionService.listTeachers(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function createTeacherController(req, res, next) {
  try {
    const { email, firstName, lastName, password, employeeCode } = req.body;
    if (!email || !firstName || !lastName || !password || !employeeCode) {
      return res.status(400).json({
        message: "email, firstName, lastName, password and employeeCode are required",
      });
    }
    const teacher = await institutionService.createTeacher(req.user.id, {
      email: email.trim().toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      password,
      employeeCode: employeeCode.trim(),
    });
    res.status(201).json(teacher);
  } catch (err) {
    next(err);
  }
}

export async function listStudentsController(req, res, next) {
  try {
    res.json(await institutionService.listStudents(req.user.id));
  } catch (err) {
    next(err);
  }
}

export async function createStudentController(req, res, next) {
  try {
    const { email, firstName, lastName, password, rollNumber, sectionId } = req.body;
    if (!email || !firstName || !lastName || !password || !rollNumber) {
      return res.status(400).json({
        message: "email, firstName, lastName, password and rollNumber are required",
      });
    }
    const student = await institutionService.createStudent(req.user.id, {
      email: email.trim().toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      password,
      rollNumber: rollNumber.trim(),
      sectionId,
    });
    res.status(201).json(student);
  } catch (err) {
    next(err);
  }
}