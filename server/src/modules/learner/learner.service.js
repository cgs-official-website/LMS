import crypto from "node:crypto";
import { prisma } from "../../config/database.js";
import { httpError } from "../superadmin/superadmin.utils.js";

function computeRatingStats(reviews = []) {
  if (!reviews.length) return { averageRating: 0, reviewCount: 0 };
  const total = reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
  return {
    averageRating: Number((total / reviews.length).toFixed(1)),
    reviewCount: reviews.length,
  };
}

async function requireEnrollment(learnerId, courseId) {
  const enrollment = await prisma.courseEnrollment.findUnique({
    where: { courseId_studentId: { courseId, studentId: learnerId } },
  });
  if (!enrollment) {
    throw httpError(403, "You must be enrolled in this course to perform this action.");
  }
  return enrollment;
}

export async function getLearnerDashboard(learnerId) {
  const [enrollments, certificates, notifications] = await Promise.all([
    prisma.courseEnrollment.findMany({
      where: { studentId: learnerId },
      orderBy: { lastAccessedAt: "desc" },
      include: {
        course: {
          include: {
            category: { select: { name: true } },
            instructor: { select: { name: true } },
            modules: {
              orderBy: { sortOrder: "asc" },
              include: {
                lessons: {
                  orderBy: { sortOrder: "asc" },
                  select: { id: true, title: true, durationMinutes: true },
                },
              },
            },
          },
        },
        lessonProgresses: {
          where: { isCompleted: true },
          select: { lessonId: true },
        },
        certificate: { select: { certificateNumber: true } },
      },
    }),
    prisma.courseCertificate.findMany({
      where: { learnerId },
      orderBy: { issuedAt: "desc" },
      take: 5,
      include: {
        course: { select: { title: true } },
      },
    }),
    prisma.notification.findMany({
      where: { recipientId: learnerId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        title: true,
        message: true,
        isRead: true,
        actionUrl: true,
        createdAt: true,
      },
    }),
  ]);

  let completedCourses = 0;
  let totalMinutesLearned = 0;
  let progressSum = 0;

  const continueLearning = [];
  const progressChart = [];

  for (const enr of enrollments) {
    const allLessons = enr.course.modules.flatMap((m) => m.lessons);
    const doneSet = new Set(enr.lessonProgresses.map((p) => p.lessonId));
    const completedLessons = allLessons.filter((l) => doneSet.has(l.id)).length;
    const totalLessons = allLessons.length;

    const pct = totalLessons
      ? Math.round((completedLessons / totalLessons) * 100)
      : Math.round(enr.progressPercent || 0);

    progressSum += pct;
    if (pct >= 100 || enr.completedAt) {
      completedCourses += 1;
    }

    for (const lesson of allLessons) {
      if (doneSet.has(lesson.id)) {
        totalMinutesLearned += Number(lesson.durationMinutes || 0);
      }
    }

    progressChart.push({
      course: enr.course.title.length > 18 ? `${enr.course.title.slice(0, 16)}…` : enr.course.title,
      progress: pct,
    });

    if (continueLearning.length < 4 && pct < 100) {
      const nextLesson = allLessons.find((l) => !doneSet.has(l.id)) || allLessons[0];
      continueLearning.push({
        enrollmentId: enr.id,
        courseId: enr.courseId,
        title: enr.course.title,
        category: enr.course.category?.name || "General",
        thumbnailUrl: enr.course.thumbnailUrl,
        instructorName: enr.course.instructor?.name || "Instructor",
        progressPercent: pct,
        completedLessons,
        totalLessons,
        nextLessonTitle: nextLesson?.title || "Review course curriculum",
      });
    }
  }

  const totalEnrolled = enrollments.length;
  const averageProgress = totalEnrolled ? Math.round(progressSum / totalEnrolled) : 0;

  return {
    stats: {
      totalEnrolled,
      inProgressCourses: Math.max(0, totalEnrolled - completedCourses),
      completedCourses,
      averageProgress,
      certificatesCount: certificates.length,
      hoursLearned: Number((totalMinutesLearned / 60).toFixed(1)),
    },
    continueLearning,
    progressChart: progressChart.slice(0, 8),
    recentCertificates: certificates.map((c) => ({
      id: c.id,
      courseTitle: c.course.title,
      certificateNumber: c.certificateNumber,
      issuedAt: c.issuedAt,
    })),
    recentNotifications: notifications,
  };
}

