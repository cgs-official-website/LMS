import { prisma } from "../../config/database.js";

const httpError = (message, status) =>
  Object.assign(new Error(message), { status });

// A teacher can only use classes they teach.
async function getClass(userId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: { id: teachingId, teacher: { userId } },
    select: { sectionId: true, subject: { select: { name: true } } },
  });
  if (!teaching) throw httpError("Class not found", 404);
  return teaching;
}

export async function listAnnouncements(req, res, next) {
  try {
    const { teachingId } = req.params;
    await getClass(req.user.id, teachingId);

    const items = await prisma.announcement.findMany({
      where: { teachingId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.json(items);
  } catch (err) {
    next(err);
  }
}

export async function createAnnouncement(req, res, next) {
  try {
    const { teachingId } = req.params;
    const title = String(req.body?.title || "").trim();
    const message = String(req.body?.message || "").trim();

    if (!title || title.length > 120) {
      throw httpError("Title is required (maximum 120 characters)", 400);
    }
    if (!message || message.length > 2000) {
      throw httpError("Message is required (maximum 2000 characters)", 400);
    }

    const { sectionId, subject } = await getClass(req.user.id, teachingId);

    const students = await prisma.studentProfile.findMany({
      where: { sectionId },
      select: { userId: true },
    });

    // Save the announcement and notify students together, or neither.
    const announcement = await prisma.$transaction(async (tx) => {
      const created = await tx.announcement.create({
        data: { title, message, teachingId },
      });

      if (students.length > 0) {
        await tx.notification.createMany({
          data: students.map((s) => ({
            recipientId: s.userId,
            title: `${subject.name}: ${title}`,
            message,
            type: "ANNOUNCEMENT",
          })),
        });
      }
      return created;
    });

    res.status(201).json({ ...announcement, notified: students.length });
  } catch (err) {
    next(err);
  }
}

// Deleting removes it from the teacher's history only.
// Notifications already sent to students are not recalled.
export async function deleteAnnouncement(req, res, next) {
  try {
    const result = await prisma.announcement.deleteMany({
      where: {
        id: req.params.id,
        teaching: { teacher: { userId: req.user.id } },
      },
    });
    if (result.count === 0) throw httpError("Announcement not found", 404);
    res.json({ message: "Announcement deleted" });
  } catch (err) {
    next(err);
  }
}