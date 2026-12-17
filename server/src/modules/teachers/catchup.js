import { prisma } from "../../config/database.js";

const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

const httpError = (message, status) =>
  Object.assign(new Error(message), { status });

async function checkClass(userId, teachingId) {
  const found = await prisma.teacherSubject.findFirst({
    where: { id: teachingId, teacher: { userId } },
  });
  if (!found) throw httpError("Class not found", 404);
}

function parseDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw httpError("Choose a valid date", 400);
  return date;
}

export async function getCatchUp(req, res, next) {
  try {
    const { teachingId } = req.params;
    await checkClass(req.user.id, teachingId);
    const date = parseDate(req.query.date);

    const [absent, periods, lessons] = await Promise.all([
      prisma.attendance.findMany({
        where: { teachingId, date, present: false },
        include: { student: { include: { user: true } } },
      }),
      prisma.timetableEntry.findMany({
        where: { teachingId, dayOfWeek: DAYS[date.getUTCDay()] },
        orderBy: { startTime: "asc" },
      }),
      prisma.lesson.findMany({
        where: { teachingId },
        select: { id: true, title: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    res.json({
      periods: periods.map((p) => `${p.startTime} - ${p.endTime}`),
      lessons,
      students: absent.map((a) => ({
        attendanceId: a.id,
        rollNumber: a.student.rollNumber,
        name: `${a.student.user.firstName} ${a.student.user.lastName}`,
        sent: Boolean(a.catchUpSentAt),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function sendCatchUp(req, res, next) {
  try {
    const { teachingId } = req.params;
    await checkClass(req.user.id, teachingId);
    const date = parseDate(req.body.date);
    const note = req.body.note?.trim();

    const lesson = req.body.lessonId
      ? await prisma.lesson.findFirst({ where: { id: req.body.lessonId, teachingId } })
      : null;
    if (!lesson && !note) throw httpError("Choose a lesson or write a note", 400);

    const absent = await prisma.attendance.findMany({
      where: { teachingId, date, present: false, catchUpSentAt: null },
      include: { student: true },
    });
    if (!absent.length) throw httpError("No students are waiting for catch-up", 400);

    const message = [
      `You were absent on ${req.body.date}.`,
      lesson && `Please read the lesson: ${lesson.title}.`,
      note,
    ].filter(Boolean).join(" ");

    await prisma.$transaction([
      prisma.notification.createMany({
        data: absent.map((a) => ({
          recipientId: a.student.userId,
          title: "Absent catch-up",
          message,
          type: "GENERAL",
        })),
      }),
      prisma.attendance.updateMany({
        where: { id: { in: absent.map((a) => a.id) } },
        data: { catchUpSentAt: new Date() },
      }),
    ]);

    res.json({ sent: absent.length });
  } catch (err) {
    next(err);
  }
}