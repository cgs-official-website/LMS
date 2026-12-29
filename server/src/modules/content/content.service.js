import { prisma } from "../../config/database.js";

function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

// Returns undefined when no value is given.
function parseMaxMarks(value) {
  if (value === undefined || value === null || value === "") return undefined;

  const marks = Number(value);

  if (!Number.isFinite(marks) || marks <= 0) {
    throw httpError("Maximum marks must be greater than 0", 400);
  }

  return marks;
}

async function getTeacherId(userId) {
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) throw httpError("Teacher profile not found", 404);

  return profile.id;
}

export async function teacherUpdateAssignment(userId, assignmentId, data) {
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

  const updated = await prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      title: data.title,
      description: data.description,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      maxMarks: parseMaxMarks(data.maxMarks) ?? assignment.maxMarks,
    },
  });

  return updated;
}

export async function teacherDeleteAssignment(userId, assignmentId) {
  const teacherId = await getTeacherId(userId);

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      teaching: { teacherId },
    },
    include: {
      _count: { select: { submissions: true } },
    },
  });

  if (!assignment) {
    throw httpError("Assignment not found", 404);
  }

  if (assignment._count.submissions > 0) {
    throw httpError(
      "This assignment already has submissions. Edit it instead of deleting it.",
      400
    );
  }

  await prisma.assignment.delete({
    where: { id: assignmentId },
  });

  return { deleted: true };
}

export async function teacherGradeSubmission(
  userId,
  submissionId,
  { marksAwarded, feedback }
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
      assignment: {
        select: {
          id: true,
          title: true,
          maxMarks: true,
        },
      },
      student: {
        select: { userId: true },
      },
    },
  });

  if (!submission) {
    throw httpError("Submission not found", 404);
  }

  const marks = Number(marksAwarded);

  if (
    !Number.isFinite(marks) ||
    marks < 0 ||
    marks > submission.assignment.maxMarks
  ) {
    throw httpError(
      `Marks must be between 0 and ${submission.assignment.maxMarks}`,
      400
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.submission.update({
      where: { id: submissionId },
      data: {
        marksAwarded: marks,
        feedback: feedback?.trim() || null,
        gradedAt: new Date(),
      },
    });

    await tx.notification.create({
      data: {
        recipientId: submission.student.userId,
        title: "Assignment graded",
        message: `Your assignment "${submission.assignment.title}" has been graded.`,
        type: "GENERAL",
      },
    });

    return updated;
  });

  return {
    submissionId: result.id,
    marksAwarded: result.marksAwarded,
    feedback: result.feedback,
    gradedAt: result.gradedAt,
  };
}

async function getStudent(userId) {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { id: true, sectionId: true },
  });

  if (!profile) throw httpError("Student profile not found", 404);

  return profile;
}

async function assertOwnsTeaching(teacherId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: { id: teachingId, teacherId },
    select: { id: true, sectionId: true },
  });

  if (!teaching) throw httpError("Class assignment not found", 404);

  return teaching;
}

const fullName = (user) => `${user.firstName} ${user.lastName}`;

// Notify all students belonging to a section.
async function notifySectionStudents(
  tx,
  sectionId,
  { title, message, type }
) {
  const students = await tx.studentProfile.findMany({
    where: { sectionId },
    select: { userId: true },
  });

  if (students.length === 0) return;

  await tx.notification.createMany({
    data: students.map((student) => ({
      recipientId: student.userId,
      title,
      message,
      type,
    })),
  });
}

// ---------- Teacher ----------

