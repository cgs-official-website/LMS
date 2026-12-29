
import { prisma } from "../config/database.js";

const MODULE_ALIASES = {
  assignments: "assessments",
  lessons: "createCourse",
};

export const requireTeacherModule = (requestedModule) =>
  async (req, res, next) => {
    try {
      const module =
        MODULE_ALIASES[requestedModule] || requestedModule;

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
        return res.status(403).json({
          message: "Teacher profile not found.",
        });
      }
      if (!teacher.institutionId) {
  return res.status(403).json({
    message: "Your teacher account is not linked to an institution.",
  });
}

      const isSubjectTeacher =
        teacher.assignments.length > 0;

      const isClassTeacher =
        teacher.classTeacherOf.length > 0;

      if (!isSubjectTeacher && !isClassTeacher) {
        return res.status(403).json({
          message:
            "You have not been assigned to any class or subject yet.",
        });
      }

      if (module === "attendance" && !isClassTeacher) {
        return res.status(403).json({
          message:
            "Attendance access is available only to Class Teachers.",
        });
      }

      const moduleAccess =
        await prisma.teacherModuleAccess.findUnique({
          where: {
            institutionId_module: {
              institutionId: teacher.institutionId,
              module,
            },
          },
          select: {
            enabled: true,
          },
        });

      if (!moduleAccess?.enabled) {
        return res.status(403).json({
          message:
            "This module is disabled or unavailable for your account.",
        });
      }

      req.teacher = teacher;
      req.teacherModule = module;

      return next();
    } catch (error) {
      return next(error);
    }
  };
