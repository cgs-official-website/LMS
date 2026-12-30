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

function validateText(value, field, maxLength = 5000) {
  if (typeof value !== "string" || !value.trim()) {
    throw httpError(`${field} is required`);
  }

  if (value.trim().length > maxLength) {
    throw httpError(`${field} is too long`);
  }

  return value.trim();
}

function parseMarks(value) {
  if (value === undefined || value === null || value === "") {
    return 100;
  }

  const marks = Number(value);

  if (!Number.isFinite(marks) || marks <= 0) {
    throw httpError("Maximum marks must be greater than zero");
  }

  return marks;
}

function parseDueDate(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw httpError("Invalid assignment due date");
  }

  return date;
}

function getSubmissionStatus(submission, dueDate) {
  if (!submission) {
    return dueDate && new Date() > dueDate ? "OVERDUE" : "PENDING";
  }

  if (submission.gradedAt) return "GRADED";

  if (dueDate && submission.submittedAt > dueDate) {
    return "LATE";
  }

  return "SUBMITTED";
}

async function assertTeachingOwnership(teacherId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: {
      id: teachingId,
      teacherId,
    },
    select: {
      id: true,
      sectionId: true,
    },
  });

  if (!teaching) {
    throw httpError("Class or subject not assigned to you", 404);
  }

  return teaching;
}

// --------------------------------------------------
// TEACHER: LIST ASSIGNMENTS
// --------------------------------------------------

export async function teacherListAssignments(userId) {
  const teacherId = await getTeacherId(userId);

  const assignments = await prisma.assignment.findMany({
    where: {
      teaching: { teacherId },
    },
    include: {
      teaching: {
        include: {
          subject: true,
          section: {
            include: {
              classLevel: true,
            },
          },
        },
      },
      _count: {
        select: { submissions: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const result = await Promise.all(
    assignments.map(async (assignment) => {
      const totalStudents = await prisma.studentProfile.count({
        where: {
          sectionId: assignment.teaching.sectionId,
        },
      });

      const gradedCount = await prisma.submission.count({
        where: {
          assignmentId: assignment.id,
          gradedAt: { not: null },
        },
      });

      return {
        id: assignment.id,
        teachingId: assignment.teachingId,
        title: assignment.title,
        description: assignment.description,
        maxMarks: assignment.maxMarks,
        dueDate: assignment.dueDate,
        createdAt: assignment.createdAt,

        subject: assignment.teaching.subject.name,
        section: assignment.teaching.section.name,
        className: assignment.teaching.section.classLevel.name,

        totalStudents,
        submissionCount: assignment._count.submissions,
        pendingCount: Math.max(
          0,
          totalStudents - assignment._count.submissions
        ),
        gradedCount,
      };
    })
  );

  return result;
}

// --------------------------------------------------
// TEACHER: CREATE ASSIGNMENT
// --------------------------------------------------

export async function teacherCreateAssignment(userId, data) {
  const teacherId = await getTeacherId(userId);

  const teachingId = validateText(
    data.teachingId,
    "Class and subject"
  );

  const title = validateText(data.title, "Assignment title", 200);

  const description = validateText(
    data.description,
    "Assignment description"
  );

  const teaching = await assertTeachingOwnership(
    teacherId,
    teachingId
  );

  const dueDate = parseDueDate(data.dueDate);
  const maxMarks = parseMarks(data.maxMarks);

  const assignment = await prisma.$transaction(async (tx) => {
    const created = await tx.assignment.create({
      data: {
        teachingId,
        title,
        description,
        dueDate,
        maxMarks,
      },
    });

    const students = await tx.studentProfile.findMany({
      where: { sectionId: teaching.sectionId },
      select: { userId: true },
    });

   if (students.length) {
  await tx.notification.createMany({
    data: students.map((student) => ({
      recipientId: student.userId,
      title: "New assignment",
      message: `A new assignment has been posted: ${title}`,
      type: "GENERAL",
      actionUrl: "/student/assignments",
      dedupeKey: `assignment-created:${created.id}:${student.userId}`,
    })),
    skipDuplicates: true,
  });
}

    return created;
  });

  return assignment;
}

// --------------------------------------------------
// TEACHER: UPDATE ASSIGNMENT
// --------------------------------------------------

export async function teacherUpdateAssignment(
  userId,
  assignmentId,
  data
) {
  const teacherId = await getTeacherId(userId);

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      teaching: { teacherId },
    },
  });

  if (!assignment) {
    throw httpError("Assignment not found", 404);
  }

  const updateData = {};

  if (data.title !== undefined) {
    updateData.title = validateText(
      data.title,
      "Assignment title",
      200
    );
  }

  if (data.description !== undefined) {
    updateData.description = validateText(
      data.description,
      "Assignment description"
    );
  }

  if (data.maxMarks !== undefined) {
    updateData.maxMarks = parseMarks(data.maxMarks);
  }

  if (data.dueDate !== undefined) {
    updateData.dueDate = parseDueDate(data.dueDate);
  }

  return prisma.assignment.update({
    where: { id: assignmentId },
    data: updateData,
  });
}

// --------------------------------------------------
// TEACHER: DELETE ASSIGNMENT
// --------------------------------------------------

export async function teacherDeleteAssignment(userId, assignmentId) {
  const teacherId = await getTeacherId(userId);

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      teaching: { teacherId },
    },
    include: {
      _count: {
        select: { submissions: true },
      },
    },
  });

  if (!assignment) {
    throw httpError("Assignment not found", 404);
  }

  if (assignment._count.submissions > 0) {
    throw httpError(
      "This assignment has submissions. You cannot delete it.",
      400
    );
  }

  await prisma.assignment.delete({
    where: { id: assignmentId },
  });

  return { deleted: true };
}

