import { prisma } from "../config/database.js";

export function requireTeacherModule(module) {
  return async (req, res, next) => {
    try {
      const teacher = await prisma.teacherProfile.findUnique({
        where: {
          userId: req.user.id,
        },
        select: {
          institutionId: true,
        },
      });

      if (!teacher) {
        return res.status(403).json({
          message: "Teacher access required.",
        });
      }

      const permission = await prisma.teacherModuleAccess.findUnique({
        where: {
          institutionId_module: {
            institutionId: teacher.institutionId,
            module,
          },
        },
      });

      if (!permission?.enabled) {
        return res.status(403).json({
          message: "This module has not been enabled by your institution.",
          module,
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}