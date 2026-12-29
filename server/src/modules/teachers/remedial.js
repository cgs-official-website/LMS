import { prisma } from "../../config/database.js";
import { buildGradebook } from "./gradebook.js";

const httpError = (message, status) =>
  Object.assign(new Error(message), { status });

export async function getRemedial(req, res, next) {
  try {
    const { teachingId } = req.params;
    const rows = await buildGradebook(req.user.id, teachingId); // also checks ownership
    const tasks = await prisma.remedialTask.findMany({
      where: { teachingId },
      orderBy: { createdAt: "desc" },
    });
    res.json(
      rows.map((r) => ({ ...r, tasks: tasks.filter((t) => t.studentId === r.studentId) }))
    );
  } catch (err) {
    next(err);
  }
}

export async function addRemedial(req, res, next) {
  try {
    const { teachingId } = req.params;
    const { studentId } = req.body;
    const task = req.body.task?.trim();
    if (!task) throw httpError("Enter a task", 400);

    const teaching = await prisma.teacherSubject.findFirst({
      where: { id: teachingId, teacher: { userId: req.user.id } },
    });
    if (!teaching) throw httpError("Class not found", 404);

    const student = await prisma.studentProfile.findFirst({
      where: { id: studentId, sectionId: teaching.sectionId },
    });
    if (!student) throw httpError("Student not found", 404);

    const [created] = await prisma.$transaction([
      prisma.remedialTask.create({ data: { teachingId, studentId, task } }),
      prisma.notification.create({
        data: { recipientId: student.userId, title: "Remedial task", message: task, type: "GENERAL" },
      }),
    ]);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

export async function completeRemedial(req, res, next) {
  try {
    const result = await prisma.remedialTask.updateMany({
      where: { id: req.params.id, teaching: { teacher: { userId: req.user.id } } },
      data: { completed: true },
    });
    if (!result.count) throw httpError("Task not found", 404);
    res.json({ completed: true });
  } catch (err) {
    next(err);
  }
}