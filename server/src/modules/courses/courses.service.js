
import { prisma } from "../../config/database.js";

function httpError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function getTeacher(userId) {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!teacher) {
    throw httpError("Teacher profile not found.", 404);
  }

  return teacher;
}

async function checkTeaching(teacherId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: {
      id: teachingId,
      teacherId,
    },
    include: {
      subject: true,
      section: {
        include: {
          classLevel: true,
        },
      },
    },
  });

  if (!teaching) {
    throw httpError(
      "You are not assigned to this class, section and subject.",
      403
    );
  }

  return teaching;
}

function validateUrl(value, fieldName) {
  if (!value) return;

  try {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error();
    }
  } catch {
    throw httpError(`${fieldName} must be a valid HTTP or HTTPS URL.`);
  }
}

export async function getAssignedClasses(userId) {
  const teacher = await getTeacher(userId);

  const assignments = await prisma.teacherSubject.findMany({
    where: {
      teacherId: teacher.id,
    },
    include: {
      subject: true,
      section: {
        include: {
          classLevel: true,
          _count: {
            select: {
              students: true,
            },
          },
        },
      },
    },
  });

  return assignments.map((item) => ({
    assignmentId: item.id,
    subjectId: item.subjectId,
    subject: item.subject.name,
    sectionId: item.sectionId,
    section: item.section.name,
    className: item.section.classLevel.name,
    studentCount: item.section._count.students,
  }));
}

export async function listTeacherCourses(userId) {
  const teacher = await getTeacher(userId);

  return prisma.teacherCourse.findMany({
    where: {
      teacherId: teacher.id,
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
      chapters: {
        orderBy: {
          position: "asc",
        },
        include: {
          lessons: {
            orderBy: {
              position: "asc",
            },
            include: {
              materials: true,
            },
          },
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });
}

export async function createTeacherCourse(userId, data) {
  const teacher = await getTeacher(userId);

  if (!data.title?.trim()) {
    throw httpError("Course title is required.");
  }

  if (!data.teachingId) {
    throw httpError("Please select an assigned class.");
  }

  const teaching = await checkTeaching(
    teacher.id,
    data.teachingId
  );

  validateUrl(data.thumbnail, "Thumbnail");

  const course = await prisma.teacherCourse.create({
    data: {
      title: data.title.trim(),
      description: data.description?.trim() || "",
      thumbnail: data.thumbnail?.trim() || null,
      status: "DRAFT",
      teacherId: teacher.id,
      teachingId: teaching.id,
    },
  });

  return course;
}

export async function updateTeacherCourse(userId, courseId, data) {
  const teacher = await getTeacher(userId);

  const course = await prisma.teacherCourse.findFirst({
    where: {
      id: courseId,
      teacherId: teacher.id,
    },
  });

  if (!course) {
    throw httpError("Course not found.", 404);
  }

  if (!data.title?.trim()) {
    throw httpError("Course title is required.");
  }

  validateUrl(data.thumbnail, "Thumbnail");

  return prisma.teacherCourse.update({
    where: {
      id: courseId,
    },
    data: {
      title: data.title.trim(),
      description: data.description?.trim() || "",
      thumbnail: data.thumbnail?.trim() || null,
    },
  });
}

export async function addChapter(userId, courseId, title) {
  const teacher = await getTeacher(userId);

  const course = await prisma.teacherCourse.findFirst({
    where: {
      id: courseId,
      teacherId: teacher.id,
    },
  });

  if (!course) {
    throw httpError("Course not found.", 404);
  }

  if (!title?.trim()) {
    throw httpError("Chapter title is required.");
  }

  const count = await prisma.courseChapter.count({
    where: { courseId },
  });

  return prisma.courseChapter.create({
    data: {
      courseId,
      title: title.trim(),
      position: count,
    },
  });
}

export async function addCourseLesson(userId, chapterId, data) {
  const teacher = await getTeacher(userId);

  const chapter = await prisma.courseChapter.findFirst({
    where: {
      id: chapterId,
      course: {
        teacherId: teacher.id,
      },
    },
  });

  if (!chapter) {
    throw httpError("Chapter not found.", 404);
  }

  if (!data.title?.trim()) {
    throw httpError("Lesson title is required.");
  }

  validateUrl(data.videoUrl, "Video URL");

  const count = await prisma.teacherCourseLesson.count({
    where: { chapterId },
  });

  return prisma.teacherCourseLesson.create({
    data: {
      chapterId,
      title: data.title.trim(),
      description: data.description?.trim() || null,
      content: data.content?.trim() || null,
      videoUrl: data.videoUrl?.trim() || null,
      position: count,
    },
  });
}

export async function addCourseMaterial(userId, lessonId, data) {
  const teacher = await getTeacher(userId);

  const lesson = await prisma.teacherCourseLesson.findFirst({
    where: {
      id: lessonId,
      chapter: {
        course: {
          teacherId: teacher.id,
        },
      },
    },
  });

  if (!lesson) {
    throw httpError("Lesson not found.", 404);
  }

  if (!data.title?.trim() || !data.fileUrl?.trim()) {
    throw httpError("Material title and file URL are required.");
  }

  validateUrl(data.fileUrl, "Material URL");

  return prisma.teacherCourseMaterial.create({
    data: {
      lessonId,
      title: data.title.trim(),
      fileUrl: data.fileUrl.trim(),
      fileType: data.fileType || null,
    },
  });
}

export async function publishCourse(userId, courseId) {
  const teacher = await getTeacher(userId);

  const course = await prisma.teacherCourse.findFirst({
    where: {
      id: courseId,
      teacherId: teacher.id,
    },
    include: {
      chapters: {
        include: {
          lessons: true,
        },
      },
      teaching: true,
    },
  });

  if (!course) {
    throw httpError("Course not found.", 404);
  }

  const hasLessons = course.chapters.some(
    (chapter) => chapter.lessons.length > 0
  );

  if (!hasLessons) {
    throw httpError(
      "Add at least one chapter and lesson before publishing."
    );
  }

  const published = await prisma.$transaction(async (tx) => {
    const updated = await tx.teacherCourse.update({
      where: { id: courseId },
      data: { status: "PUBLISHED" },
    });

    const students = await tx.studentProfile.findMany({
      where: {
        sectionId: course.teaching.sectionId,
      },
      select: {
        userId: true,
      },
    });

    if (students.length) {
      await tx.notification.createMany({
        data: students.map((student) => ({
          recipientId: student.userId,
          title: "New course available",
          message: `Your teacher published a new course: ${course.title}`,
          type: "ANNOUNCEMENT",
          actionUrl: "/student/courses",
        })),
      });
    }

    return updated;
  });

  return published;
}

export async function deleteTeacherCourse(userId, courseId) {
  const teacher = await getTeacher(userId);

  const result = await prisma.teacherCourse.deleteMany({
    where: {
      id: courseId,
      teacherId: teacher.id,
      status: "DRAFT",
    },
  });

  if (!result.count) {
    throw httpError(
      "Draft course not found. Published courses cannot be deleted here.",
      404
    );
  }

  return { deleted: true };
}

export async function listStudentCourses(userId) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { id: true, sectionId: true },
  });

  if (!student) {
    throw httpError("Student profile not found.", 404);
  }

  if (!student.sectionId) return [];

  return prisma.teacherCourse.findMany({
    where: {
      status: "PUBLISHED",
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
      chapters: {
        orderBy: { position: "asc" },
        include: {
          lessons: {
            orderBy: { position: "asc" },
            include: {
              materials: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}
