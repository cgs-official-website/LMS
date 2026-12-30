import { Router } from "express";
import { prisma } from "../../config/database.js";

const router = Router();
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : null);

router.get("/reports/learners", async (req, res, next) => {
  try {
    const admin = await prisma.institutionAdminProfile.findUnique({ where: { userId: req.user.id } });
    if (!admin) throw fail("Institution admin profile not found", 404);
    const institutionId = admin.institutionId;
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const mine = { student: { institutionId } };

    const [students, lessons, done, recent, attendance, scores] = await Promise.all([
      prisma.studentProfile.findMany({
        where: { institutionId, user: { isActive: true } },
        select: {
          id: true, userId: true, rollNumber: true, sectionId: true,
          user: { select: { name: true } },
          section: { select: { name: true, classLevel: { select: { name: true } } } },
        },
      }),
      prisma.lesson.findMany({
        where: { isPublished: true, teaching: { section: { classLevel: { institutionId } } } },
        select: { teaching: { select: { sectionId: true } } },
      }),
      prisma.lessonProgress.groupBy({ by: ["studentId"], where: mine, _count: true }),
      prisma.lessonProgress.groupBy({ by: ["studentId"], where: { ...mine, completedAt: { gte: since } }, _count: true }),
      prisma.attendance.groupBy({ by: ["studentId", "present"], where: mine, _count: true }),
      prisma.assessmentAttempt.groupBy({
        by: ["studentId"], where: { ...mine, status: "GRADED" },
        _sum: { marksAwarded: true, totalMarks: true },
      }),
    ]);

    const lessonsBySection = {};
    for (const l of lessons) {
      const id = l.teaching.sectionId;
      lessonsBySection[id] = (lessonsBySection[id] || 0) + 1;
    }
    const doneBy = Object.fromEntries(done.map((d) => [d.studentId, d._count]));
    const recentBy = Object.fromEntries(recent.map((d) => [d.studentId, d._count]));
    const scoreBy = Object.fromEntries(scores.map((s) => [s.studentId, s._sum]));
    const att = {};
    for (const a of attendance) {
      att[a.studentId] ||= { present: 0, total: 0 };
      att[a.studentId].total += a._count;
      if (a.present) att[a.studentId].present += a._count;
    }

    const certificates = await prisma.publicCourseCertificate.count({
      where: { userId: { in: students.map((s) => s.userId) } },
    });

    const rows = students.map((s) => {
      const lessonPct = pct(doneBy[s.id] || 0, lessonsBySection[s.sectionId] || 0);
      const attendancePct = att[s.id] ? pct(att[s.id].present, att[s.id].total) : null;
      const scorePct = scoreBy[s.id] ? pct(scoreBy[s.id].marksAwarded, scoreBy[s.id].totalMarks) : null;
      const inactive = (lessonsBySection[s.sectionId] || 0) > 0 && !recentBy[s.id];
      return {
        id: s.id,
        name: s.user.name,
        rollNumber: s.rollNumber,
        sectionId: s.sectionId,
        className: s.section ? `${s.section.classLevel.name} - ${s.section.name}` : "Not assigned",
        lessonPct, attendancePct, scorePct, inactive,
        needsAttention:
          inactive || (attendancePct !== null && attendancePct < 75) || (lessonPct !== null && lessonPct < 40),
      };
    });

    res.json({ rows, certificates });
  } catch (err) {
    next(err);
  }
});

export default router;