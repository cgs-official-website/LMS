import { prisma } from "../../config/database.js";
import { generateRevisionQuestions } from "./revision-ai.service.js";

const DAILY_LIMIT = 3;

const httpError = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const INTERVALS = {
  1: 1,
  2: 3,
  3: 7,
  4: 21,
};

async function getStudent(userId) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      sectionId: true,
    },
  });

  if (!student) {
    throw httpError("Student profile not found.", 404);
  }

  return student;
}

function startOfDay(date = new Date()) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function endOfDay(date = new Date()) {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

// Called whenever a student completes a lesson.
// Creates four revision tasks without duplicating existing tasks.
export async function scheduleLessonRevisions(studentId, lessonId, completedAt) {
  const tasks = Object.entries(INTERVALS).map(([stage, days]) => {
    const dueAt = new Date(completedAt);
    dueAt.setDate(dueAt.getDate() + days);

    return {
      studentId,
      lessonId,
      stage: Number(stage),
      dueAt,
    };
  });

  await prisma.revisionTask.createMany({
    data: tasks,
    skipDuplicates: true,
  });
}

function hideAnswers(questions) {
  return questions.map((question, index) => ({
    id: String(index + 1),
    question: question.question,
    options: question.options,
  }));
}

async function getOrGenerateQuestions(task) {
  if (Array.isArray(task.questions) && task.questions.length === 5) {
    return task.questions;
  }

  const questions = await generateRevisionQuestions(task.lesson);

  await prisma.revisionTask.update({
    where: { id: task.id },
    data: {
      questions,
      generatedAt: new Date(),
    },
  });

  return questions;
}

// Student revision dashboard.
export async function getStudentRevisionTasks(userId) {
  const student = await getStudent(userId);

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const tasks = await prisma.revisionTask.findMany({
    where: {
      studentId: student.id,
      status: "PENDING",
      dueAt: { lte: now },
    },
    include: {
      lesson: {
        include: {
          teaching: {
            include: {
              subject: {
                select: { name: true },
              },
            },
          },
        },
      },
    },
    orderBy: [
      { dueAt: "asc" },
      { stage: "asc" },
    ],
  });

  const completedToday = await prisma.revisionAttempt.count({
    where: {
      task: {
        studentId: student.id,
      },
      submittedAt: {
        gte: todayStart,
        lte: todayEnd,
      },
    },
  });

  const remainingToday = Math.max(0, DAILY_LIMIT - completedToday);

  // Notify the student about due tasks, but only once per task.
  

  const visibleTasks = tasks.slice(0, remainingToday);

  const pendingTasks = visibleTasks.map((task) => ({
    id: task.id,
    lessonId: task.lessonId,
    lessonTitle: task.lesson.title,
    chapter: task.lesson.chapter,
    subject: task.lesson.teaching.subject.name,
    stage: task.stage,
    dueAt: task.dueAt,
    score: task.score,
  }));

  const completed = await prisma.revisionTask.findMany({
    where: {
      studentId: student.id,
      status: "COMPLETED",
    },
    include: {
      lesson: {
        select: {
          title: true,
          chapter: true,
        },
      },
    },
    orderBy: {
      completedAt: "desc",
    },
    take: 20,
  });

  const totalPending = tasks.length;
  const deferredToday = Math.max(0, totalPending - visibleTasks.length);

  return {
    summary: {
      dueToday: totalPending,
      completedToday,
      remainingToday,
      deferredToday,
      completedTotal: await prisma.revisionTask.count({
        where: {
          studentId: student.id,
          status: "COMPLETED",
        },
      }),
    },
    tasks: pendingTasks,
    completed: completed.map((task) => ({
      id: task.id,
      lessonTitle: task.lesson.title,
      chapter: task.lesson.chapter,
      stage: task.stage,
      score: task.score,
      completedAt: task.completedAt,
    })),
  };
}

// Get one quiz.
export async function getRevisionQuiz(userId, taskId) {
  const student = await getStudent(userId);

  const task = await prisma.revisionTask.findFirst({
    where: {
      id: taskId,
      studentId: student.id,
      status: "PENDING",
      dueAt: { lte: new Date() },
    },
    include: {
      lesson: true,
    },
  });

  if (!task) {
    throw httpError("Revision task not found or not yet due.", 404);
  }

  const questions = await getOrGenerateQuestions(task);

  return {
    id: task.id,
    lessonTitle: task.lesson.title,
    chapter: task.lesson.chapter,
    stage: task.stage,
    questions: hideAnswers(questions),
  };
}

// Submit revision quiz.
export async function submitRevisionQuiz(userId, taskId, answers) {
  const student = await getStudent(userId);

  if (!Array.isArray(answers)) {
    throw httpError("Answers must be provided.");
  }

  const task = await prisma.revisionTask.findFirst({
    where: {
      id: taskId,
      studentId: student.id,
      status: "PENDING",
      dueAt: { lte: new Date() },
    },
    include: {
      lesson: true,
    },
  });

  if (!task) {
    throw httpError("Revision task not found or already completed.", 404);
  }

  const questions = await getOrGenerateQuestions(task);

  if (answers.length !== questions.length) {
    throw httpError("Please answer all revision questions.");
  }

  const answerMap = new Map();

  for (const item of answers) {
    const questionId = Number(item.questionId);
    const selectedIndex = Number(item.selectedIndex);

    if (
      !Number.isInteger(questionId) ||
      questionId < 1 ||
      questionId > questions.length ||
      !Number.isInteger(selectedIndex) ||
      selectedIndex < 0 ||
      selectedIndex > 3
    ) {
      throw httpError("Invalid answer submitted.");
    }

    answerMap.set(questionId, selectedIndex);
  }

  if (answerMap.size !== questions.length) {
    throw httpError("Please answer every question.");
  }

  let correctCount = 0;

  const review = questions.map((question, index) => {
    const selectedIndex = answerMap.get(index + 1);
    const correct = selectedIndex === question.correctIndex;

    if (correct) correctCount += 1;

    return {
      questionId: index + 1,
      question: question.question,
      options: question.options,
      selectedIndex,
      correctIndex: question.correctIndex,
      correct,
      explanation: question.explanation,
    };
  });

  const score = Math.round((correctCount / questions.length) * 100);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.revisionAttempt.create({
      data: {
        taskId,
        answers: review.map((item) => ({
          questionId: item.questionId,
          selectedIndex: item.selectedIndex,
        })),
        score,
        totalQuestions: questions.length,
        correctCount,
      },
    });

    await tx.revisionTask.update({
      where: { id: taskId },
      data: {
        status: "COMPLETED",
        score,
        completedAt: now,
      },
    });

    // Adjust the next revision based on performance.
    const nextStage = task.stage + 1;

    if (nextStage <= 4) {
      const nextTask = await tx.revisionTask.findFirst({
        where: {
          studentId: student.id,
          lessonId: task.lessonId,
          stage: nextStage,
          status: "PENDING",
        },
      });

      if (nextTask) {
        let adjustmentDays = 0;

        if (score < 50) {
          adjustmentDays = -2;
        } else if (score >= 90) {
          adjustmentDays = 2;
        }

        if (adjustmentDays !== 0) {
          const adjustedDate = new Date(nextTask.dueAt);
          adjustedDate.setDate(
            adjustedDate.getDate() + adjustmentDays
          );

          // Never schedule a future revision before tomorrow.
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);

          await tx.revisionTask.update({
            where: { id: nextTask.id },
            data: {
              dueAt:
                adjustedDate < tomorrow
                  ? tomorrow
                  : adjustedDate,
            },
          });
        }
      }
    }
  });

  return {
    score,
    correctCount,
    totalQuestions: questions.length,
    review,
    message:
      score >= 80
        ? "Excellent work! You remembered this lesson well."
        : score >= 50
        ? "Good effort. Keep revising to improve your memory."
        : "Keep practising. This topic needs another review.",
  };
}