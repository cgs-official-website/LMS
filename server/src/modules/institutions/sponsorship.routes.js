import { Router } from "express";
import { prisma } from "../../config/database.js";

const router = Router();

const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const handle = (fn) => async (req, res, next) => {
  try {
    const admin =
      await prisma.institutionAdminProfile.findUnique({
        where: { userId: req.user.id },
      });

    if (!admin) {
      throw fail("Institution admin profile not found", 404);
    }

    const result = await fn(req, admin.institutionId);

    res.json(result ?? { ok: true });
  } catch (error) {
    next(error);
  }
};

// =============================================
// 1. COURSE MARKETPLACE
// =============================================

router.get(
  "/sponsored/catalog",
  handle(async (req) => {
    const category = String(req.query.category || "");
    const search = String(req.query.search || "");

    const courses = await prisma.publicCourse.findMany({
      where: {
        status: "PUBLISHED",

        ...(category
          ? { category }
          : {}),

        ...(search
          ? {
              title: {
                contains: search,
                mode: "insensitive",
              },
            }
          : {}),
      },

      select: {
        id: true,
        title: true,
        description: true,
        thumbnail: true,
        category: true,
        level: true,
        language: true,
        price: true,
        isFree: true,
      },

      orderBy: {
        title: "asc",
      },
    });

    const categories = [
      ...new Set(
        courses
          .map((course) => course.category)
          .filter(Boolean)
      ),
    ];

    return {
      courses,
      categories,
    };
  })
);

// =============================================
// 2. SUBMIT PURCHASE REQUEST
// =============================================

router.post(
  "/sponsored/requests",
  handle(async (req, institutionId) => {
    const { courseIds, seats, note } = req.body;

    const seatCount = Number(seats);

    if (!Array.isArray(courseIds) || !courseIds.length) {
      throw fail("Please select at least one course.");
    }

    if (
      !Number.isInteger(seatCount) ||
      seatCount < 1
    ) {
      throw fail("Enter a valid number of student seats.");
    }

    const uniqueCourseIds = [...new Set(courseIds)];

    const validCourses =
      await prisma.publicCourse.count({
        where: {
          id: {
            in: uniqueCourseIds,
          },
          status: "PUBLISHED",
        },
      });

    if (validCourses !== uniqueCourseIds.length) {
      throw fail("Some selected courses are unavailable.");
    }

    const request =
      await prisma.sponsorshipRequest.create({
        data: {
          institutionId,
          seats: seatCount,
          note: note?.trim() || null,

          courses: {
            create: uniqueCourseIds.map((courseId) => ({
              courseId,
            })),
          },
        },
      });

    return {
      message: "Purchase request submitted successfully.",
      requestId: request.id,
    };
  })
);

// =============================================
// 3. REQUEST HISTORY
// =============================================

router.get(
  "/sponsored/requests",
  handle(async (req, institutionId) => {
    const requests =
      await prisma.sponsorshipRequest.findMany({
        where: {
          institutionId,
        },

        include: {
          courses: {
            include: {
              course: {
                select: {
                  id: true,
                  title: true,
                  category: true,
                  thumbnail: true,
                },
              },
            },
          },
        },

        orderBy: {
          createdAt: "desc",
        },
      });

    const result = await Promise.all(
      requests.map(async (request) => {
        const courseDetails = await Promise.all(
          request.courses.map(async (item) => {
            const enrolled =
              await prisma.publicCourseEnrollment.count({
                where: {
                  sponsorshipId: request.id,
                  courseId: item.courseId,
                },
              });

            return {
              ...item.course,
              enrolled,
              eligibleSectionIds:
                item.eligibleSectionIds || [],
              eligibleDepartmentIds:
                item.eligibleDepartmentIds || [],
              teachersEnabled: item.teachersEnabled,
            };
          })
        );

        return {
          id: request.id,
          status: request.status,
          seats: request.seats,
          amount: request.amount,
          paidAt: request.paidAt,
          createdAt: request.createdAt,
          note: request.note,
          courses: courseDetails,
        };
      })
    );

    return result;
  })
);

// =============================================
// 4. CONFIGURE COURSE AUDIENCE
// =============================================

router.put(
  "/sponsored/requests/:requestId/courses/:courseId/audience",

  handle(async (req, institutionId) => {
    const {
      sectionIds = [],
      departmentIds = [],
      teachersEnabled = true,
    } = req.body;

    if (
      !Array.isArray(sectionIds) ||
      !Array.isArray(departmentIds)
    ) {
      throw fail("Invalid audience configuration.");
    }

    const request =
      await prisma.sponsorshipRequest.findFirst({
        where: {
          id: req.params.requestId,
          institutionId,
          status: "PAID",
        },

        include: {
          courses: true,
        },
      });

    if (!request) {
      throw fail(
        "Paid course request not found.",
        404
      );
    }

    const course = request.courses.find(
      (item) => item.courseId === req.params.courseId
    );

    if (!course) {
      throw fail(
        "Course does not belong to this purchase.",
        404
      );
    }

    // Validate sections belong to this institution
    if (sectionIds.length) {
      const validSections =
        await prisma.section.count({
          where: {
            id: {
              in: sectionIds,
            },
            classLevel: {
              institutionId,
            },
          },
        });

      if (validSections !== sectionIds.length) {
        throw fail("Invalid class selection.");
      }
    }

    // Validate departments belong to this institution
    if (departmentIds.length) {
      const validDepartments =
        await prisma.department.count({
          where: {
            id: {
              in: departmentIds,
            },
            institutionId,
          },
        });

      if (validDepartments !== departmentIds.length) {
        throw fail("Invalid department selection.");
      }
    }

    await prisma.sponsorshipCourse.update({
      where: {
        id: course.id,
      },

      data: {
        eligibleSectionIds: sectionIds,
        eligibleDepartmentIds: departmentIds,
        teachersEnabled: Boolean(teachersEnabled),
      },
    });

    return {
      message: "Course availability updated successfully.",
    };
  })
);

// =============================================
// 5. STUDENT ENROLMENT ANALYTICS
// =============================================

router.get(
  "/sponsored/requests/:requestId/enrolments",

  handle(async (req, institutionId) => {
    const request =
      await prisma.sponsorshipRequest.findFirst({
        where: {
          id: req.params.requestId,
          institutionId,
        },

        include: {
          courses: {
            include: {
              course: true,
            },
          },
        },
      });

    if (!request) {
      throw fail("Purchase request not found.", 404);
    }

    const enrolments =
      await prisma.publicCourseEnrollment.findMany({
        where: {
          sponsorshipId: request.id,
        },

        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },

          course: {
            select: {
              title: true,
              category: true,
            },
          },
        },

        orderBy: {
          enrolledAt: "desc",
        },
      });

    return {
      totalEnrolments: enrolments.length,
      enrolments,
    };
  })
);

export default router;