export async function exploreCourses(learnerId, query = {}) {
  const where = { status: "PUBLISHED" };

  if (query.search?.trim()) {
    const q = query.search.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { subtitle: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  if (query.category && query.category !== "ALL") {
    where.category = { name: String(query.category).trim() };
  }

  if (query.level && query.level !== "ALL") {
    where.level = String(query.level).trim().toUpperCase();
  }

  if (query.priceType === "free") {
    where.OR = [...(where.OR || [])];
    where.AND = [{ OR: [{ type: "FREE" }, { price: 0 }] }];
  } else if (query.priceType === "paid") {
    where.AND = [{ type: "PAID" }, { price: { gt: 0 } }];
  }

  const [publishedAll, matchingCourses, enrollments, wishlists] = await Promise.all([
    prisma.course.findMany({
      where: { status: "PUBLISHED" },
      select: { category: { select: { name: true } } },
    }),
    prisma.course.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { name: true } },
        instructor: { select: { name: true } },
        modules: {
          select: {
            _count: { select: { lessons: true } },
          },
        },
        reviews: { select: { rating: true } },
        _count: { select: { enrollments: true } },
      },
    }),
    prisma.courseEnrollment.findMany({
      where: { studentId: learnerId },
      select: { courseId: true, progressPercent: true },
    }),
    prisma.courseWishlist.findMany({
      where: { learnerId },
      select: { courseId: true },
    }),
  ]);

  const categories = [...new Set(publishedAll.map((c) => c.category?.name).filter(Boolean))].sort();
  const enrollmentMap = new Map(enrollments.map((e) => [e.courseId, e.progressPercent]));
  const wishlistSet = new Set(wishlists.map((w) => w.courseId));

  const courses = matchingCourses.map((c) => {
    const lessonCount = c.modules.reduce((sum, m) => sum + (m._count?.lessons || 0), 0);
    const { averageRating, reviewCount } = computeRatingStats(c.reviews);
    const isEnrolled = enrollmentMap.has(c.id);

    return {
      id: c.id,
      title: c.title,
      subtitle: c.subtitle,
      description: c.description,
      category: c.category?.name || "General",
      level: c.level || "ALL_LEVELS",
      price: Number(c.price || 0),
      durationHours: Number(c.durationHours || 0),
      thumbnailUrl: c.thumbnailUrl,
      instructorName: c.instructor?.name || "Instructor",
      lessonCount,
      enrollmentCount: c._count?.enrollments || 0,
      averageRating,
      reviewCount,
      isEnrolled,
      progressPercent: isEnrolled ? Math.round(enrollmentMap.get(c.id) || 0) : 0,
      isWishlisted: wishlistSet.has(c.id),
    };
  });

  return { categories, courses };
}

export async function getCourseDetail(learnerId, courseId) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      category: { select: { name: true } },
      instructor: { select: { id: true, name: true } },
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          lessons: {
            orderBy: { sortOrder: "asc" },
          },
        },
      },
      announcements: {
        orderBy: { createdAt: "desc" },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: {
          learner: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!course) {
    throw httpError(404, "Course not found.");
  }

  const enrollment = await prisma.courseEnrollment.findUnique({
    where: { courseId_studentId: { courseId, studentId: learnerId } },
    include: {
      lessonProgresses: {
        where: { isCompleted: true },
        select: { lessonId: true },
      },
    },
  });

  if (course.status !== "PUBLISHED" && !enrollment) {
    throw httpError(404, "Course not available.");
  }

  const doneSet = new Set(enrollment?.lessonProgresses.map((p) => p.lessonId) || []);
  const { averageRating, reviewCount } = computeRatingStats(course.reviews);
  const myReviewRaw = course.reviews.find((r) => r.learnerId === learnerId) || null;

  return {
    id: course.id,
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    category: course.category?.name || "General",
    level: course.level || "ALL_LEVELS",
    price: Number(course.price || 0),
    durationHours: Number(course.durationHours || 0),
    thumbnailUrl: course.thumbnailUrl,
    instructorName: course.instructor?.name || "Instructor",
    learningObjectives: course.learnOutcomes || [],
    isEnrolled: Boolean(enrollment),
    enrollment: enrollment
      ? {
          id: enrollment.id,
          progressPercent: Math.round(enrollment.progressPercent || 0),
        }
      : null,
    averageRating,
    reviewCount,
    myReview: myReviewRaw
      ? {
          id: myReviewRaw.id,
          rating: myReviewRaw.rating,
          comment: myReviewRaw.comment || "",
        }
      : null,
    modules: course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        type: l.type || "VIDEO",
        videoUrl: l.videoUrl,
        resourceUrl: l.resourceUrl,
        content: l.content,
        durationMinutes: l.durationMinutes,
        isFreePreview: Boolean(l.isFreePreview),
        isCompleted: doneSet.has(l.id),
      })),
    })),
    announcements: (enrollment ? course.announcements : []).map((a) => ({
      id: a.id,
      title: a.title,
      message: a.message,
      createdAt: a.createdAt,
    })),
    reviews: course.reviews.map((r) => ({
      id: r.id,
      learnerName: r.learner?.name || "Learner",
      rating: r.rating,
      comment: r.comment || "",
      isMine: r.learnerId === learnerId,
      createdAt: r.createdAt,
    })),
  };
}

