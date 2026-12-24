import { prisma } from "../../config/database.js";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const httpError = (message, status) =>
  Object.assign(new Error(message), { status });

export async function listTimetable(req, res, next) {
  try {
    const entries = await prisma.timetableEntry.findMany({
      where: { teaching: { teacher: { userId: req.user.id } } },
      include: {
        teaching: {
          include: { subject: true, section: { include: { classLevel: true } } },
        },
      },
      orderBy: { startTime: "asc" },
    });

    res.json(
      entries.map((e) => ({
        id: e.id,
        day: e.dayOfWeek,
        startTime: e.startTime,
        endTime: e.endTime,
        room: e.room,
        subject: e.teaching.subject.name,
        className: `${e.teaching.section.classLevel.name} ${e.teaching.section.name}`,
      }))
    );
  } catch (err) {
    next(err);
  }
}

export async function addPeriod(req, res, next) {
  try {
    const { teachingId, day, startTime, endTime, room } = req.body;

    if (!DAYS.includes(day) || !TIME.test(startTime) || !TIME.test(endTime) || startTime >= endTime) {
      throw httpError("Choose a day and a valid start and end time", 400);
    }

    const teaching = await prisma.teacherSubject.findFirst({
      where: { id: teachingId, teacher: { userId: req.user.id } },
    });
    if (!teaching) throw httpError("Class not found", 404);

    const clash = await prisma.timetableEntry.findFirst({
      where: {
        dayOfWeek: day,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
        teaching: {
          OR: [{ teacherId: teaching.teacherId }, { sectionId: teaching.sectionId }],
        },
      },
    });
    if (clash) throw httpError("This time clashes with another period", 409);

    const entry = await prisma.timetableEntry.create({
      data: { teachingId, dayOfWeek: day, startTime, endTime, room: room?.trim() || null },
    });
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
}

export async function deletePeriod(req, res, next) {
  try {
    const result = await prisma.timetableEntry.deleteMany({
      where: { id: req.params.id, teaching: { teacher: { userId: req.user.id } } },
    });
    if (!result.count) throw httpError("Period not found", 404);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}