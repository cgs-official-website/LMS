import { prisma } from "../../config/database.js";

const httpError = (message, status = 400) =>
  Object.assign(new Error(message), { status });

async function getStudent(userId) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!student) {
    throw httpError("Student profile not found.", 404);
  }

  return student;
}

export async function getMistakes(userId, filters = {}) {
  const student = await getStudent(userId);

  const where = {
    studentId: student.id,
  };

  if (filters.subject) {
    where.subject = filters.subject;
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.status === "MASTERED") {
    where.isMastered = true;
  } else if (filters.status === "PENDING") {
    where.isMastered = false;
  }

  if (filters.search) {
    where.OR = [
      {
        question: {
          contains: filters.search,
          mode: "insensitive",
        },
      },
      {
        chapter: {
          contains: filters.search,
          mode: "insensitive",
        },
      },
      {
        subject: {
          contains: filters.search,
          mode: "insensitive",
        },
      },
    ];
  }

  const mistakes = await prisma.mistakeEntry.findMany({
    where,
    orderBy: {
      updatedAt: "desc",
    },
  });

  const [
    total,
    mastered,
    pending,
    practiced,
  ] = await Promise.all([
    prisma.mistakeEntry.count({
      where: { studentId: student.id },
    }),

    prisma.mistakeEntry.count({
      where: {
        studentId: student.id,
        isMastered: true,
      },
    }),

    prisma.mistakeEntry.count({
      where: {
        studentId: student.id,
        isMastered: false,
      },
    }),

    prisma.mistakeEntry.count({
      where: {
        studentId: student.id,
        practiceAttempts: { gt: 0 },
      },
    }),
  ]);

  const subjects = await prisma.mistakeEntry.findMany({
    where: {
      studentId: student.id,
    },
    distinct: ["subject"],
    select: {
      subject: true,
    },
  });

  return {
    summary: {
      total,
      mastered,
      pending,
      practiced,
    },

    subjects: subjects
      .map((item) => item.subject)
      .filter(Boolean),

    mistakes: mistakes.map((item) => ({
      ...item,
      options: Array.isArray(item.options)
        ? item.options
        : [],
    })),
  };
}

export async function updateMistakeCategory(
  userId,
  mistakeId,
  category
) {
  const student = await getStudent(userId);

  const allowedCategories = [
    "UNCATEGORIZED",
    "DID_NOT_UNDERSTAND",
    "FORGOT_CONCEPT",
    "CARELESS_MISTAKE",
    "RAN_OUT_OF_TIME",
  ];

  if (!allowedCategories.includes(category)) {
    throw httpError("Invalid mistake category.");
  }

  const mistake = await prisma.mistakeEntry.findFirst({
    where: {
      id: mistakeId,
      studentId: student.id,
    },
  });

  if (!mistake) {
    throw httpError("Mistake not found.", 404);
  }

  return prisma.mistakeEntry.update({
    where: {
      id: mistakeId,
    },
    data: {
      category,
    },
  });
}

export async function practiceMistake(
  userId,
  mistakeId,
  selectedAnswer
) {
  const student = await getStudent(userId);

  if (
    selectedAnswer === undefined ||
    selectedAnswer === null ||
    !String(selectedAnswer).trim()
  ) {
    throw httpError("Please select an answer.");
  }

  const mistake = await prisma.mistakeEntry.findFirst({
    where: {
      id: mistakeId,
      studentId: student.id,
    },
  });

  if (!mistake) {
    throw httpError("Mistake not found.", 404);
  }

  const answer = String(selectedAnswer).trim();

  const correct =
    answer.toLowerCase() ===
    mistake.correctAnswer.trim().toLowerCase();

  const newStreak = correct
    ? mistake.masteryStreak + 1
    : 0;

  const isMastered = newStreak >= 3;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.mistakePracticeAttempt.create({
      data: {
        mistakeId,
        studentAnswer: answer,
        isCorrect: correct,
      },
    });

    return tx.mistakeEntry.update({
      where: {
        id: mistakeId,
      },
      data: {
        practiceAttempts: {
          increment: 1,
        },

        ...(correct
          ? {
              practiceCorrect: {
                increment: 1,
              },
            }
          : {}),

        masteryStreak: newStreak,
        isMastered,
      },
    });
  });

  return {
    correct,
    correctAnswer: mistake.correctAnswer,
    explanation: mistake.explanation,
    masteryStreak: updated.masteryStreak,
    isMastered: updated.isMastered,
    practiceAttempts: updated.practiceAttempts,
    message: isMastered
      ? "Excellent! You have mastered this question."
      : correct
      ? `Correct! ${3 - newStreak} more consecutive correct answers to master it.`
      : "Not quite right. Review the correct answer and try again.",
  };
}

export async function getMistakeDetails(userId, mistakeId) {
  const student = await getStudent(userId);

  const mistake = await prisma.mistakeEntry.findFirst({
    where: {
      id: mistakeId,
      studentId: student.id,
    },
    include: {
      practiceRecords: {
        orderBy: {
          attemptedAt: "desc",
        },
        take: 10,
      },
    },
  });

  if (!mistake) {
    throw httpError("Mistake not found.", 404);
  }

  return mistake;
}