// --------------------------------------------------
// TEACHER: VIEW ALL STUDENTS AND SUBMISSIONS
// --------------------------------------------------

export async function teacherListSubmissions(userId, assignmentId) {
  const teacherId = await getTeacherId(userId);

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      teaching: { teacherId },
    },
    include: {
      teaching: {
        include: {
          section: true,
          subject: true,
        },
      },
    },
  });

  if (!assignment) {
    throw httpError("Assignment not found", 404);
  }

  const students = await prisma.studentProfile.findMany({
    where: {
      sectionId: assignment.teaching.sectionId,
    },
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
      submissions: {
        where: { assignmentId },
      },
    },
    orderBy: {
      rollNumber: "asc",
    },
  });

  return {
    assignment: {
      id: assignment.id,
      title: assignment.title,
      maxMarks: assignment.maxMarks,
      dueDate: assignment.dueDate,
    },

    statistics: {
      totalStudents: students.length,
      submitted: students.filter(
        (s) => s.submissions.length > 0
      ).length,
      pending: students.filter(
        (s) => s.submissions.length === 0 &&
          !(assignment.dueDate && new Date() > assignment.dueDate)
      ).length,
      overdue: students.filter(
        (s) => s.submissions.length === 0 &&
          assignment.dueDate &&
          new Date() > assignment.dueDate
      ).length,
      graded: students.filter(
        (s) => s.submissions[0]?.gradedAt
      ).length,
    },

    students: students.map((student) => {
      const submission = student.submissions[0] || null;

      return {
        studentId: student.id,
        rollNumber: student.rollNumber,
        name: `${student.user.firstName} ${student.user.lastName}`,

        submissionId: submission?.id ?? null,
        content: submission?.content ?? null,
        submittedAt: submission?.submittedAt ?? null,

        marksAwarded: submission?.marksAwarded ?? null,
        feedback: submission?.feedback ?? null,
        gradedAt: submission?.gradedAt ?? null,

        status: getSubmissionStatus(
          submission,
          assignment.dueDate
        ),
      };
    }),
  };
}

// --------------------------------------------------
// TEACHER: GRADE SUBMISSION
// --------------------------------------------------

