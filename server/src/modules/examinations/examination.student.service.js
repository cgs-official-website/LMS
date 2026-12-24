import { prisma } from "../../config/database.js";

function httpError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function getStudent(userId) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
  });

  if (!student) {
    throw httpError("Student profile not found.", 404);
  }

  return student;
}

// List published assessments for the student's section.
export async function studentListAssessments(userId) {
  const student = await getStudent(userId);

  if (!student.sectionId) return [];

  return prisma.assessment.findMany({
    where: {
      status: "PUBLISHED",
      teaching: {
        sectionId: student.sectionId,
      },
    },
    select: {
      id: true,
      title: true,
      description: true,
      durationMinutes: true,
      totalMarks: true,
      dueDate: true,
      publishedAt: true,
      teaching: {
        select: {
          subject: { select: { name: true } },
        },
      },
      attempts: {
        where: { studentId: student.id },
        select: {
          id: true,
          status: true,
          marksAwarded: true,
          submittedAt: true,
        },
      },
    },
    orderBy: { dueDate: "asc" },
  });
}

// Start an assessment.
export async function startAssessment(userId, assessmentId) {
  const student = await getStudent(userId);

  const assessment = await prisma.assessment.findFirst({
    where: {
      id: assessmentId,
      status: "PUBLISHED",
      teaching: {
        sectionId: student.sectionId,
      },
    },
    include: {
      questions: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          question: true,
          type: true,
          options: true,
          marks: true,
          order: true,
        },
      },
    },
  });

  if (!assessment) {
    throw httpError("Assessment not found.", 404);
  }

  if (assessment.dueDate && new Date() > assessment.dueDate) {
    throw httpError("Assessment deadline has passed.", 400);
  }

  const existing = await prisma.assessmentAttempt.findUnique({
    where: {
      assessmentId_studentId: {
        assessmentId,
        studentId: student.id,
      },
    },
    include: { answers: true },
  });

  if (existing) {
    if (existing.status !== "IN_PROGRESS") {
      throw httpError("You have already submitted this assessment.", 400);
    }

    return {
      attempt: existing,
      assessment,
    };
  }

  const attempt = await prisma.assessmentAttempt.create({
    data: {
      assessmentId,
      studentId: student.id,
      totalMarks: assessment.totalMarks,
    },
  });

  return { attempt, assessment };
}

// Submit answers and automatically evaluate objective questions.
export async function submitAssessment(userId, attemptId, answers) {
  const student = await getStudent(userId);

  if (!Array.isArray(answers)) {
    throw httpError("Answers must be an array.");
  }

  const attempt = await prisma.assessmentAttempt.findFirst({
    where: {
      id: attemptId,
      studentId: student.id,
    },
    include: {
      assessment: {
        include: { questions: true },
      },
      answers: true,
    },
  });

  if (!attempt) {
    throw httpError("Assessment attempt not found.", 404);
  }

  if (attempt.status !== "IN_PROGRESS") {
    throw httpError("Assessment has already been submitted.");
  }

  const questionMap = new Map(
    attempt.assessment.questions.map((q) => [q.id, q])
  );

  const submittedIds = new Set();

  const answerRecords = answers.map((item) => {
    const question = questionMap.get(item.questionId);

    if (!question) {
      throw httpError("Invalid question submitted.");
    }

    if (submittedIds.has(item.questionId)) {
      throw httpError("Duplicate question answer.");
    }

    submittedIds.add(item.questionId);

    const answer = String(item.answer ?? "").trim();

    let marksAwarded = 0;
    let evaluated = false;

    if (question.type === "MCQ" || question.type === "TRUE_FALSE") {
      evaluated = true;

      if (
        answer.toLowerCase() ===
        String(question.correctAnswer ?? "").trim().toLowerCase()
      ) {
        marksAwarded = question.marks;
      }
    }

    return {
      attemptId,
      questionId: question.id,
      answer,
      marksAwarded,
      evaluated,
    };
  });

  // Every question gets an answer record, including unanswered questions.
  for (const question of attempt.assessment.questions) {
    if (!submittedIds.has(question.id)) {
      answerRecords.push({
        attemptId,
        questionId: question.id,
        answer: null,
        marksAwarded: 0,
        evaluated: question.type !== "DESCRIPTIVE",
      });
    }
  }

  return prisma.$transaction(async (tx) => {
    await tx.assessmentAnswer.createMany({
      data: answerRecords,
    });

    const objectiveMarks = answerRecords.reduce(
      (sum, answer) => sum + answer.marksAwarded,
      0
    );

    const hasDescriptive = answerRecords.some(
      (answer) => !answer.evaluated
    );

    return tx.assessmentAttempt.update({
      where: { id: attemptId },
      data: {
        submittedAt: new Date(),
        marksAwarded: objectiveMarks,
        status: hasDescriptive ? "SUBMITTED" : "GRADED",
      },
      include: {
        answers: true,
      },
    });
  });
}

// Student results.
export async function studentGetResults(userId) {
  const student = await getStudent(userId);

  return prisma.assessmentAttempt.findMany({
    where: {
      studentId: student.id,
      status: { in: ["SUBMITTED", "GRADED"] },
    },
    include: {
      assessment: {
        select: {
          title: true,
          totalMarks: true,
          teaching: {
            select: {
              subject: { select: { name: true } },
            },
          },
        },
      },
      answers: {
        include: {
          question: {
            select: {
              question: true,
              type: true,
              marks: true,
              correctAnswer: true,
            },
          },
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });
}