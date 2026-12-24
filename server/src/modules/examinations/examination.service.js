import { prisma } from "../../config/database.js";

async function getTeacher(userId) {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
  });

  if (!teacher) {
    throw Object.assign(new Error("Teacher profile not found."), {
      status: 404,
    });
  }

  return teacher;
}

async function verifyTeaching(teacherId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: {
      id: teachingId,
      teacherId,
    },
  });

  if (!teaching) {
    throw Object.assign(
      new Error("You are not assigned to this subject or class."),
      { status: 403 }
    );
  }

  return teaching;
}

async function getOwnedAssessment(userId, assessmentId) {
  const teacher = await getTeacher(userId);

  const assessment = await prisma.assessment.findFirst({
    where: {
      id: assessmentId,
      teaching: {
        teacherId: teacher.id,
      },
    },
    include: {
      questions: {
        orderBy: { order: "asc" },
      },
      teaching: {
        include: {
          subject: true,
          section: true,
        },
      },
    },
  });

  if (!assessment) {
    throw Object.assign(new Error("Assessment not found."), {
      status: 404,
    });
  }

  return assessment;
}

function prepareQuestions(questions) {
  return questions.map((question, index) => ({
    question: question.question.trim(),
    type: question.type,
    options: question.type === "MCQ" ? question.options : [],
    correctAnswer: question.correctAnswer ?? null,
    marks: Number(question.marks),
    order: index,
  }));
}

// Create assessment
export async function createAssessment(userId, data) {
  const teacher = await getTeacher(userId);

  await verifyTeaching(teacher.id, data.teachingId);

  const questions = prepareQuestions(data.questions);

  const totalMarks = questions.reduce(
    (total, question) => total + question.marks,
    0
  );

  return prisma.assessment.create({
    data: {
      title: data.title.trim(),
      description: data.description || null,
      durationMinutes: Number(data.durationMinutes),
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      totalMarks,
      teachingId: data.teachingId,
      status: "DRAFT",
      questions: {
        create: questions,
      },
    },
    include: {
      questions: {
        orderBy: { order: "asc" },
      },
    },
  });
}

// List teacher assessments
export async function listAssessments(userId) {
  const teacher = await getTeacher(userId);

  return prisma.assessment.findMany({
    where: {
      teaching: {
        teacherId: teacher.id,
      },
    },
    include: {
      questions: {
        orderBy: { order: "asc" },
      },
      teaching: {
        include: {
          subject: true,
          section: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

// Get one assessment
export async function getAssessment(userId, assessmentId) {
  return getOwnedAssessment(userId, assessmentId);
}

// Update draft assessment
export async function updateAssessment(userId, assessmentId, data) {
  const assessment = await getOwnedAssessment(userId, assessmentId);

  if (assessment.status !== "DRAFT") {
    throw Object.assign(
      new Error("Only draft assessments can be edited."),
      { status: 400 }
    );
  }

  const updateData = {};

  if (data.title !== undefined) {
    updateData.title = data.title.trim();
  }

  if (data.description !== undefined) {
    updateData.description = data.description || null;
  }

  if (data.durationMinutes !== undefined) {
    updateData.durationMinutes = Number(data.durationMinutes);
  }

  if (data.dueDate !== undefined) {
    updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  }

  if (data.questions !== undefined) {
    const questions = prepareQuestions(data.questions);

    updateData.totalMarks = questions.reduce(
      (total, question) => total + question.marks,
      0
    );

    updateData.questions = {
      deleteMany: {},
      create: questions,
    };
  }

  return prisma.assessment.update({
    where: { id: assessmentId },
    data: updateData,
    include: {
      questions: {
        orderBy: { order: "asc" },
      },
    },
  });
}

// Delete draft assessment
export async function deleteAssessment(userId, assessmentId) {
  const assessment = await getOwnedAssessment(userId, assessmentId);

  if (assessment.status !== "DRAFT") {
    throw Object.assign(
      new Error("Only draft assessments can be deleted."),
      { status: 400 }
    );
  }

  await prisma.assessment.delete({
    where: { id: assessmentId },
  });

  return { message: "Assessment deleted successfully." };
}

// Publish assessment
export async function publishAssessment(userId, assessmentId) {
  const assessment = await getOwnedAssessment(userId, assessmentId);

  if (assessment.status !== "DRAFT") {
    throw Object.assign(
      new Error("This assessment is already published."),
      { status: 400 }
    );
  }

  if (assessment.questions.length === 0) {
    throw Object.assign(
      new Error("Add at least one question before publishing."),
      { status: 400 }
    );
  }

  return prisma.$transaction(async (tx) => {
    const published = await tx.assessment.update({
      where: { id: assessmentId },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
      include: {
        questions: {
          orderBy: { order: "asc" },
        },
      },
    });

    const students = await tx.studentProfile.findMany({
      where: {
        sectionId: assessment.teaching.sectionId,
      },
      select: {
        id: true,
        userId: true,
      },
    });

    if (students.length) {
      await tx.notification.createMany({
        data: students.map((student) => ({
          recipientId: student.userId,
          title: "New assessment published",
          message:
            `A new assessment "${assessment.title}" ` +
            `has been published for ${assessment.teaching.subject.name}.`,
          type: "GENERAL",
          actionUrl: "/student/assessments",
          dedupeKey: `assessment-published:${assessmentId}:${student.id}`,
        })),
        skipDuplicates: true,
      });
    }

    return published;
  });
}