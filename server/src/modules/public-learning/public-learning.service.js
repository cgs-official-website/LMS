import { prisma } from "../../config/database.js";
import { randomUUID } from "crypto";

const courseInclude = {
  instructor: {
    select: {
      id: true,
      name: true,
      firstName: true,
      lastName: true,
    },
  },
  chapters: {
    orderBy: { position: "asc" },
    include: {
      lessons: {
        orderBy: { position: "asc" },
      },
    },
  },
};

export const getCatalog = async (userId, search = "") => {
  const courses = await prisma.publicCourse.findMany({
    where: {
      status: "PUBLISHED",
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
              { category: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      instructor: {
        select: {
          id: true,
          name: true,
          firstName: true,
          lastName: true,
        },
      },
      _count: {
        select: {
          enrollments: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const [enrollments, wishlists] = await Promise.all([
    prisma.publicCourseEnrollment.findMany({
      where: { userId },
      select: { courseId: true, status: true },
    }),
    prisma.publicCourseWishlist.findMany({
      where: { userId },
      select: { courseId: true },
    }),
  ]);

  const enrollmentMap = new Map(
    enrollments.map((item) => [item.courseId, item.status])
  );

  const wishlistIds = new Set(wishlists.map((item) => item.courseId));

  return courses.map((course) => ({
    ...course,
    enrollmentStatus: enrollmentMap.get(course.id) || null,
    isWishlisted: wishlistIds.has(course.id),
  }));
};

export const getMyLearning = async (userId) => {
  const enrollments = await prisma.publicCourseEnrollment.findMany({
    where: { userId },
    include: {
      course: {
        include: courseInclude,
      },
    },
    orderBy: { enrolledAt: "desc" },
  });

  const results = await Promise.all(
    enrollments.map(async (enrollment) => {
      const lessons = enrollment.course.chapters.flatMap(
        (chapter) => chapter.lessons
      );

      const completedCount = await prisma.publicCourseProgress.count({
        where: {
          userId,
          lessonId: { in: lessons.map((lesson) => lesson.id) },
          completed: true,
        },
      });

      return {
        ...enrollment,
        course: {
          ...enrollment.course,
          totalLessons: lessons.length,
          completedLessons: completedCount,
          progressPercentage:
            lessons.length === 0
              ? 0
              : Math.round((completedCount / lessons.length) * 100),
        },
      };
    })
  );

  return results;
};

export const getWishlist = async (userId) => {
  return prisma.publicCourseWishlist.findMany({
    where: { userId },
    include: {
      course: {
        include: courseInclude,
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

export const enrollCourse = async (userId, courseId) => {
  const course = await prisma.publicCourse.findFirst({
    where: {
      id: courseId,
      status: "PUBLISHED",
    },
  });

  if (!course) {
    throw new Error("Course not found or not available.");
  }

  if (!course.isFree && course.price > 0) {
    throw new Error("This course requires payment before enrolment.");
  }

  const enrollment = await prisma.publicCourseEnrollment.upsert({
    where: {
      userId_courseId: { userId, courseId },
    },
    update: {},
    create: {
      userId,
      courseId,
    },
  });

  await prisma.publicCourseWishlist.deleteMany({
    where: { userId, courseId },
  });

  return enrollment;
};

export const toggleWishlist = async (userId, courseId) => {
  const course = await prisma.publicCourse.findFirst({
    where: {
      id: courseId,
      status: "PUBLISHED",
    },
  });

  if (!course) {
    throw new Error("Course not found.");
  }

  const existing = await prisma.publicCourseWishlist.findUnique({
    where: {
      userId_courseId: { userId, courseId },
    },
  });

  if (existing) {
    await prisma.publicCourseWishlist.delete({
      where: { id: existing.id },
    });

    return { wishlisted: false };
  }

  await prisma.publicCourseWishlist.create({
    data: { userId, courseId },
  });

  return { wishlisted: true };
};

export const updateLessonProgress = async (userId, lessonId, completed) => {
  const lesson = await prisma.publicCourseLesson.findUnique({
    where: { id: lessonId },
    include: {
      chapter: {
        include: {
          course: true,
        },
      },
    },
  });

  if (!lesson || lesson.chapter.course.status !== "PUBLISHED") {
    throw new Error("Lesson not found.");
  }

  const enrollment = await prisma.publicCourseEnrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: lesson.chapter.courseId,
      },
    },
  });

  if (!enrollment) {
    throw new Error("You are not enrolled in this course.");
  }

  const progress = await prisma.publicCourseProgress.upsert({
    where: {
      userId_lessonId: { userId, lessonId },
    },
    update: {
      completed,
      completedAt: completed ? new Date() : null,
    },
    create: {
      userId,
      lessonId,
      completed,
      completedAt: completed ? new Date() : null,
    },
  });

  const totalLessons = await prisma.publicCourseLesson.count({
    where: {
      chapter: { courseId: lesson.chapter.courseId },
    },
  });

  const completedLessons = await prisma.publicCourseProgress.count({
    where: {
      userId,
      completed: true,
      lesson: {
        chapter: { courseId: lesson.chapter.courseId },
      },
    },
  });

  if (totalLessons > 0 && completedLessons === totalLessons) {
    await prisma.publicCourseEnrollment.update({
      where: { id: enrollment.id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    await prisma.publicCourseCertificate.upsert({
      where: {
        userId_courseId: {
          userId,
          courseId: lesson.chapter.courseId,
        },
      },
      update: {},
      create: {
        userId,
        courseId: lesson.chapter.courseId,
        certificateNumber: `LMS-${randomUUID().slice(0, 8).toUpperCase()}`,
      },
    });
  } else if (enrollment.status === "COMPLETED") {
    await prisma.publicCourseEnrollment.update({
      where: { id: enrollment.id },
      data: {
        status: "LEARNING",
        completedAt: null,
      },
    });

    await prisma.publicCourseCertificate.deleteMany({
      where: {
        userId,
        courseId: lesson.chapter.courseId,
      },
    });
  }

  return progress;
};

export const getCertificates = async (userId) => {
  return prisma.publicCourseCertificate.findMany({
    where: { userId },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          thumbnail: true,
          instructor: {
            select: { name: true },
          },
        },
      },
    },
    orderBy: { issuedAt: "desc" },
  });
};