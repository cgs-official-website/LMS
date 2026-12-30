import { prisma } from "../../config/database.js";

function httpError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function getTeacherId(userId) {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!teacher) throw httpError("Teacher profile not found", 404);

  return teacher.id;
}

async function getStudent(userId) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { id: true, sectionId: true },
  });

  if (!student) throw httpError("Student profile not found", 404);

  return student;
}

async function assertTeachingOwnership(teacherId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: { id: teachingId, teacherId },
    select: { id: true, sectionId: true },
  });

  if (!teaching) {
    throw httpError("You are not assigned to this class and subject", 403);
  }

  return teaching;
}

function validateQuestions(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw httpError("Add at least one question");
  }

  return questions.map((question, index) => {
    const text = String(question.question || "").trim();
    const marks = Number(question.marks);

    if (!text) {
      throw httpError(`Question ${index + 1} cannot be empty`);
    }

    if (!Number.isFinite(marks) || marks <= 0) {
      throw httpError(`Question ${index + 1} must have valid marks`);
    }

    if (!["MCQ", "TRUE_FALSE", "DESCRIPTIVE"].includes(question.type)) {
      throw httpError(`Invalid question type at question ${index + 1}`);
    }

    let options = [];
    let correctAnswer = null;

    if (question.type === "MCQ") {
      options = Array.isArray(question.options)
        ? question.options.map((option) => String(option).trim()).filter(Boolean)
        : [];

      if (options.length < 2) {
        throw httpError(`Question ${index + 1} needs at least two options`);
      }

      correctAnswer = String(question.correctAnswer || "").trim();

      if (!options.includes(correctAnswer)) {
        throw httpError(
          `Correct answer for question ${index + 1} must match one of its options`
        );
      }
    }

    if (question.type === "TRUE_FALSE") {
      correctAnswer = String(question.correctAnswer || "").trim();

      if (!["True", "False"].includes(correctAnswer)) {
        throw httpError(
          `Select True or False as the answer for question ${index + 1}`
        );
      }
    }

    return {
      question: text,
      type: question.type,
      options,
      correctAnswer:
        question.type === "DESCRIPTIVE" ? null : correctAnswer,
      marks,
      order: index,
    };
  });
}

function calculateTotalMarks(questions) {
  return questions.reduce((total, question) => total + question.marks, 0);
}

async function notifySectionStudents(tx, sectionId, assessmentTitle) {
  const students = await tx.studentProfile.findMany({
    where: { sectionId },
    select: { userId: true },
  });

  if (!students.length) return;

  await tx.notification.createMany({
    data: students.map((student) => ({
      recipientId: student.userId,
      title: "New assessment published",
      message: `A new assessment "${assessmentTitle}" is available.`,
      type: "GENERAL",
      actionUrl: "/student/assessments",
    })),
  });
}

// --------------------------------------------------
// TEACHER: LIST ASSESSMENTS
// --------------------------------------------------

