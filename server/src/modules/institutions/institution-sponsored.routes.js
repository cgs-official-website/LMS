
import { Router } from "express";
import { prisma } from "../../config/database.js";

const router = Router();

const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });

async function getInstitutionId(userId) {
  const admin = await prisma.institutionAdminProfile.findUnique({
    where: { userId },
    select: { institutionId: true },
  });

  if (!admin) {
    throw fail("Institution admin profile not found.", 404);
  }

  return admin.institutionId;
}

// ============================================
// GET SPONSORED COURSE CATALOG
// GET /institution/sponsored/catalog
// Uses the same published courses as the landing page.
// ============================================

router.get("/catalog", async (req, res, next) => {
  try {
    const courses = await prisma.publicCourse.findMany({
      where: {
        status: "PUBLISHED",
        sourceCourseId: {
          not: null,
        },
      },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const categories = [
      ...new Set(
        courses
          .map((course) => course.category?.trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));

    res.json({
      courses,
      categories,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// GET INSTITUTION SPONSORSHIP REQUESTS
// GET /institution/sponsored/requests
// ============================================

router.get("/requests", async (req, res, next) => {
  try {
    const institutionId = await getInstitutionId(req.user.id);

    const requests = await prisma.sponsorshipRequest.findMany({
      where: {
        institutionId,
      },
      include: {
        courses: {
          include: {
            course: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const formattedRequests = await Promise.all(
      requests.map(async (request) => {
        const courses = await Promise.all(
          request.courses.map(async (item) => {
            const enrolled = await prisma.publicCourseEnrollment.count({
              where: {
                sponsorshipId: request.id,
                courseId: item.courseId,
              },
            });

            return {
              ...item.course,
              eligibleSectionIds: item.eligibleSectionIds || [],
              eligibleDepartmentIds:
                item.eligibleDepartmentIds || [],
              teachersEnabled: item.teachersEnabled,
              enrolled,
            };
          })
        );

        return {
          ...request,
          courses,
        };
      })
    );

    res.json(formattedRequests);
  } catch (error) {
    next(error);
  }
});

// ============================================
// CREATE SPONSORED COURSE REQUEST
// POST /institution/sponsored/requests
// ============================================

router.post("/requests", async (req, res, next) => {
  try {
    const institutionId = await getInstitutionId(req.user.id);

    const courseIds = [
      ...new Set(
        Array.isArray(req.body.courseIds)
          ? req.body.courseIds.filter(
              (id) => typeof id === "string" && id.trim()
            )
          : []
      ),
    ];

    const seats = Number(req.body.seats);
    const note =
      typeof req.body.note === "string"
        ? req.body.note.trim() || null
        : null;

    if (!courseIds.length) {
      throw fail("Select at least one course.");
    }

    if (!Number.isInteger(seats) || seats < 1) {
      throw fail("Enter a valid number of seats.");
    }

    const courses = await prisma.publicCourse.findMany({
      where: {
        id: {
          in: courseIds,
        },
        status: "PUBLISHED",
        sourceCourseId: {
          not: null,
        },
      },
      select: {
        id: true,
      },
    });

    if (courses.length !== courseIds.length) {
      throw fail("One or more selected courses are unavailable.");
    }

    const request = await prisma.sponsorshipRequest.create({
      data: {
        institutionId,
        seats,
        note,
        status: "REQUESTED",
        courses: {
          create: courseIds.map((courseId) => ({
            courseId,
            eligibleSectionIds: [],
            eligibleDepartmentIds: [],
            teachersEnabled: true,
          })),
        },
      },
      include: {
        courses: {
          include: {
            course: true,
          },
        },
      },
    });

    res.status(201).json({
      message: "Sponsorship request submitted successfully.",
      request,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// UPDATE COURSE AUDIENCE
// PUT /institution/sponsored/requests/:id/courses/:courseId/audience
// ============================================

router.put(
  "/requests/:id/courses/:courseId/audience",
  async (req, res, next) => {
    try {
      const institutionId = await getInstitutionId(req.user.id);

      const sectionIds = Array.isArray(req.body.sectionIds)
        ? [...new Set(req.body.sectionIds)]
        : [];

      const departmentIds = Array.isArray(req.body.departmentIds)
        ? [...new Set(req.body.departmentIds)]
        : [];

      const teachersEnabled =
        typeof req.body.teachersEnabled === "boolean"
          ? req.body.teachersEnabled
          : true;

      // Verify that the request belongs to this institution.
      const request = await prisma.sponsorshipRequest.findFirst({
        where: {
          id: req.params.id,
          institutionId,
          status: "PAID",
        },
        select: {
          id: true,
        },
      });

      if (!request) {
        throw fail(
          "Paid sponsorship request not found for this institution.",
          404
        );
      }

      // Verify that the course belongs to this request.
      const sponsorshipCourse =
        await prisma.sponsorshipCourse.findFirst({
          where: {
            requestId: request.id,
            courseId: req.params.courseId,
          },
        });

      if (!sponsorshipCourse) {
        throw fail(
          "Course does not belong to this sponsorship request.",
          404
        );
      }

      // Validate selected sections.
      if (sectionIds.length) {
        const validSections = await prisma.section.findMany({
          where: {
            id: {
              in: sectionIds,
            },
            classLevel: {
              institutionId,
            },
          },
          select: {
            id: true,
          },
        });

        if (validSections.length !== sectionIds.length) {
          throw fail("One or more selected sections are invalid.");
        }
      }

      // Validate selected departments.
      if (departmentIds.length) {
        const validDepartments = await prisma.department.findMany({
          where: {
            id: {
              in: departmentIds,
            },
            institutionId,
          },
          select: {
            id: true,
          },
        });

        if (validDepartments.length !== departmentIds.length) {
          throw fail("One or more selected departments are invalid.");
        }
      }

      const updated = await prisma.sponsorshipCourse.update({
        where: {
          id: sponsorshipCourse.id,
        },
        data: {
          eligibleSectionIds: sectionIds,
          eligibleDepartmentIds: departmentIds,
          teachersEnabled,
        },
      });

      res.json({
        message: "Course audience updated successfully.",
        sponsorshipCourse: updated,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
