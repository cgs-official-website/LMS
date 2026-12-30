
import { Router } from "express";
import { prisma } from "../../config/database.js";
import {
  assertStudentCreationWithinLimit,
  assertTeacherCreationWithinLimit,
} from "../superadmin/plans/subscriptionAccess.service.js";

// Mounted after authentication and Institution Admin authorization
const router = Router();

const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const text = (value, label) => {
  const clean = typeof value === "string" ? value.trim() : "";
  if (!clean) throw fail(`${label} is required`);
  return clean;
};

const handle = (fn) => async (req, res, next) => {
  try {
    const admin = await prisma.institutionAdminProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!admin) throw fail("Institution admin profile not found", 404);

    res.json((await fn(req, admin.institutionId)) ?? { ok: true });
  } catch (err) {
    next(
      err.code === "P2002"
        ? fail("This entry already exists", 409)
        : err
    );
  }
};

// Every ID from the browser must belong to the admin's institution
async function owned(model, where, label) {
  const row = await prisma[model].findFirst({ where });

  if (!row) {
    throw fail(`${label} not found in your institution`, 404);
  }

  return row;
}

const ownSection = (id, institutionId) =>
  owned(
    "section",
    {
      id: text(id, "Class"),
      classLevel: { institutionId },
    },
    "Class"
  );

const ownTeacher = (id, institutionId) =>
  owned(
    "teacherProfile",
    {
      id: text(id, "Teacher"),
      institutionId,
      isRemoved: false,
    },
    "Active teacher"
  );

// --------------------------------------------------
// SETUP DATA
// --------------------------------------------------

router.get(
  "/setup",
  handle(async (req, institutionId) => {
    const [sections, subjects, teachers] = await Promise.all([
      prisma.section.findMany({
        where: { classLevel: { institutionId } },
        include: {
          classLevel: true,
          teaching: {
            include: {
              subject: true,
              teacher: {
                include: {
                  user: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy: [
          { classLevel: { name: "asc" } },
          { name: "asc" },
        ],
      }),

      prisma.subject.findMany({
        where: { institutionId },
        orderBy: { name: "asc" },
      }),

      prisma.teacherProfile.findMany({
        where: {
          institutionId,
          isRemoved: false,
          user: { isActive: true },
        },
        include: {
          user: { select: { name: true } },
        },
      }),
    ]);

    return {
      sections: sections.map((s) => ({
        id: s.id,
        label: `${s.classLevel.name} - ${s.name}`,
        classTeacherId: s.classTeacherId,
        teaching: s.teaching.map((t) => ({
          id: t.id,
          subject: t.subject.name,
          teacher: t.teacher.user.name,
        })),
      })),

      subjects: subjects.map((s) => ({
        id: s.id,
        label: `${s.name} (${s.code})`,
      })),

      teachers: teachers.map((t) => ({
        id: t.id,
        label: t.user.name,
      })),
    };
  })
);

// --------------------------------------------------
// CLASSES
// --------------------------------------------------

router.post(
  "/classes",
  handle(async (req, institutionId) => {
    const name = text(req.body.className, "Class name");
    const section = text(req.body.sectionName, "Section");

    const level = await prisma.classLevel.upsert({
      where: {
        institutionId_name: {
          institutionId,
          name,
        },
      },
      update: {},
      create: {
        institutionId,
        name,
      },
    });

    await prisma.section.create({
      data: {
        classLevelId: level.id,
        name: section,
      },
    });
  })
);

// --------------------------------------------------
// SUBJECTS
// --------------------------------------------------

router.post(
  "/subjects",
  handle(async (req, institutionId) => {
    await prisma.subject.create({
      data: {
        institutionId,
        name: text(req.body.name, "Subject name"),
        code: text(req.body.code, "Subject code").toUpperCase(),
      },
    });
  })
);

// --------------------------------------------------
// CLASS TEACHER ASSIGNMENT
// --------------------------------------------------

router.put(
  "/sections/:id/class-teacher",
  handle(async (req, institutionId) => {
    const section = await ownSection(req.params.id, institutionId);
    const { teacherId } = req.body;

    if (teacherId) {
      await ownTeacher(teacherId, institutionId);
    }

    await prisma.section.update({
      where: { id: section.id },
      data: {
        classTeacherId: teacherId || null,
      },
    });
  })
);

// --------------------------------------------------
// SUBJECT TEACHER ASSIGNMENT
// --------------------------------------------------

router.post(
  "/assignments",
  handle(async (req, institutionId) => {
    const section = await ownSection(
      req.body.sectionId,
      institutionId
    );

    const teacher = await ownTeacher(
      req.body.teacherId,
      institutionId
    );

    const subject = await owned(
      "subject",
      {
        id: text(req.body.subjectId, "Subject"),
        institutionId,
      },
      "Subject"
    );

    await prisma.teacherSubject.create({
      data: {
        sectionId: section.id,
        teacherId: teacher.id,
        subjectId: subject.id,
      },
    });
  })
);

router.delete(
  "/assignments/:id",
  handle(async (req, institutionId) => {
    const row = await prisma.teacherSubject.findFirst({
      where: {
        id: req.params.id,
        teacher: { institutionId },
      },
      include: { _count: true },
    });

    if (!row) throw fail("Assignment not found", 404);

    // Existing teaching records must not be deleted.
    if (Object.values(row._count).some((n) => n > 0)) {
      throw fail(
        "This subject already has teaching records, so it cannot be removed",
        409
      );
    }

    await prisma.teacherSubject.delete({
      where: { id: row.id },
    });
  })
);

// --------------------------------------------------
// LIST REMOVED PEOPLE
// GET /people/removed
// --------------------------------------------------

router.get(
  "/people/removed",
  handle(async (req, institutionId) => {
    const [teachers, students] = await Promise.all([
      prisma.teacherProfile.findMany({
        where: {
          institutionId,
          isRemoved: true,
        },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              name: true,
              email: true,
              isActive: true,
            },
          },
        },
        // TeacherProfile has no updatedAt field.
        orderBy: { id: "desc" },
      }),

      prisma.studentProfile.findMany({
        where: {
          institutionId,
          isRemoved: true,
        },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              name: true,
              email: true,
              isActive: true,
            },
          },
          section: {
            include: {
              classLevel: true,
            },
          },
        },
        // StudentProfile has no updatedAt field.
        orderBy: { id: "desc" },
      }),
    ]);

    return {
      teachers: teachers.map((t) => ({
        teacherId: t.id,
        employeeCode: t.employeeCode,
        name: t.user.name,
        email: t.user.email,
        isActive: t.user.isActive,
        isRemoved: t.isRemoved,
      })),

      students: students.map((s) => ({
        studentId: s.id,
        rollNumber: s.rollNumber,
        name: s.user.name,
        email: s.user.email,
        isActive: s.user.isActive,
        isRemoved: s.isRemoved,
        section: s.section?.name || "",
        className: s.section?.classLevel?.name || "",
      })),
    };
  })
);