export async function enrollInCourse(learnerId, courseId, { paymentMethod = "CARD" } = {}) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, title: true, status: true, price: true, type: true },
  });
  if (!course || course.status !== "PUBLISHED") {
    throw httpError(404, "Published course not found.");
  }

  const existing = await prisma.courseEnrollment.findUnique({
    where: { courseId_studentId: { courseId, studentId: learnerId } },
  });
  if (existing) {
    return { enrolled: true, enrollment: existing };
  }

  const amount = Number(course.price || 0);
  const cleanMethod = String(paymentMethod || "CARD").trim().toUpperCase();
  const allowedMethods = new Set(["CARD", "UPI", "NET_BANKING"]);
  const finalMethod = allowedMethods.has(cleanMethod) ? cleanMethod : "CARD";

  const result = await prisma.$transaction(async (tx) => {
    const enrollment = await tx.courseEnrollment.create({
      data: {
        courseId,
        studentId: learnerId,
        progressPercent: 0,
      },
    });

    if (amount > 0) {
      await tx.paymentTransaction.create({
        data: {
          transactionCode: `TXN-CRS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
          type: "COURSE_PURCHASE",
          status: "SUCCESSFUL",
          amount,
          currency: "INR",
          method: finalMethod,
          gatewayName: "UNIFIED_PAY",
          gatewayRef: `ORD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
          remarks: `Course enrollment: ${course.title}`,
          userId: learnerId,
          courseId: course.id,
          paidAt: new Date(),
        },
      });
    }

    await tx.notification.create({
      data: {
        recipientId: learnerId,
        title: `Enrolled in ${course.title}`,
        message: `You now have full access to "${course.title}". Start your first lesson anytime.`,
        type: "GENERAL",
        actionUrl: `/learner/courses/${course.id}`,
      },
    });

    return enrollment;
  });

  return { enrolled: true, enrollment: result };
}

export async function upsertCourseReview(learnerId, courseId, { rating, comment }) {
  await requireEnrollment(learnerId, courseId);

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw httpError(400, "Rating must be an integer between 1 and 5.");
  }

  return prisma.courseReview.upsert({
    where: { courseId_learnerId: { courseId, learnerId } },
    create: {
      courseId,
      learnerId,
      rating: numericRating,
      comment: comment ? String(comment).trim() : null,
    },
    update: {
      rating: numericRating,
      comment: comment ? String(comment).trim() : null,
    },
  });
}

