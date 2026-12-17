import { prisma } from "../../config/database.js";

function httpError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function getTeacher(userId) {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
  });

  if (!teacher) {
    throw httpError("Teacher profile not found.", 404);
  }

  return teacher;
}

// List attempts belonging to this teacher's assessments.
export async function listAssessmentAttempts(userId, assessmentId) {
  const teacher = await getTeacher(userId);

  const assessment = await prisma.assessment.findFirst({
    where: {
      id: assessmentId,
      teaching: { teacherId: teacher.id },
    },
  });

  if (!assessment) {
    throw httpError("Assessment not found.", 404);
  }

  return prisma.assessmentAttempt.findMany({
    where: { assessmentId },
    include: {
      student: {
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      answers: {
        include: {
          question: true,
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });
}

// Evaluate a descriptive answer.
export async function gradeDescriptiveAnswer(
  userId,
  answerId,
  marksAwarded,
  feedback
) {
  const teacher = await getTeacher(userId);

  const answer = await prisma.assessmentAnswer.findFirst({
    where: {
      id: answerId,
      question: {
        assessment: {
          teaching: {
            teacherId: teacher.id,
          },
        },
      },
    },
    include: {
      attempt: true,
      question: true,
    },
  });

  if (!answer) {
    throw httpError("Answer not found.", 404);
  }

  if (answer.question.type !== "DESCRIPTIVE") {
    throw httpError("Only descriptive answers require manual grading.");
  }

  if (
    !Number.isFinite(Number(marksAwarded)) ||
    Number(marksAwarded) < 0 ||
    Number(marksAwarded) > answer.question.marks
  ) {
    throw httpError("Marks must be between zero and the question maximum.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.assessmentAnswer.update({
      where: { id: answerId },
      data: {
        marksAwarded: Number(marksAwarded),
        feedback: feedback || null,
        evaluated: true,
      },
    });

    const answers = await tx.assessmentAnswer.findMany({
      where: { attemptId: answer.attemptId },
    });

    const total = answers.reduce(
      (sum, item) =>
        sum + (item.id === answerId ? Number(marksAwarded) : item.marksAwarded),
      0
    );

    const allEvaluated = answers.every((item) => item.evaluated);

    return tx.assessmentAttempt.update({
      where: { id: answer.attemptId },
      data: {
        marksAwarded: total,
        status: allEvaluated ? "GRADED" : "SUBMITTED",
      },
    });
  });
}