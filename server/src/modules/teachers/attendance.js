import { prisma } from "../../config/database.js";

const httpError = (message, status) =>
  Object.assign(new Error(message), { status });

async function getClass(userId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: { id: teachingId, teacher: { userId } },
    select: { sectionId: true },
  });
  if (!teaching) throw httpError("Class not found", 404);
  return teaching;
}

function parseDate(value) {
  const date = new Date(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "") || Number.isNaN(date.getTime())) {
    throw httpError("Choose a valid date", 400);
  }
  return date;
}

export async function getAttendance(req, res, next) {
  try {
    const { teachingId } = req.params;
    const { sectionId } = await getClass(req.user.id, teachingId);
    const date = parseDate(req.query.date);

    const students = await prisma.studentProfile.findMany({
      where: { sectionId },
      include: {
        user: { select: { firstName: true, lastName: true } },
        attendance: { where: { teachingId } },
      },
      orderBy: { rollNumber: "asc" },
    });

    res.json(
      students.map((s) => {
        const today = s.attendance.find((a) => a.date.getTime() === date.getTime());
        const attended = s.attendance.filter((a) => a.present).length;
        return {
          studentId: s.id,
          rollNumber: s.rollNumber,
          name: `${s.user.firstName} ${s.user.lastName}`,
          present: today ? today.present : null,
          percentage: s.attendance.length
            ? Math.round((attended / s.attendance.length) * 100)
            : null,
        };
      })
    );
  } catch (err) {
    next(err);
  }
}

export async function saveAttendance(req, res, next) {
  try {
    const { teachingId } = req.params;
    const { sectionId } = await getClass(req.user.id, teachingId);
    const date = parseDate(req.body.date);
    const records = Array.isArray(req.body.records) ? req.body.records : [];

    const students = await prisma.studentProfile.findMany({
      where: { sectionId },
      select: { id: true },
    });
    const allowed = new Set(students.map((s) => s.id));

    if (
      !records.length ||
      records.some((r) => !allowed.has(r.studentId) || typeof r.present !== "boolean")
    ) {
      throw httpError("Mark every student as Present or Absent", 400);
    }

    await prisma.$transaction(
      records.map(({ studentId, present }) =>
        prisma.attendance.upsert({
          where: { studentId_teachingId_date: { studentId, teachingId, date } },
          update: { present },
          create: { studentId, teachingId, date, present },
        })
      )
    );

    res.json({ saved: records.length });
  } catch (err) {
    next(err);
  }
}