export async function listMyEnrollments(learnerId, query = {}) {
  const rows = await prisma.courseEnrollment.findMany({
    where: { studentId: learnerId },
    orderBy: { lastAccessedAt: "desc" },
    include: {
      course: {
        include: {
          category: { select: { name: true } },
          instructor: { select: { name: true } },
          modules: {
            select: {
              lessons: { select: { id: true } },
            },
          },
        },
      },
      lessonProgresses: {
        where: { isCompleted: true },
        select: { lessonId: true },
      },
      certificate: { select: { certificateNumber: true } },
    },
  });

  const mapped = rows.map((r) => {
    const totalLessons = r.course.modules.reduce((sum, m) => sum + m.lessons.length, 0);
    const doneSet = new Set(r.lessonProgresses.map((p) => p.lessonId));
    const completedLessons = r.course.modules
      .flatMap((m) => m.lessons)
      .filter((l) => doneSet.has(l.id)).length;
    const progressPercent = totalLessons
      ? Math.round((completedLessons / totalLessons) * 100)
      : Math.round(r.progressPercent || 0);
    const status = progressPercent >= 100 || r.completedAt ? "COMPLETED" : "ACTIVE";

    return {
      enrollmentId: r.id,
      courseId: r.courseId,
      title: r.course.title,
      category: r.course.category?.name || "General",
      thumbnailUrl: r.course.thumbnailUrl,
      instructorName: r.course.instructor?.name || "Instructor",
      status,
      lastAccessedAt: r.lastAccessedAt,
      progressPercent,
      completedLessons,
      totalLessons,
      certificateNumber: r.certificate?.certificateNumber || null,
    };
  });

  const statusFilter = String(query.status || "").trim().toUpperCase();
  if (statusFilter === "ACTIVE" || statusFilter === "COMPLETED") {
    return mapped.filter((m) => m.status === statusFilter);
  }
  return mapped;
}

