import { Router } from "express";
import { prisma } from "../../config/database.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const teacher =
      await prisma.teacherProfile.findUnique({
        where: {
          userId: req.user.id,
        },
      });

    if (!teacher) {
      return res.status(404).json({
        message: "Teacher profile not found.",
      });
    }

    const requests =
      await prisma.sponsorshipRequest.findMany({
        where: {
          institutionId: teacher.institutionId,
          status: "PAID",
        },

        include: {
          courses: {
            include: {
              course: true,
            },
          },
        },
      });

    const departmentId = teacher.departmentId;

    const courses = requests.flatMap((request) =>
      request.courses
        .filter((item) => {
          if (!item.teachersEnabled) return false;

          const departments =
            Array.isArray(item.eligibleDepartmentIds)
              ? item.eligibleDepartmentIds
              : [];

          return (
            departments.length === 0 ||
            departments.includes(departmentId)
          );
        })
        .map((item) => ({
          sponsorshipId: request.id,
          course: item.course,
        }))
    );

    res.json(courses);
  } catch (error) {
    next(error);
  }
});

export default router;