import { Router } from "express";
import { prisma } from "../../config/database.js";
import { getInstitutionId } from "./institutions.service.js";

const router = Router();

const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const handle = (fn) => async (req, res, next) => {
  try {
    const institutionId = await getInstitutionId(req.user.id);
    res.json(await fn(req, institutionId));
  } catch (err) {
    next(err.code === "P2002" ? fail("This record already exists", 409) : err);
  }
};

const text = (value, label) => {
  if (!value?.trim()) throw fail(`${label} is required`);
  return value.trim();
};

// Confirms the record belongs to this admin's institution
async function owned(model, id, where) {
  if (!id) throw fail("Please select all fields");
  const row = await prisma[model].findFirst({ where: { id, ...where } });
  if (!row) throw fail("Record not found in your institution", 404);
  return row;
}

router.get("/academic", handle(async (req, institutionId) => {
  const [classes, subjects, teachers, assignments] = await Promise.all([
    prisma.classLevel.findMany({
      where: { institutionId },
      include: { sections: true },
      orderBy: { name: "asc" },
    }),
    prisma.subject.findMany({ where: { institutionId } }),
    prisma.teacherProfile.findMany({
      where: { institutionId },
      select: { id: true, user: { select: { name: true } } },
    }),
    prisma.teacherSubject.findMany({
      where: { section: { classLevel: { institutionId } } },
      include: {
        teacher: { select: { user: { select: { name: true } } } },
        subject: true,
        section: { include: { classLevel: true } },
      },
    }),
  ]);
  return { classes, subjects, teachers, assignments };
}));

router.post("/classes", handle((req, institutionId) =>
  prisma.classLevel.create({
    data: { name: text(req.body.name, "Class name"), institutionId },
  })
));

router.post("/sections", handle(async (req, institutionId) => {
  const { classLevelId, name } = req.body;
  await owned("classLevel", classLevelId, { institutionId });
  return prisma.section.create({
    data: { classLevelId, name: text(name, "Section name") },
  });
}));

router.post("/subjects", handle((req, institutionId) =>
  prisma.subject.create({
    data: {
      name: text(req.body.name, "Subject name"),
      code: text(req.body.code, "Subject code"),
      institutionId,
    },
  })
));

router.post("/class-teacher", handle(async (req, institutionId) => {
  const { sectionId, teacherId } = req.body;
  await owned("section", sectionId, { classLevel: { institutionId } });
  await owned("teacherProfile", teacherId, { institutionId });
  return prisma.section.update({
    where: { id: sectionId },
    data: { classTeacherId: teacherId },
  });
}));

router.post("/assignments", handle(async (req, institutionId) => {
  const { teacherId, subjectId, sectionId } = req.body;
  await owned("teacherProfile", teacherId, { institutionId });
  await owned("subject", subjectId, { institutionId });
  await owned("section", sectionId, { classLevel: { institutionId } });
  return prisma.teacherSubject.create({
    data: { teacherId, subjectId, sectionId },
  });
}));

export default router;