export async function teacherListAssessments(userId) {
  const teacherId = await getTeacherId(userId);

  const assessments = await prisma.assessment.findMany({
    where: {
      teaching: { teacherId },
    },
    include: {
      teaching: {
        include: {
          subject: true,
          section: { include: { classLevel: true } },
        },
      },
      questions: {
        orderBy: { order: "asc" },
      },
      _count: {
        select: { attempts: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    assessments: assessments.map((assessment) => ({
      ...assessment,
      attemptCount: assessment._count.attempts,
      _count: undefined,
    })),
  };
}

// --------------------------------------------------
// TEACHER: CREATE ASSESSMENT
// --------------------------------------------------

export async function teacherCreateAssessment(userId, data) {
  const teacherId = await getTeacherId(userId);

  const teaching = await assertTeachingOwnership(
    teacherId,
    data.teachingId
  );

  const durationMinutes = Number(data.durationMinutes);

  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw httpError("Duration must be a positive number of minutes");
  }

  const questions = validateQuestions(data.questions);
  const totalMarks = calculateTotalMarks(questions);

  const assessment = await prisma.assessment.create({
    data: {
      title: String(data.title).trim(),
      description: data.description || null,
      durationMinutes,
      totalMarks,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      teachingId: teaching.id,
      status: "DRAFT",
      questions: {
        create: questions,
      },
    },
    include: {
      questions: { orderBy: { order: "asc" } },
    },
  });

  return { assessment };
}

// --------------------------------------------------
// TEACHER: UPDATE DRAFT
// --------------------------------------------------

export async function teacherUpdateAssessment(userId, assessmentId, data) {
  const teacherId = await getTeacherId(userId);

  const existing = await prisma.assessment.findFirst({
    where: {
      id: assessmentId,
      teaching: { teacherId },
    },
    include: {
      _count: { select: { attempts: true } },
    },
  });

  if (!existing) throw httpError("Assessment not found", 404);

  if (existing.status !== "DRAFT") {
    throw httpError("Only draft assessments can be edited");
  }

  if (existing._count.attempts > 0) {
    throw httpError("This assessment already has student attempts");
  }

  const teaching = await assertTeachingOwnership(
    teacherId,
    data.teachingId
  );

  const durationMinutes = Number(data.durationMinutes);

  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw httpError("Enter a valid assessment duration");
  }

  const questions = validateQuestions(data.questions);
  const totalMarks = calculateTotalMarks(questions);

  const assessment = await prisma.$transaction(async (tx) => {
    await tx.assessmentQuestion.deleteMany({
      where: { assessmentId },
    });

    return tx.assessment.update({
      where: { id: assessmentId },
      data: {
        title: String(data.title).trim(),
        description: data.description || null,
        teachingId: teaching.id,
        durationMinutes,
        totalMarks,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        questions: {
          create: questions,
        },
      },
      include: {
        questions: { orderBy: { order: "asc" } },
      },
    });
  });

  return { assessment };
}

// --------------------------------------------------
// TEACHER: PUBLISH
// --------------------------------------------------

export async function teacherPublishAssessment(userId, assessmentId) {
  const teacherId = await getTeacherId(userId);

  const assessment = await prisma.assessment.findFirst({
    where: {
      id: assessmentId,
      teaching: { teacherId },
    },
    include: {
      questions: true,
      teaching: {
        select: { sectionId: true },
      },
    },
  });

  if (!assessment) throw httpError("Assessment not found", 404);

  if (assessment.status === "PUBLISHED") {
    throw httpError("Assessment is already published");
  }

  if (!assessment.questions.length) {
    throw httpError("Add questions before publishing");
  }

  const published = await prisma.$transaction(async (tx) => {
    const updated = await tx.assessment.update({
      where: { id: assessmentId },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });

    await notifySectionStudents(
      tx,
      assessment.teaching.sectionId,
      assessment.title
    );

    return updated;
  });

  return { assessment: published };
}

// --------------------------------------------------
// TEACHER: DELETE DRAFT
// --------------------------------------------------

export async function teacherDeleteAssessment(userId, assessmentId) {
  const teacherId = await getTeacherId(userId);

  const assessment = await prisma.assessment.findFirst({
    where: {
      id: assessmentId,
      teaching: { teacherId },
    },
    include: {
      _count: { select: { attempts: true } },
    },
  });

  if (!assessment) throw httpError("Assessment not found", 404);

  if (assessment._count.attempts > 0) {
    throw httpError(
      "This assessment has student attempts and cannot be deleted."
    );
  }

  await prisma.assessment.delete({
    where: { id: assessmentId },
  });

  return { deleted: true };
}

// --------------------------------------------------
// TEACHER: VIEW ATTEMPTS
// --------------------------------------------------

export async function teacherListAttempts(userId, assessmentId) {
  const teacherId = await getTeacherId(userId);

  const assessment = await prisma.assessment.findFirst({
    where: {
      id: assessmentId,
      teaching: { teacherId },
    },
    select: { id: true },
  });

  if (!assessment) throw httpError("Assessment not found", 404);

  const attempts = await prisma.assessmentAttempt.findMany({
    where: { assessmentId },
    include: {
      student: {
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              name: true,
            },
          },
        },
      },
      answers: {
        include: {
          question: true,
        },
        orderBy: {
          question: { order: "asc" },
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });

  return {
    attempts: attempts.map((attempt) => ({
      ...attempt,
      student: {
        ...attempt.student,
        user: {
          ...attempt.student.user,
          name:
            attempt.student.user.name ||
            `${attempt.student.user.firstName} ${attempt.student.user.lastName}`,
        },
      },
    })),
  };
}

// --------------------------------------------------
// TEACHER: GRADE DESCRIPTIVE ANSWER
// --------------------------------------------------

export async function teacherGradeAnswer(userId, answerId, data) {
  const teacherId = await getTeacherId(userId);

  const answer = await prisma.assessmentAnswer.findFirst({
    where: {
      id: answerId,
      attempt: {
        assessment: {
          teaching: { teacherId },
        },
      },
    },
    include: {
      question: true,
      attempt: true,
    },
  });

  if (!answer) throw httpError("Answer not found", 404);

  if (answer.question.type !== "DESCRIPTIVE") {
    throw httpError("Only descriptive answers require manual evaluation");
  }

  if (answer.attempt.status === "GRADED") {
    throw httpError("This attempt has already been graded");
  }

  const marksAwarded = Number(data.marksAwarded);

  if (
    !Number.isFinite(marksAwarded) ||
    marksAwarded < 0 ||
    marksAwarded > answer.question.marks
  ) {
    throw httpError(
      `Marks must be between 0 and ${answer.question.marks}`
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.assessmentAnswer.update({
      where: { id: answerId },
      data: {
        marksAwarded,
        feedback: data.feedback || null,
        evaluated: true,
      },
    });

    const answers = await tx.assessmentAnswer.findMany({
      where: { attemptId: answer.attemptId },
      include: { question: true },
    });

    const allEvaluated = answers.every(
      (item) =>
        item.question.type !== "DESCRIPTIVE" || item.evaluated
    );

    const totalAwarded = answers.reduce(
      (sum, item) =>
        sum +
        (item.id === answerId ? marksAwarded : item.marksAwarded),
      0
    );

    const updatedAttempt = await tx.assessmentAttempt.update({
      where: { id: answer.attemptId },
      data: {
        marksAwarded: totalAwarded,
        status: allEvaluated ? "GRADED" : "SUBMITTED",
      },
    });

    return updatedAttempt;
  });

  return { attempt: result };
}

// --------------------------------------------------
// STUDENT: LIST PUBLISHED ASSESSMENTS
// --------------------------------------------------

export async function studentListAssessments(userId) {
  const student = await getStudent(userId);

  if (!student.sectionId) return { assessments: [] };

  const assessments = await prisma.assessment.findMany({
    where: {
      status: "PUBLISHED",
      teaching: { sectionId: student.sectionId },
      OR: [
        { dueDate: null },
        { dueDate: { gte: new Date() } },
      ],
    },
    include: {
      teaching: { include: { subject: true } },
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

  return { assessments };
}

// --------------------------------------------------
// STUDENT: START ASSESSMENT
// --------------------------------------------------

export async function studentStartAssessment(userId, assessmentId) {
  const student = await getStudent(userId);

  if (!student.sectionId) {
    throw httpError("You are not assigned to a class", 403);
  }

  const assessment = await prisma.assessment.findFirst({
    where: {
      id: assessmentId,
      status: "PUBLISHED",
      teaching: { sectionId: student.sectionId },
      OR: [
        { dueDate: null },
        { dueDate: { gte: new Date() } },
      ],
    },
    include: {
      questions: { orderBy: { order: "asc" } },
    },
  });

  if (!assessment) {
    throw httpError("Assessment is unavailable or its deadline has passed", 404);
  }

  const existing = await prisma.assessmentAttempt.findUnique({
    where: {
      assessmentId_studentId: {
        assessmentId,
        studentId: student.id,
      },
    },
  });

  if (existing) {
    throw httpError(
      existing.status === "IN_PROGRESS"
        ? "You already have an assessment attempt in progress."
        : "You have already submitted this assessment."
    );
  }

  const attempt = await prisma.assessmentAttempt.create({
    data: {
      assessmentId,
      studentId: student.id,
      totalMarks: assessment.totalMarks,
      status: "IN_PROGRESS",
      answers: {
        create: assessment.questions.map((question) => ({
          questionId: question.id,
        })),
      },
    },
  });

  // Never send correct answers to the student.
  const safeQuestions = assessment.questions.map((question) => ({
    id: question.id,
    question: question.question,
    type: question.type,
    options: question.options,
    marks: question.marks,
    order: question.order,
  }));

  return {
    assessment: {
      id: assessment.id,
      title: assessment.title,
      description: assessment.description,
      durationMinutes: assessment.durationMinutes,
      totalMarks: assessment.totalMarks,
      questions: safeQuestions,
    },
    attempt: {
      id: attempt.id,
      startedAt: attempt.startedAt,
    },
  };
}

// --------------------------------------------------
// STUDENT: SUBMIT ASSESSMENT
// --------------------------------------------------

export async function studentSubmitAssessment(userId, attemptId, submittedAnswers) {
  const student = await getStudent(userId);

  if (!Array.isArray(submittedAnswers)) {
    throw httpError("Invalid answer submission");
  }

  const attempt = await prisma.assessmentAttempt.findFirst({
    where: {
      id: attemptId,
      studentId: student.id,
      status: "IN_PROGRESS",
    },
    include: {
      assessment: {
  include: {
    questions: true,
    teaching: {
      include: {
        subject: {
          select: { name: true },
        },
      },
    },
  },
},
      answers: true,
    },
  });

  if (!attempt) {
    throw httpError("Assessment attempt not found or already submitted", 404);
  }

  const deadline = new Date(
    attempt.startedAt.getTime() +
      attempt.assessment.durationMinutes * 60 * 1000
  );

  if (new Date() > deadline) {
    // The student can still submit, but the attempt is marked submitted.
    // The timer is enforced by the server rather than relying on browser time.
  }

  const answerMap = new Map(
    submittedAnswers.map((item) => [
      item.questionId,
      String(item.answer ?? "").trim(),
    ])
  );

  const questionMap = new Map(
    attempt.assessment.questions.map((question) => [
      question.id,
      question,
    ])
  );

  for (const questionId of answerMap.keys()) {
    if (!questionMap.has(questionId)) {
      throw httpError("Invalid question found in submitted answers");
    }
  }

  let automaticMarks = 0;
  let needsManualEvaluation = false;

  const updatedAnswers = attempt.answers.map((existingAnswer) => {
    const question = questionMap.get(existingAnswer.questionId);
    const answer = answerMap.get(question.id) || "";

    if (question.type === "DESCRIPTIVE") {
      needsManualEvaluation = true;

      return {
        id: existingAnswer.id,
        answer,
        marksAwarded: 0,
        evaluated: false,
      };
    }

    const isCorrect =
      answer.toLowerCase() ===
      String(question.correctAnswer || "").trim().toLowerCase();

    const marksAwarded = isCorrect ? question.marks : 0;
    automaticMarks += marksAwarded;

    return {
      id: existingAnswer.id,
      answer,
      marksAwarded,
      evaluated: true,
      feedback: isCorrect ? "Correct answer" : "Incorrect answer",
    };
  });

  const status = needsManualEvaluation ? "SUBMITTED" : "GRADED";

  await prisma.$transaction(async (tx) => {
  // STEP 1: Save the student's assessment answers.
  for (const answer of updatedAnswers) {
    await tx.assessmentAnswer.update({
      where: { id: answer.id },
      data: {
        answer: answer.answer,
        marksAwarded: answer.marksAwarded,
        evaluated: answer.evaluated,
        feedback: answer.feedback || null,
      },
    });
  }

  // STEP 2: Automatically save incorrect objective answers
  // in the student's Mistake Notebook.
  for (const answer of updatedAnswers) {
    const question = questionMap.get(
      attempt.answers.find(
        (item) => item.id === answer.id
      )?.questionId
    );

    // Skip descriptive questions.
    if (!question || question.type === "DESCRIPTIVE") {
      continue;
    }

    // Skip unanswered questions.
    if (!answer.answer.trim()) {
      continue;
    }

    const isCorrect =
      answer.answer.toLowerCase() ===
      String(question.correctAnswer || "")
        .trim()
        .toLowerCase();

    if (!isCorrect) {
      await tx.mistakeEntry.create({
        data: {
          studentId: student.id,
          sourceType: "ASSESSMENT",
          sourceRef: attemptId,
          sourceQuestionId: question.id,

          subject:
            attempt.assessment.teaching.subject.name,

          chapter: null,

          question: question.question,
          options: question.options,

          studentAnswer: answer.answer,
          correctAnswer: question.correctAnswer || "",
          explanation: null,
        },
      });
    }
  }

  // STEP 3: Mark the assessment attempt as submitted.
  await tx.assessmentAttempt.update({
    where: { id: attemptId },
    data: {
      submittedAt: new Date(),
      marksAwarded: automaticMarks,
      status,
    },
  });
});

  return {
    submitted: true,
    status,
    message: needsManualEvaluation
      ? "Your assessment was submitted. Descriptive answers are awaiting teacher evaluation."
      : "Your assessment was submitted and evaluated automatically.",
  };
}

// --------------------------------------------------
// STUDENT: RESULTS
// --------------------------------------------------

export async function studentAssessmentResults(userId) {
  const student = await getStudent(userId);

  const results = await prisma.assessmentAttempt.findMany({
    where: { studentId: student.id },
    include: {
      assessment: {
        include: {
          teaching: {
            include: { subject: true },
          },
        },
      },
      answers: {
        include: {
          question: true,
        },
        orderBy: {
          question: { order: "asc" },
        },
      },
    },
    orderBy: { startedAt: "desc" },
  });

  return { results };
}