export async function toggleLessonProgress(learnerId, enrollmentId, lessonId, isCompleted = true) {
  const enrollment = await prisma.courseEnrollment.findFirst({
    where: { id: enrollmentId, studentId: learnerId },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          modules: {
            select: {
              lessons: { select: { id: true } },
            },
          },
        },
      },
      certificate: true,
    },
  });

  if (!enrollment) {
    throw httpError(404, "Enrollment not found.");
  }

  const allLessonIds = enrollment.course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  if (!allLessonIds.includes(lessonId)) {
    throw httpError(400, "Lesson does not belong to this course.");
  }

  const markCompleted = Boolean(isCompleted);

  return prisma.$transaction(async (tx) => {
    if (markCompleted) {
      await tx.courseLessonProgress.upsert({
        where: { enrollmentId_lessonId: { enrollmentId, lessonId } },
        create: {
          enrollmentId,
          lessonId,
          studentId: learnerId,
          isCompleted: true,
        },
        update: {
          isCompleted: true,
          completedAt: new Date(),
        },
      });
    } else {
      await tx.courseLessonProgress.deleteMany({
        where: { enrollmentId, lessonId },
      });
    }

    const completedCount = await tx.courseLessonProgress.count({
      where: { enrollmentId, isCompleted: true },
    });

    const totalLessons = allLessonIds.length;
    const progressPercent = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;
    const now = new Date();
    const isFinished = totalLessons > 0 && progressPercent >= 100;

    const updatedEnrollment = await tx.courseEnrollment.update({
      where: { id: enrollmentId },
      data: {
        progressPercent,
        lastAccessedAt: now,
        completedAt: isFinished ? enrollment.completedAt || now : null,
      },
    });

    let certificate = enrollment.certificate;
    let certificateJustIssued = false;

    if (isFinished && !certificate) {
      certificate = await tx.courseCertificate.create({
        data: {
          enrollmentId,
          courseId: enrollment.courseId,
          learnerId,
          certificateNumber: `CERT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        },
      });
      certificateJustIssued = true;

      await tx.notification.create({
        data: {
          recipientId: learnerId,
          title: `Certificate Earned — ${enrollment.course.title}`,
          message: `You completed 100% of "${enrollment.course.title}" and unlocked certificate ${certificate.certificateNumber}.`,
          type: "ANNOUNCEMENT",
          actionUrl: "/learner/certificates",
        },
      });
    }

    return {
      enrollment: updatedEnrollment,
      certificate,
      certificateJustIssued,
    };
  });
}

export async function listCertificates(learnerId) {
  const certs = await prisma.courseCertificate.findMany({
    where: { learnerId },
    orderBy: { issuedAt: "desc" },
    include: {
      learner: { select: { name: true } },
      course: {
        select: {
          title: true,
          level: true,
          durationHours: true,
          category: { select: { name: true } },
          instructor: { select: { name: true } },
        },
      },
    },
  });

  return certs.map((c) => ({
    id: c.id,
    courseTitle: c.course.title,
    learnerName: c.learner?.name || "Learner",
    instructorName: c.course.instructor?.name || "Instructor",
    certificateNumber: c.certificateNumber,
    issuedAt: c.issuedAt,
    category: c.course.category?.name || "General",
    level: c.course.level || "ALL_LEVELS",
    durationHours: Number(c.course.durationHours || 0),
  }));
}

export async function getNotifications(learnerId) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { recipientId: learnerId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notification.count({
      where: { recipientId: learnerId, isRead: false },
    }),
  ]);

  return { unreadCount, notifications };
}

export async function markNotificationRead(learnerId, notificationId) {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, recipientId: learnerId },
  });
  if (!existing) throw httpError(404, "Notification not found.");

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true, readAt: existing.readAt || new Date() },
  });
}

export async function markAllNotificationsRead(learnerId) {
  const res = await prisma.notification.updateMany({
    where: { recipientId: learnerId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  return { updatedCount: res.count };
}

export async function listAssignments(learnerId) {
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { studentId: learnerId },
    select: { courseId: true },
  });
  const courseIds = enrollments.map((e) => e.courseId);
  if (!courseIds.length) return [];

  const assignments = await prisma.courseAssignment.findMany({
    where: { courseId: { in: courseIds } },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    include: {
      course: { select: { id: true, title: true } },
      submissions: {
        where: { studentId: learnerId },
        take: 1,
      },
    },
  });

  return assignments.map((a) => ({
    id: a.id,
    courseId: a.courseId,
    courseTitle: a.course.title,
    title: a.title,
    description: a.description || "",
    maxMarks: Number(a.points || 0),
    dueDate: a.dueDate,
    attachmentUrl: a.attachmentUrl,
    submission: a.submissions[0] || null,
  }));
}

export async function submitAssignment(learnerId, assignmentId, { content, attachmentUrl }) {
  const assignment = await prisma.courseAssignment.findUnique({
    where: { id: assignmentId },
    select: { id: true, courseId: true },
  });
  if (!assignment) throw httpError(404, "Assignment not found.");

  await requireEnrollment(learnerId, assignment.courseId);

  const cleanContent = String(content || "").trim();
  if (!cleanContent) throw httpError(400, "Submission content is required.");

  return prisma.courseAssignmentSubmission.upsert({
    where: { assignmentId_studentId: { assignmentId, studentId: learnerId } },
    create: {
      assignmentId,
      studentId: learnerId,
      content: cleanContent,
      attachmentUrl: attachmentUrl ? String(attachmentUrl).trim() : null,
    },
    update: {
      content: cleanContent,
      attachmentUrl: attachmentUrl ? String(attachmentUrl).trim() : null,
      submittedAt: new Date(),
    },
  });
}

export async function listQuizzes(learnerId) {
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { studentId: learnerId },
    select: { courseId: true },
  });
  const courseIds = enrollments.map((e) => e.courseId);
  if (!courseIds.length) return [];

  const quizzes = await prisma.courseQuiz.findMany({
    where: { courseId: { in: courseIds } },
    orderBy: { createdAt: "desc" },
    include: {
      course: { select: { title: true } },
      questions: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          question: true,
          type: true,
          options: true,
          marks: true,
        },
      },
      attempts: {
        where: { studentId: learnerId },
        orderBy: { submittedAt: "desc" },
      },
    },
  });

  return quizzes.map((q) => {
    const attempts = q.attempts || [];
    const bestScore = attempts.length
      ? Math.max(...attempts.map((a) => Math.round(a.percent)))
      : null;

    return {
      id: q.id,
      courseId: q.courseId,
      courseTitle: q.course.title,
      title: q.title,
      description: q.description || "",
      questionCount: q.questions.length,
      totalMarks: Number(q.totalMarks || 0),
      durationMinutes: Number(q.durationMinutes || 15),
      passingPercent: Number(q.passingPercent || 60),
      bestScore,
      attempts: attempts.map((a) => ({
        id: a.id,
        score: a.score,
        totalMarks: a.totalMarks,
        percent: a.percent,
        passed: a.passed,
        submittedAt: a.submittedAt,
      })),
      questions: q.questions,
    };
  });
}

export async function submitQuizAttempt(learnerId, quizId, answers = {}) {
  const quiz = await prisma.courseQuiz.findUnique({
    where: { id: quizId },
    include: {
      questions: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!quiz) throw httpError(404, "Quiz not found.");

  await requireEnrollment(learnerId, quiz.courseId);

  if (!quiz.questions.length) {
    throw httpError(400, "This quiz has no questions yet.");
  }

  let score = 0;
  let totalMarks = 0;
  const breakdown = quiz.questions.map((q) => {
    const qMarks = Number(q.marks || 1);
    totalMarks += qMarks;
    const selected = answers && answers[q.id] !== undefined ? String(answers[q.id]) : null;
    const isCorrect =
      selected !== null &&
      q.correctAnswer !== null &&
      selected.trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
    if (isCorrect) score += qMarks;

    return {
      questionId: q.id,
      question: q.question,
      selected,
      correctAnswer: q.correctAnswer,
      isCorrect,
      marks: qMarks,
    };
  });

  const percent = totalMarks > 0 ? Number(((score / totalMarks) * 100).toFixed(1)) : 0;
  const passed = percent >= Number(quiz.passingPercent || 60);

  const attempt = await prisma.courseQuizAttempt.create({
    data: {
      quizId,
      studentId: learnerId,
      score,
      totalMarks,
      percent,
      passed,
      answers: answers || {},
    },
  });

  return { attempt, breakdown };
}

export async function listLiveSessions(learnerId) {
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { studentId: learnerId },
    select: { courseId: true },
  });
  const courseIds = enrollments.map((e) => e.courseId);
  if (!courseIds.length) return [];

  return prisma.courseLiveSession.findMany({
    where: { courseId: { in: courseIds } },
    orderBy: { scheduledAt: "asc" },
    include: {
      course: { select: { id: true, title: true } },
      instructor: { select: { id: true, name: true } },
    },
  });
}

export async function listCourseDiscussions(learnerId, courseId) {
  await requireEnrollment(learnerId, courseId);

  return prisma.courseDiscussion.findMany({
    where: { courseId },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { id: true, name: true, role: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });
}

export async function createCourseDiscussion(learnerId, courseId, { title, body }) {
  await requireEnrollment(learnerId, courseId);

  const cleanTitle = String(title || "").trim();
  const cleanBody = String(body || "").trim();
  if (!cleanTitle || !cleanBody) {
    throw httpError(400, "Question title and description are required.");
  }

  return prisma.courseDiscussion.create({
    data: {
      courseId,
      authorId: learnerId,
      title: cleanTitle,
      body: cleanBody,
    },
    include: {
      author: { select: { id: true, name: true, role: true } },
      replies: true,
    },
  });
}

export async function replyDiscussion(learnerId, discussionId, body) {
  const discussion = await prisma.courseDiscussion.findUnique({
    where: { id: discussionId },
    select: { id: true, courseId: true },
  });
  if (!discussion) throw httpError(404, "Discussion thread not found.");

  await requireEnrollment(learnerId, discussion.courseId);

  const cleanBody = String(body || "").trim();
  if (!cleanBody) throw httpError(400, "Reply message is required.");

  return prisma.courseDiscussionReply.create({
    data: {
      discussionId,
      authorId: learnerId,
      body: cleanBody,
    },
    include: {
      author: { select: { id: true, name: true, role: true } },
    },
  });
}

export async function listWishlist(learnerId) {
  const [wishlists, enrollments] = await Promise.all([
    prisma.courseWishlist.findMany({
      where: { learnerId },
      orderBy: { createdAt: "desc" },
      include: {
        course: {
          include: {
            category: { select: { name: true } },
            instructor: { select: { name: true } },
            modules: {
              select: { _count: { select: { lessons: true } } },
            },
            reviews: { select: { rating: true } },
          },
        },
      },
    }),
    prisma.courseEnrollment.findMany({
      where: { studentId: learnerId },
      select: { courseId: true },
    }),
  ]);

  const enrolledSet = new Set(enrollments.map((e) => e.courseId));

  return wishlists.map((w) => {
    const lessonCount = w.course.modules.reduce((sum, m) => sum + (m._count?.lessons || 0), 0);
    const { averageRating } = computeRatingStats(w.course.reviews);

    return {
      id: w.id,
      courseId: w.courseId,
      title: w.course.title,
      subtitle: w.course.subtitle,
      category: w.course.category?.name || "General",
      level: w.course.level || "ALL_LEVELS",
      price: Number(w.course.price || 0),
      thumbnailUrl: w.course.thumbnailUrl,
      instructorName: w.course.instructor?.name || "Instructor",
      lessonCount,
      averageRating,
      isEnrolled: enrolledSet.has(w.courseId),
    };
  });
}

export async function toggleWishlist(learnerId, courseId) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true },
  });
  if (!course) throw httpError(404, "Course not found.");

  const existing = await prisma.courseWishlist.findUnique({
    where: { courseId_learnerId: { courseId, learnerId } },
  });

  if (existing) {
    await prisma.courseWishlist.delete({ where: { id: existing.id } });
    return { saved: false, courseId };
  }

  await prisma.courseWishlist.create({
    data: { courseId, learnerId },
  });
  return { saved: true, courseId };
}

export async function getHistory(learnerId) {
  const [lessonEvents, quizEvents, assignmentEvents, enrollments] = await Promise.all([
    prisma.courseLessonProgress.findMany({
      where: { studentId: learnerId, isCompleted: true },
      orderBy: { completedAt: "desc" },
      take: 40,
      include: {
        lesson: { select: { title: true } },
        enrollment: {
          select: {
            courseId: true,
            course: { select: { title: true } },
          },
        },
      },
    }),
    prisma.courseQuizAttempt.findMany({
      where: { studentId: learnerId },
      orderBy: { submittedAt: "desc" },
      take: 30,
      include: {
        quiz: {
          select: {
            title: true,
            courseId: true,
            course: { select: { title: true } },
          },
        },
      },
    }),
    prisma.courseAssignmentSubmission.findMany({
      where: { studentId: learnerId },
      orderBy: { submittedAt: "desc" },
      take: 30,
      include: {
        assignment: {
          select: {
            title: true,
            courseId: true,
            course: { select: { title: true } },
          },
        },
      },
    }),
    prisma.courseEnrollment.findMany({
      where: { studentId: learnerId },
      orderBy: { enrolledAt: "desc" },
      take: 30,
      include: {
        course: { select: { title: true } },
      },
    }),
  ]);

  const events = [
    ...lessonEvents.map((e) => ({
      id: `lesson-${e.id}`,
      type: "LESSON",
      courseId: e.enrollment.courseId,
      courseTitle: e.enrollment.course.title,
      title: `Completed lesson: ${e.lesson.title}`,
      detail: "Marked as complete",
      date: e.completedAt,
    })),
    ...quizEvents.map((q) => ({
      id: `quiz-${q.id}`,
      type: "QUIZ",
      courseId: q.quiz.courseId,
      courseTitle: q.quiz.course.title,
      title: `Attempted quiz: ${q.quiz.title}`,
      detail: `Score ${Math.round(q.percent)}% (${q.passed ? "Passed" : "Needs review"})`,
      date: q.submittedAt,
    })),
    ...assignmentEvents.map((a) => ({
      id: `assignment-${a.id}`,
      type: "ASSIGNMENT",
      courseId: a.assignment.courseId,
      courseTitle: a.assignment.course.title,
      title: `Submitted assignment: ${a.assignment.title}`,
      detail:
        a.marksAwarded !== null
          ? `Graded: ${a.marksAwarded} marks`
          : "Pending instructor evaluation",
      date: a.submittedAt,
    })),
    ...enrollments.map((en) => ({
      id: `enroll-${en.id}`,
      type: "ENROLLMENT",
      courseId: en.courseId,
      courseTitle: en.course.title,
      title: `Enrolled in ${en.course.title}`,
      detail: `${Math.round(en.progressPercent || 0)}% progress`,
      date: en.enrolledAt,
    })),
  ];

  return events.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 60);
}

export async function listPayments(learnerId) {
  const txns = await prisma.paymentTransaction.findMany({
    where: { userId: learnerId, type: "COURSE_PURCHASE" },
    orderBy: { createdAt: "desc" },
    include: {
      course: {
        select: {
          title: true,
          category: { select: { name: true } },
          instructor: { select: { name: true } },
        },
      },
    },
  });

  const transactions = txns.map((t) => ({
    id: t.id,
    referenceCode: t.transactionCode,
    courseTitle: t.course?.title || "Course Purchase",
    category: t.course?.category?.name || "Course",
    instructorName: t.course?.instructor?.name || "Instructor",
    paymentMethod: t.method || "CARD",
    status: t.status,
    amount: Number(t.amount || 0),
    createdAt: t.paidAt || t.createdAt,
  }));

  const totalSpent = transactions
    .filter((t) => t.status === "SUCCESSFUL")
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    summary: {
      totalSpent,
      count: transactions.filter((t) => t.status === "SUCCESSFUL").length,
    },
    transactions,
  };
}