export async function teacherGradeSubmission(
  userId,
  submissionId,
  data
) {
  const teacherId = await getTeacherId(userId);

  const submission = await prisma.submission.findFirst({
    where: {
      id: submissionId,
      assignment: {
        teaching: { teacherId },
      },
    },
    include: {
      assignment: true,
      student: {
        select: { userId: true },
      },
    },
  });

  if (!submission) {
    throw httpError("Submission not found", 404);
  }

  const marks = Number(data.marksAwarded);

  if (
    !Number.isFinite(marks) ||
    marks < 0 ||
    marks > submission.assignment.maxMarks
  ) {
    throw httpError(
      `Marks must be between 0 and ${submission.assignment.maxMarks}`
    );
  }

  const feedback =
    typeof data.feedback === "string"
      ? data.feedback.trim()
      : "";

  return prisma.$transaction(async (tx) => {
    const updated = await tx.submission.update({
      where: { id: submissionId },
      data: {
        marksAwarded: marks,
        feedback: feedback || null,
        gradedAt: new Date(),
      },
    });

    await tx.notification.create({
      data: {
        recipientId: submission.student.userId,
        title: "Assignment evaluated",
        message: `Your assignment "${submission.assignment.title}" has been evaluated.`,
        type: "GENERAL",
      },
    });

    return updated;
  });
}

// --------------------------------------------------
// STUDENT: LIST ASSIGNMENTS
// --------------------------------------------------

export async function studentListAssignments(userId) {
  const student = await getStudent(userId);

  if (!student.sectionId) return [];

  const assignments = await prisma.assignment.findMany({
    where: {
      teaching: {
        sectionId: student.sectionId,
      },
    },
    include: {
      teaching: {
        include: {
          subject: true,
        },
      },
      submissions: {
        where: {
          studentId: student.id,
        },
      },
    },
    orderBy: [
      { dueDate: "asc" },
      { createdAt: "desc" },
    ],
  });

  return assignments.map((assignment) => {
    const submission = assignment.submissions[0] || null;

    const status = getSubmissionStatus(
      submission,
      assignment.dueDate
    );

    return {
      id: assignment.id,
      title: assignment.title,
      description: assignment.description,
      subject: assignment.teaching.subject.name,

      dueDate: assignment.dueDate,
      createdAt: assignment.createdAt,
      maxMarks: assignment.maxMarks,

      submitted: Boolean(submission),
      submittedAt: submission?.submittedAt ?? null,

      marksAwarded: submission?.marksAwarded ?? null,
      feedback: submission?.feedback ?? null,
      graded: Boolean(submission?.gradedAt),

      status,
    };
  });
}

// --------------------------------------------------
// STUDENT: SUBMIT ASSIGNMENT
// --------------------------------------------------

export async function studentSubmitAssignment(
  userId,
  assignmentId,
  content
) {
  const student = await getStudent(userId);

  if (!student.sectionId) {
    throw httpError("You are not assigned to a section", 403);
  }

  const answer = validateText(content, "Your answer", 20000);

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      teaching: {
        sectionId: student.sectionId,
      },
    },
    include: {
      teaching: {
        include: {
          teacher: {
            select: { userId: true },
          },
          subject: true,
        },
      },
    },
  });

  if (!assignment) {
    throw httpError("Assignment not found", 404);
  }

  if (
    assignment.dueDate &&
    new Date() > assignment.dueDate
  ) {
    throw httpError("The submission deadline has passed", 400);
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const submission = await tx.submission.create({
        data: {
          assignmentId,
          studentId: student.id,
          content: answer,
        },
      });

      await tx.notification.create({
        data: {
          recipientId: assignment.teaching.teacher.userId,
          title: "New assignment submission",
          message: `A student submitted "${assignment.title}" for ${assignment.teaching.subject.name}.`,
          type: "NEW_SUBMISSION",
        },
      });

      return {
        submissionId: submission.id,
        submittedAt: submission.submittedAt,
      };
    });
  } catch (err) {
    if (err.code === "P2002") {
      throw httpError(
        "You have already submitted this assignment",
        409
      );
    }

    throw err;
  }
}