// --------------------------------------------------
// REMOVE / ARCHIVE A TEACHER OR STUDENT
// DELETE /people/teachers/:id
// DELETE /people/students/:id
// --------------------------------------------------

router.delete(
  "/people/:type/:id",
  handle(async (req, institutionId) => {
    const model = {
      teachers: "teacherProfile",
      students: "studentProfile",
    }[req.params.type];

    if (!model) {
      throw fail("Unknown user type", 404);
    }

    const person = await owned(
      model,
      {
        id: req.params.id,
        institutionId,
        isRemoved: false,
      },
      "Active person"
    );

    // Archive only the institution profile.
    // Do not delete or deactivate the global User account.
    await prisma[model].update({
      where: { id: person.id },
      data: { isRemoved: true },
    });

    return {
      ok: true,
      message: "Person removed from the institution successfully",
    };
  })
);

// --------------------------------------------------
// RESTORE AN ARCHIVED TEACHER OR STUDENT
// PATCH /people/teachers/:id/restore
// PATCH /people/students/:id/restore
// --------------------------------------------------

router.patch(
  "/people/:type/:id/restore",
  handle(async (req, institutionId) => {
    const model = {
      teachers: "teacherProfile",
      students: "studentProfile",
    }[req.params.type];

    if (!model) {
      throw fail("Unknown user type", 404);
    }

    const person = await owned(
      model,
      {
        id: req.params.id,
        institutionId,
        isRemoved: true,
      },
      "Archived person"
    );

    if (model === "teacherProfile") {
      await assertTeacherCreationWithinLimit({ institutionId, additionalCount: 1 });
    } else {
      await assertStudentCreationWithinLimit({ institutionId, additionalCount: 1 });
    }

    await prisma[model].update({
      where: { id: person.id },
      data: { isRemoved: false },
    });

    return {
      ok: true,
      message: "Person restored successfully",
    };
  })
);

// --------------------------------------------------
// UPDATE PERSON STATUS / STUDENT SECTION
// --------------------------------------------------

router.patch(
  "/people/:type/:id",
  handle(async (req, institutionId) => {
    const model = {
      teachers: "teacherProfile",
      students: "studentProfile",
    }[req.params.type];

    if (!model) {
      throw fail("Unknown user type", 404);
    }

    const person = await owned(
      model,
      {
        id: req.params.id,
        institutionId,
        isRemoved: false,
      },
      "Active person"
    );

    const { isActive, sectionId } = req.body;

    if (typeof isActive === "boolean") {
      await prisma.user.update({
        where: { id: person.userId },
        data: { isActive },
      });
    }

    if (
      model === "studentProfile" &&
      sectionId !== undefined
    ) {
      if (sectionId) {
        await ownSection(sectionId, institutionId);
      }

      await prisma.studentProfile.update({
        where: { id: person.id },
        data: {
          sectionId: sectionId || null,
        },
      });
    }

    return { ok: true };
  })
);

export default router;
