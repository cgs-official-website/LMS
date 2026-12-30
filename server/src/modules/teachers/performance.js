import { prisma } from "../../config/database.js";
import {
  THRESHOLDS,
  evaluateStudent,
  sortByRisk,
  summarize,
  buildAlertMessage,
} from "./performance.logic.js";

const httpError = (message, status) =>
  Object.assign(new Error(message), { status });

// A teacher can only see classes they teach.
async function getClass(userId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: { id: teachingId, teacher: { userId } },
    select: { sectionId: true, subject: { select: { name: true } } },
  });
  if (!teaching) throw httpError("Class not found", 404);
  return teaching;
}

async function computeRows(userId, teachingId) {
  const { sectionId, subject } = await getClass(userId, teachingId);
  const now = new Date();

  const [students, assignments, assessments] = await Promise.all([
    prisma.studentProfile.findMany({
      where: { sectionId },
      include: {
        user: { select: { firstName: true, lastName: true } },
        attendance: { where: { teachingId } },
      },
      orderBy: { rollNumber: "asc" },
    }),
    prisma.assignment.findMany({
      where: { teachingId },
      include: { submissions: true },
    }),
    prisma.assessment.findMany({
      where: { teachingId },
      include: { attempts: { where: { status: "GRADED" } } },
    }),
  ]);

  const rows = sortByRisk(
    students.map((s) => evaluateStudent(s, assignments, assessments, now))
  );

  return { rows, subjectName: subject.name };
}

export async function buildPerformance(userId, teachingId) {
  const { rows } = await computeRows(userId, teachingId);
  return {
    thresholds: THRESHOLDS,
    summary: summarize(rows),
    students: rows.map(({ userId: _internal, ...visible }) => visible),
  };
}

// Sends a notification to at-risk students (all of them, or only the chosen ones).
// Risk is recalculated here, so the browser cannot force an alert for a student who is fine.
export async function notifyAtRisk(userId, teachingId, studentIds = []) {
  const { rows, subjectName } = await computeRows(userId, teachingId);

  const targets = rows.filter(
    (r) =>
      r.risk !== "LOW" && (studentIds.length === 0 || studentIds.includes(r.studentId))
  );
  if (targets.length === 0) throw httpError("No at-risk students to notify", 400);

  // Do not repeat the same alert to the same student within 24 hours.
  const title = `Progress alert: ${subjectName}`;
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recent = await prisma.notification.findMany({
    where: {
      title,
      recipientId: { in: targets.map((t) => t.userId) },
      createdAt: { gte: since },
    },
    select: { recipientId: true },
  });
  const alreadyAlerted = new Set(recent.map((n) => n.recipientId));
  const toSend = targets.filter((t) => !alreadyAlerted.has(t.userId));

  if (toSend.length > 0) {
    await prisma.notification.createMany({
      data: toSend.map((t) => ({
        recipientId: t.userId,
        title,
        message: buildAlertMessage(subjectName, t.flags),
        type: "GENERAL",
      })),
    });
  }

  return { sent: toSend.length, skipped: targets.length - toSend.length };
}

export function performanceController(req, res, next) {
  buildPerformance(req.user.id, req.params.teachingId)
    .then((data) => res.json(data))
    .catch(next);
}

export function notifyController(req, res, next) {
  const ids = req.body?.studentIds;
  const studentIds = Array.isArray(ids) ? ids.filter((i) => typeof i === "string") : [];

  notifyAtRisk(req.user.id, req.params.teachingId, studentIds)
    .then((result) => res.json(result))
    .catch(next);
}
