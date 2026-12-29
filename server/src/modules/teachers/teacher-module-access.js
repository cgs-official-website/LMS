
import { prisma } from "../../config/database.js";

export async function getTeacherModuleAccess(req, res, next) {
  try {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { userId: req.user.id },
      select: {
        id: true,
        institutionId: true,
        assignments: {
          select: { id: true },
        },
        classTeacherOf: {
          select: { id: true },
        },
      },
    });

    if (!teacher) {
      return res.status(404).json({
        message: "Teacher profile not found.",
      });
    }

    const isSubjectTeacher = teacher.assignments.length > 0;
    const isClassTeacher = teacher.classTeacherOf.length > 0;
    const isAssigned = isSubjectTeacher || isClassTeacher;

    const rows = await prisma.teacherModuleAccess.findMany({
      where: {
        institutionId: teacher.institutionId,
      },
      select: {
        module: true,
        enabled: true,
      },
    });

    const institutionModules = new Map(
      rows.map((row) => [row.module, row.enabled])
    );

    const modules = [
      "createCourse",
      "assessments",
      "gradebook",
      "liveClasses",
      "notifications",
      "analytics",
      "performance",
      "resources",
      "attendance",
    ];

    const result = {};

    for (const module of modules) {
      const institutionEnabled =
        institutionModules.get(module) ?? false;

      let allocationAllowed = false;

      if (isAssigned) {
        if (module === "attendance") {
          // Attendance is exclusively for Class Teachers.
          allocationAllowed = isClassTeacher;
        } else {
          allocationAllowed = true;
        }
      }

      result[module] =
        institutionEnabled && allocationAllowed;
    }

    return res.json(result);
  } catch (error) {
    next(error);
  }
}