export async function teacherListLessons(userId) {
  const teacherId = await getTeacherId(userId);

  const lessons = await prisma.lesson.findMany({
    where: { teaching: { teacherId } },
    include: {
      teaching: {
        include: {
          subject: true,
          section: { include: { classLevel: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return lessons.map((l) => ({
    id: l.id,
    title: l.title,
    subject: l.teaching.subject.name,
    section: l.teaching.section.name,
    className: l.teaching.section.classLevel.name,
    createdAt: l.createdAt,
  }));
}

export async function teacherCreateLesson(
  userId,
  { teachingId, title, content }
) {
  const teacherId = await getTeacherId(userId);
  const teaching = await assertOwnsTeaching(teacherId, teachingId);

  const lesson = await prisma.$transaction(async (tx) => {
    const createdLesson = await tx.lesson.create({
      data: { teachingId, title, content },
    });

    await notifySectionStudents(tx, teaching.sectionId, {
      title: "New lesson published",
      message: `Your teacher has published a new lesson: ${title}`,
      type: "ANNOUNCEMENT",
    });

    return createdLesson;
  });

  return {
    id: lesson.id,
    title: lesson.title,
  };
}

export async function teacherDeleteLesson(userId, lessonId) {
  const teacherId = await getTeacherId(userId);

  const result = await prisma.lesson.deleteMany({
    where: {
      id: lessonId,
      teaching: { teacherId },
    },
  });

  if (result.count === 0) {
    throw httpError("Lesson not found", 404);
  }

  return { deleted: true };
}

export async function teacherListAssignments(userId) {
  const teacherId = await getTeacherId(userId);

  const assignments = await prisma.assignment.findMany({
    where: { teaching: { teacherId } },
    include: {
      teaching: {
        include: {
          subject: true,
          section: { include: { classLevel: true } },
        },
      },
      _count: { select: { submissions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return assignments.map((a) => ({
    id: a.id,
    teachingId: a.teachingId,
    title: a.title,
    description: a.description,
    maxMarks: a.maxMarks,
    subject: a.teaching.subject.name,
    section: a.teaching.section.name,
    className: a.teaching.section.classLevel.name,
    dueDate: a.dueDate,
    submissionCount: a._count.submissions,
  }));
}

export async function teacherCreateAssignment(
  userId,
  { teachingId, title, description, dueDate, maxMarks }
) {
  const teacherId = await getTeacherId(userId);
  const teaching = await assertOwnsTeaching(teacherId, teachingId);
  const parsedMaxMarks = parseMaxMarks(maxMarks);

  const assignment = await prisma.$transaction(async (tx) => {
    const createdAssignment = await tx.assignment.create({
      data: {
        teachingId,
        title,
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
        maxMarks: parsedMaxMarks,
      },
    });

    await notifySectionStudents(tx, teaching.sectionId, {
      title: "New assignment",
      message: `A new assignment has been posted: ${title}`,
      type: "GENERAL",
    });

    return createdAssignment;
  });

  return {
    id: assignment.id,
    title: assignment.title,
    dueDate: assignment.dueDate,
  };
}

export async function teacherListSubmissions(userId, assignmentId) {
  const teacherId = await getTeacherId(userId);

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      teaching: { teacherId },
    },
    select: { id: true },
  });

  if (!assignment) {
    throw httpError("Assignment not found", 404);
  }

  const submissions = await prisma.submission.findMany({
    where: { assignmentId },
    include: {
      student: {
        select: {
          rollNumber: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      },
    },
    orderBy: { submittedAt: "asc" },
  });

  return submissions.map((s) => ({
    submissionId: s.id,
    rollNumber: s.student.rollNumber,
    name: fullName(s.student.user),
    content: s.content,
    submittedAt: s.submittedAt,
    marksAwarded: s.marksAwarded,
    feedback: s.feedback,
  }));
}

// ---------- Student ----------

export async function studentListLessons(userId) {
  const student = await getStudent(userId);

  if (!student.sectionId) return [];

  const lessons = await prisma.lesson.findMany({
    where: {
      teaching: { sectionId: student.sectionId },
    },
    include: {
      teaching: {
        include: {
          subject: true,
          teacher: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return lessons.map((l) => ({
    id: l.id,
    title: l.title,
    content: l.content,
    subject: l.teaching.subject.name,
    teacher: fullName(l.teaching.teacher.user),
    createdAt: l.createdAt,
  }));
}

export async function studentListAssignments(userId) {
  const student = await getStudent(userId);

  if (!student.sectionId) return [];

  const assignments = await prisma.assignment.findMany({
    where: {
      teaching: { sectionId: student.sectionId },
    },
    include: {
      teaching: {
        include: { subject: true },
      },
      submissions: {
        where: { studentId: student.id },
        select: {
          submittedAt: true,
          marksAwarded: true,
          feedback: true,
          gradedAt: true,
        },
      },
    },
    orderBy: { dueDate: "asc" },
  });

  return assignments.map((a) => {
    const submission = a.submissions[0];

    return {
      id: a.id,
      title: a.title,
      description: a.description,
      subject: a.teaching.subject.name,
      dueDate: a.dueDate,

      submitted: Boolean(submission),
      submittedAt: submission?.submittedAt ?? null,

      maxMarks: a.maxMarks,
      marksAwarded: submission?.marksAwarded ?? null,
      feedback: submission?.feedback ?? null,
      graded: Boolean(submission?.gradedAt),
    };
  });
}

export async function studentSubmitAssignment(
  userId,
  assignmentId,
  content
) {
  const student = await getStudent(userId);

  if (!student.sectionId) {
    throw httpError("You are not assigned to a section", 403);
  }

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      teaching: { sectionId: student.sectionId },
    },
    include: {
      teaching: {
        include: {
          teacher: {
            select: { userId: true },
          },
          subject: {
            select: { name: true },
          },
        },
      },
    },
  });

  if (!assignment) {
    throw httpError("Assignment not found", 404);
  }

  if (assignment.dueDate && new Date() > assignment.dueDate) {
    throw httpError("The due date for this assignment has passed", 400);
  }

  try {
    const submission = await prisma.$transaction(async (tx) => {
      const createdSubmission = await tx.submission.create({
        data: {
          assignmentId,
          studentId: student.id,
          content,
        },
      });

      await tx.notification.create({
        data: {
          recipientId: assignment.teaching.teacher.userId,
          title: "New assignment submission",
          message: `A student has submitted the assignment "${assignment.title}" for ${assignment.teaching.subject.name}.`,
          type: "NEW_SUBMISSION",
        },
      });

      return createdSubmission;
    });

    return {
      submissionId: submission.id,
      submittedAt: submission.submittedAt,
    };
  } catch (err) {
    if (err.code === "P2002") {
      throw httpError("You have already submitted this assignment", 409);
    }

    throw err;
  }
}