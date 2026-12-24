import { Router } from "express";
import { prisma } from "../../config/database.js";

const router = Router();

const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });

// CHECK STUDENT ADDITIONAL LEARNING ACCESS

router.get("/access", async (req, res, next) => {
  try {
    const student = await prisma.studentProfile.findUnique({
      where: {
        userId: req.user.id,
      },
    });

    if (!student) {
      throw fail("Student profile not found.", 404);
    }

    const enrolledCourses =
      await prisma.publicCourseEnrollment.findMany({
        where: {
          userId: req.user.id,
          sponsorship: {
            institutionId: student.institutionId,
            status: "PAID",
          },
        },
        select: {
          id: true,
          courseId: true,
        },
      });

    const requests = await prisma.sponsorshipRequest.findMany({
      where: {
        institutionId: student.institutionId,
        status: "PAID",
      },
      include: {
        courses: true,
      },
    });

    const hasAvailableCourses = requests.some((request) =>
      request.courses.some((item) => {
        const allowedSections = Array.isArray(
          item.eligibleSectionIds
        )
          ? item.eligibleSectionIds
          : [];

        return (
          student.sectionId &&
          allowedSections.includes(student.sectionId)
        );
      })
    );

    res.json({
      hasEnrollment: enrolledCourses.length > 0,
      hasAvailableCourses,
      enrolledCount: enrolledCourses.length,
    });
  } catch (error) {
    next(error);
  }
});
// =============================================
// 1. GET OPTIONAL COURSES
// =============================================

router.get("/", async (req, res, next) => {
  try {
    const student =
      await prisma.studentProfile.findUnique({
        where: {
          userId: req.user.id,
        },
      });

    if (!student) {
      throw fail("Student profile not found.", 404);
    }

    const requests =
      await prisma.sponsorshipRequest.findMany({
        where: {
          institutionId: student.institutionId,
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

    const availableCourses = [];

    for (const request of requests) {
      for (const item of request.courses) {
        const allowedSections =
          Array.isArray(item.eligibleSectionIds)
            ? item.eligibleSectionIds
            : [];

        if (
          !student.sectionId ||
          !allowedSections.includes(student.sectionId)
        ) {
          continue;
        }

        const existing =
          await prisma.publicCourseEnrollment.findUnique({
            where: {
              userId_courseId: {
                userId: req.user.id,
                courseId: item.courseId,
              },
            },
          });

        const enrolledCount =
          await prisma.publicCourseEnrollment.count({
            where: {
              sponsorshipId: request.id,
              courseId: item.courseId,
            },
          });

        availableCourses.push({
          sponsorshipId: request.id,

          course: item.course,

          seats: request.seats,

          seatsRemaining: Math.max(
            0,
            request.seats - enrolledCount
          ),

          enrolled: Boolean(
            existing?.sponsorshipId === request.id
          ),

          canEnrol:
            !existing &&
            enrolledCount < request.seats,
        });
      }
    }

    res.json(availableCourses);
  } catch (error) {
    next(error);
  }
});

// =============================================
// 2. VOLUNTARY ENROLMENT
// =============================================

router.post(
  "/:requestId/:courseId/enrol",

  async (req, res, next) => {
    try {
      const student =
        await prisma.studentProfile.findUnique({
          where: {
            userId: req.user.id,
          },
        });

      if (!student) {
        throw fail("Student profile not found.", 404);
      }

      const item =
        await prisma.sponsorshipCourse.findFirst({
          where: {
            requestId: req.params.requestId,
            courseId: req.params.courseId,

            request: {
              institutionId: student.institutionId,
              status: "PAID",
            },
          },

          include: {
            request: true,
          },
        });

      if (!item) {
        throw fail(
          "This course is not available.",
          404
        );
      }

      const allowedSections =
        Array.isArray(item.eligibleSectionIds)
          ? item.eligibleSectionIds
          : [];

      if (
        !student.sectionId ||
        !allowedSections.includes(student.sectionId)
      ) {
        throw fail(
          "You are not eligible for this course.",
          403
        );
      }

      const existing =
        await prisma.publicCourseEnrollment.findUnique({
          where: {
            userId_courseId: {
              userId: req.user.id,
              courseId: req.params.courseId,
            },
          },
        });

      if (existing) {
        throw fail(
          "You are already enrolled in this course.",
          409
        );
      }

      const enrolledCount =
        await prisma.publicCourseEnrollment.count({
          where: {
            sponsorshipId: item.requestId,
            courseId: item.courseId,
          },
        });

      if (enrolledCount >= item.request.seats) {
        throw fail(
          "All purchased seats have been filled.",
          409
        );
      }

      const enrollment =
        await prisma.publicCourseEnrollment.create({
          data: {
            userId: req.user.id,
            courseId: item.courseId,
            sponsorshipId: item.requestId,
          },
        });

      res.status(201).json({
        message: "Successfully enrolled in the course.",
        enrollment,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;