import { prisma } from "../../config/database.js";
import { scheduleLessonRevisions } from "../revisions/revisions.service.js";


function httpError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function getTeacherId(userId) {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!teacher) {
    throw httpError("Teacher profile not found", 404);
  }

  return teacher.id;
}

async function getStudent(userId) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      sectionId: true,
    },
  });

  if (!student) {
    throw httpError("Student profile not found", 404);
  }

  return student;
}

async function assertOwnsTeaching(teacherId, teachingId) {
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
    throw httpError("Class assignment not found", 404);
  }

  return teaching;
}

async function notifyStudents(sectionId, title, message) {
  const students = await prisma.studentProfile.findMany({
    where: { sectionId },
    select: { userId: true },
  });

  if (!students.length) return;

  await prisma.notification.createMany({
    data: students.map((student) => ({
      recipientId: student.userId,
      title,
      message,
      type: "ANNOUNCEMENT",
    })),
  });
}

function validateLesson(data) {
  if (!data.title?.trim()) {
    throw httpError("Lesson title is required");
  }

  if (!data.content?.trim()) {
    throw httpError("Lesson content is required");
  }

  for (const field of ["resourceUrl", "videoUrl"]) {
    if (!data[field]?.trim()) continue;

    try {
      const url = new URL(data[field]);

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error();
      }
    } catch {
      throw httpError(`${field} must be a valid HTTP or HTTPS URL`);
    }
  }
}

// =============================================
// TEACHER: LIST LESSONS
// =============================================

export async function teacherListLessons(userId) {
  const teacherId = await getTeacherId(userId);

  const lessons = await prisma.lesson.findMany({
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
              _count: {
                select: { students: true },
              },
            },
          },
        },
      },
      _count: {
        select: { progress: true },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return lessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    chapter: lesson.chapter,
    content: lesson.content,
    resourceUrl: lesson.resourceUrl,
    videoUrl: lesson.videoUrl,
    isPublished: lesson.isPublished,
    createdAt: lesson.createdAt,
    updatedAt: lesson.updatedAt,

    teachingId: lesson.teachingId,

    subject: lesson.teaching.subject.name,
    section: lesson.teaching.section.name,
    className: lesson.teaching.section.classLevel.name,

    studentCount: lesson.teaching.section._count.students,
    completedCount: lesson._count.progress,
  }));
}

// =============================================
// TEACHER: CREATE LESSON
// =============================================

export async function teacherCreateLesson(userId, data) {
  const teacherId = await getTeacherId(userId);

  validateLesson(data);

  const teaching = await assertOwnsTeaching(
    teacherId,
    data.teachingId
  );

  const isPublished = data.isPublished !== false;

  const lesson = await prisma.$transaction(async (tx) => {
    const created = await tx.lesson.create({
      data: {
        teachingId: data.teachingId,
        title: data.title.trim(),
        chapter: data.chapter?.trim() || null,
        content: data.content.trim(),
        resourceUrl: data.resourceUrl?.trim() || null,
        videoUrl: data.videoUrl?.trim() || null,
        isPublished,
      },
    });

    if (isPublished) {
      const students = await tx.studentProfile.findMany({
        where: { sectionId: teaching.sectionId },
        select: { userId: true },
      });

      if (students.length) {
        await tx.notification.createMany({
          data: students.map((student) => ({
            recipientId: student.userId,
            title: "New lesson published",
            message: `Your teacher has published a new lesson: ${created.title}`,
            type: "ANNOUNCEMENT",
          })),
        });
      }
    }

    return created;
  });

  return lesson;
}

// =============================================
// TEACHER: UPDATE LESSON
// =============================================

export async function teacherUpdateLesson(userId, lessonId, data) {
  const teacherId = await getTeacherId(userId);

  validateLesson(data);

  const existing = await prisma.lesson.findFirst({
    where: {
      id: lessonId,
      teaching: { teacherId },
    },
    include: {
      teaching: {
        select: { sectionId: true },
      },
    },
  });

  if (!existing) {
    throw httpError("Lesson not found", 404);
  }

  const updated = await prisma.lesson.update({
    where: { id: lessonId },
    data: {
      title: data.title.trim(),
      chapter: data.chapter?.trim() || null,
      content: data.content.trim(),
      resourceUrl: data.resourceUrl?.trim() || null,
      videoUrl: data.videoUrl?.trim() || null,
      isPublished: data.isPublished !== false,
    },
  });

  if (!existing.isPublished && updated.isPublished) {
    await notifyStudents(
      existing.teaching.sectionId,
      "New lesson published",
      `Your teacher has published a new lesson: ${updated.title}`
    );
  }

  return updated;
}

// =============================================
// TEACHER: DELETE LESSON
// =============================================

export async function teacherDeleteLesson(userId, lessonId) {
  const teacherId = await getTeacherId(userId);

  const result = await prisma.lesson.deleteMany({
    where: {
      id: lessonId,
      teaching: { teacherId },
    },
  });

  if (!result.count) {
    throw httpError("Lesson not found", 404);
  }

  return { deleted: true };
}

// =============================================
// STUDENT: LIST PUBLISHED LESSONS
// =============================================

export async function studentListLessons(userId) {
  const student = await getStudent(userId);

  if (!student.sectionId) return [];

  const lessons = await prisma.lesson.findMany({
    where: {
      isPublished: true,
      teaching: {
        sectionId: student.sectionId,
      },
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
      progress: {
        where: {
          studentId: student.id,
        },
        select: {
          completedAt: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return lessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    chapter: lesson.chapter,
    content: lesson.content,
    resourceUrl: lesson.resourceUrl,
    videoUrl: lesson.videoUrl,

    subject: lesson.teaching.subject.name,

    teacher: `${lesson.teaching.teacher.user.firstName} ${lesson.teaching.teacher.user.lastName}`,

    createdAt: lesson.createdAt,

    isCompleted: lesson.progress.length > 0,

    completedAt: lesson.progress[0]?.completedAt ?? null,
  }));
}

// =============================================
// STUDENT: MARK LESSON COMPLETED
// =============================================

export async function studentCompleteLesson(userId, lessonId) {
  const student = await getStudent(userId);

  if (!student.sectionId) {
    throw httpError("You are not assigned to a class", 400);
  }

  const lesson = await prisma.lesson.findFirst({
    where: {
      id: lessonId,
      isPublished: true,
      teaching: {
        sectionId: student.sectionId,
      },
    },
    select: {
      id: true,
    },
  });

  if (!lesson) {
    throw httpError("Lesson not found", 404);
  }

  const progress = await prisma.lessonProgress.upsert({
    where: {
      lessonId_studentId: {
        lessonId,
        studentId: student.id,
      },
    },
    update: {},
    create: {
      lessonId,
      studentId: student.id,
    },
  });

  await scheduleLessonRevisions(
    student.id,
    lessonId,
    progress.completedAt
  );

  return {
    completed: true,
    completedAt: progress.completedAt,
    revisionScheduled: true,
    revisionIntervals: [1, 3, 7, 21],
  };
}