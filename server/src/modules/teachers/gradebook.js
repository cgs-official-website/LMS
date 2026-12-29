import { prisma } from "../../config/database.js";

const httpError = (message, status) =>
  Object.assign(new Error(message), { status });

export async function buildGradebook(userId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: { id: teachingId, teacher: { userId } },
    select: { sectionId: true },
  });
  if (!teaching) throw httpError("Class not found", 404);

  const [students, assignments, assessments] = await Promise.all([
    prisma.studentProfile.findMany({
      where: { sectionId: teaching.sectionId },
      include: { user: { select: { firstName: true, lastName: true } } },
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

  return students.map((student) => {
    const a = { got: 0, max: 0 };
    const t = { got: 0, max: 0 };

    for (const item of assignments) {
      const s = item.submissions.find((x) => x.studentId === student.id);
      if (s && s.marksAwarded !== null) {
        a.got += s.marksAwarded;
        a.max += item.maxMarks;
      }
    }

    for (const item of assessments) {
      const s = item.attempts.find((x) => x.studentId === student.id);
      if (s) {
        t.got += s.marksAwarded;
        t.max += item.totalMarks;
      }
    }

    const max = a.max + t.max;

    return {
      studentId: student.id,
      rollNumber: student.rollNumber,
      name: `${student.user.firstName} ${student.user.lastName}`,
      assignments: a,
      assessments: t,
      percentage: max ? Math.round(((a.got + t.got) / max) * 1000) / 10 : null,
    };
  });
}

export function gradebookController(req, res, next) {
  buildGradebook(req.user.id, req.params.teachingId)
    .then((rows) => res.json(rows))
    .catch(next);
}