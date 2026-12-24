import { prisma } from "../../config/database.js";

export async function getTeacherModuleAccess(req, res, next) {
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
      return res.status(404).json({
        message: "Teacher profile not found.",
      });
    }

    const rows = await prisma.teacherModuleAccess.findMany({
      where: {
        institutionId: teacher.institutionId,
      },
    });

    const result = {};

    rows.forEach((item) => {
      result[item.module] = item.enabled;
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
}