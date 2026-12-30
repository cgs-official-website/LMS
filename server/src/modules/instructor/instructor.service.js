import crypto from "node:crypto";
import { prisma } from "../../config/database.js";
import { httpError } from "../superadmin/superadmin.utils.js";
import { notifySuperAdmins } from "../superadmin/notifications/notifications.service.js";
import { saveCourseUpload } from "../superadmin/courses/courses.service.js";
import {
  createSupportReport,
  saveSupportAttachmentUpload,
} from "../superadmin/support/support.service.js";
import {
  assertCourseCreationWithinLimit,
  assertInstructorSubscriptionActive,
  assertStorageWithinLimit,
  getInstructorSubscriptionContext,
} from "../superadmin/plans/subscriptionAccess.service.js";

const PLATFORM_COMMISSION_PERCENT = 15;

function mapApprovalStatus(courseStatus) {
  if (courseStatus === "PENDING") return "PENDING_REVIEW";
  if (courseStatus === "PUBLISHED") return "APPROVED";
  if (courseStatus === "REJECTED") return "REJECTED";
  if (courseStatus === "CHANGES_REQUESTED") return "CHANGES_REQUESTED";
  return "NOT_SUBMITTED";
}

function buildLastSixMonthsBuckets() {
  const buckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
    buckets.push({ key, month: label, enrollments: 0, revenue: 0 });
  }
  return buckets;
}

function computeRatingStats(reviews = []) {
  if (!reviews.length) return { averageRating: 0, totalReviews: 0 };
  const total = reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
  return {
    averageRating: Number((total / reviews.length).toFixed(1)),
    totalReviews: reviews.length,
  };
}

async function resolveCategoryId(categoryName) {
  const clean = String(categoryName || "").trim();
  if (!clean) return null;

  const existing = await prisma.courseCategory.findFirst({
    where: { name: { equals: clean, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) return existing.id;

  const baseSlug = clean
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || `cat-${Date.now()}`;

  const dupSlug = await prisma.courseCategory.findUnique({ where: { slug: baseSlug } });
  const slug = dupSlug ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}` : baseSlug;

  const created = await prisma.courseCategory.create({
    data: { name: clean, slug },
    select: { id: true },
  });
  return created.id;
}

async function requireOwnedCourse(instructorId, courseId) {
  const course = await prisma.course.findFirst({
    where: { id: courseId, instructorId },
  });
  if (!course) {
    throw httpError(404, "Course not found or you do not have permission to access it.");
  }
  return course;
}

async function requireEditableCourse(instructorId, courseId) {
  return requireOwnedCourse(instructorId, courseId);
}

const VALID_QUESTION_TYPES = ["MCQ", "TRUE_FALSE", "DESCRIPTIVE"];

function normalizeAssessmentQuestions(rawQuestions) {
  if (!Array.isArray(rawQuestions)) return [];
  return rawQuestions
    .filter((q) => q && String(q.question || q.prompt || "").trim())
    .map((q, idx) => ({
      id: q.id || `aq-${idx + 1}`,
      question: String(q.question || q.prompt || "").trim(),
      instructions: q.instructions ? String(q.instructions).trim() : "",
      marks: Math.max(0, Number(q.marks ?? 5)) || 5,
    }));
}

function normalizeQuizQuestionInput(qq, fallbackSortOrder = 1) {
  const question = String(qq?.question || "").trim();
  const rawType = String(qq?.type || "MCQ").trim().toUpperCase();
  const type = VALID_QUESTION_TYPES.includes(rawType) ? rawType : "MCQ";
  const rawOptions = Array.isArray(qq?.options)
    ? qq.options.map((o) => String(o || "").trim()).filter(Boolean)
    : [];
  const options = type === "TRUE_FALSE" ? ["True", "False"] : type === "DESCRIPTIVE" ? [] : rawOptions;
  const correctAnswer =
    type === "TRUE_FALSE"
      ? options.includes(String(qq?.correctAnswer || "").trim())
        ? String(qq.correctAnswer).trim()
        : "True"
      : qq?.correctAnswer
      ? String(qq.correctAnswer).trim()
      : null;
  const marks = Math.max(0.5, Number(qq?.marks || 1));

  if (!question) throw httpError(400, "Quiz question text is required.");
  if (type === "MCQ") {
    if (options.length < 2) throw httpError(400, "Provide at least 2 answer options for an MCQ question.");
    if (!correctAnswer || !options.includes(correctAnswer)) {
      throw httpError(400, "Correct answer must match one of the options.");
    }
  }

  return {
    question,
    type,
    options,
    correctAnswer,
    marks,
    sortOrder: Number(qq?.sortOrder || fallbackSortOrder),
  };
}

async function replaceOrSyncCourseContent(tx, courseId, body = {}) {
  const hasModules = Array.isArray(body.modules);
  const hasMaterials = Array.isArray(body.materials);
  const hasAssignments = Array.isArray(body.assignments);
  const hasQuizzes = Array.isArray(body.quizzes);

  if (!hasModules && !hasMaterials && !hasAssignments && !hasQuizzes) {
    return;
  }

  if (hasModules) {
    await tx.courseMaterial.deleteMany({ where: { courseId } });
    await tx.courseAssignment.deleteMany({ where: { courseId } });
    await tx.courseQuiz.deleteMany({ where: { courseId } });
    await tx.courseModule.deleteMany({ where: { courseId } });
  } else {
    if (hasMaterials) await tx.courseMaterial.deleteMany({ where: { courseId } });
    if (hasAssignments) await tx.courseAssignment.deleteMany({ where: { courseId } });
    if (hasQuizzes) await tx.courseQuiz.deleteMany({ where: { courseId } });
  }

  const modulesInput = hasModules ? body.modules : [];
  const createdModules = [];

  for (let mIdx = 0; mIdx < modulesInput.length; mIdx += 1) {
    const m = modulesInput[mIdx];
    const mTitle = String(m?.title || "").trim() || `Module ${mIdx + 1}`;
    const mDesc = m?.description ? String(m.description).trim() : null;
    const lessonsInput = Array.isArray(m?.lessons) ? m.lessons : [];

    const createdMod = await tx.courseModule.create({
      data: {
        courseId,
        title: mTitle,
        description: mDesc,
        sortOrder: mIdx + 1,
        lessons: lessonsInput.length
          ? {
              create: lessonsInput
                .filter((l) => l && (typeof l === "string" ? l.trim() : String(l.title || "").trim()))
                .map((l, lIdx) => ({
                  title: typeof l === "string" ? l.trim() : String(l.title).trim(),
                  type:
                    typeof l === "object" && l.type
                      ? String(l.type).trim().toUpperCase()
                      : "VIDEO",
                  content: typeof l === "object" && l.content ? String(l.content).trim() : null,
                  videoUrl: typeof l === "object" && l.videoUrl ? String(l.videoUrl).trim() : null,
                  resourceUrl:
                    typeof l === "object" && l.resourceUrl ? String(l.resourceUrl).trim() : null,
                  durationMinutes:
                    typeof l === "object" ? Math.max(0, Number(l.durationMinutes || 0)) : 0,
                  isFreePreview: typeof l === "object" ? Boolean(l.isFreePreview) : false,
                  sortOrder: lIdx + 1,
                })),
            }
          : undefined,
      },
    });
    createdModules.push(createdMod);

    if (Array.isArray(m?.materials) && m.materials.length) {
      const validModMats = m.materials.filter((mat) => mat && (mat.name?.trim() || mat.fileUrl?.trim()));
      if (validModMats.length) {
        await tx.courseMaterial.createMany({
          data: validModMats.map((mat) => ({
            courseId,
            moduleId: createdMod.id,
            name: String(mat.name || "Learning Resource").trim(),
            fileType: String(mat.fileType || mat.type || "DOCUMENT").trim().toUpperCase(),
            fileUrl: mat.fileUrl ? String(mat.fileUrl).trim() : null,
          })),
        });
      }
    }

    if (Array.isArray(m?.assignments) && m.assignments.length) {
      for (const a of m.assignments) {
        if (!a || !String(a.title || "").trim()) continue;
        await tx.courseAssignment.create({
          data: {
            courseId,
            moduleId: createdMod.id,
            title: String(a.title).trim(),
            description: a.description ? String(a.description).trim() : null,
            dueDate: a.dueDate ? new Date(a.dueDate) : null,
            points: Math.max(1, Number(a.maxMarks ?? a.points ?? 100)),
            attachmentUrl: a.attachmentUrl ? String(a.attachmentUrl).trim() : null,
            questions: normalizeAssessmentQuestions(a.questions),
          },
        });
      }
    }

    if (Array.isArray(m?.quizzes) && m.quizzes.length) {
      for (const q of m.quizzes) {
        if (!q || !String(q.title || "").trim()) continue;
        const normalizedQs = (Array.isArray(q.questions) ? q.questions : [])
          .filter((qq) => qq && String(qq.question || "").trim())
          .map((qq, qIdx) => normalizeQuizQuestionInput(qq, qIdx + 1));
        const totalMarks = normalizedQs.reduce((sum, qq) => sum + qq.marks, 0);

        await tx.courseQuiz.create({
          data: {
            courseId,
            moduleId: createdMod.id,
            title: String(q.title).trim(),
            description: q.description ? String(q.description).trim() : null,
            durationMinutes: Math.max(1, Number(q.durationMinutes || 15)),
            passingPercent: Math.min(100, Math.max(1, Number(q.passingPercent || 60))),
            questionCount: normalizedQs.length,
            totalMarks: totalMarks || Number(q.totalMarks || 0),
            questions: normalizedQs.length ? { create: normalizedQs } : undefined,
          },
        });
      }
    }
  }

  const resolveModuleId = (item) => {
    if (item.moduleId && createdModules.some((m) => m.id === item.moduleId)) {
      return String(item.moduleId);
    }
    if (item.moduleIndex !== undefined && item.moduleIndex !== null && item.moduleIndex !== "") {
      const target = createdModules[Number(item.moduleIndex)];
      if (target) return target.id;
    }
    if (!hasModules && item.moduleId) {
      return String(item.moduleId);
    }
    return null;
  };

  if (hasMaterials) {
    const validMats = body.materials.filter((mat) => mat && (mat.name?.trim() || mat.fileUrl?.trim()));
    if (validMats.length) {
      await tx.courseMaterial.createMany({
        data: validMats.map((mat) => ({
          courseId,
          moduleId: resolveModuleId(mat),
          name: String(mat.name || "Learning Resource").trim(),
          fileType: String(mat.fileType || mat.type || "DOCUMENT").trim().toUpperCase(),
          fileUrl: mat.fileUrl ? String(mat.fileUrl).trim() : null,
        })),
      });
    }
  }

  if (hasAssignments) {
    for (const a of body.assignments) {
      if (!a || !String(a.title || "").trim()) continue;
      await tx.courseAssignment.create({
        data: {
          courseId,
          moduleId: resolveModuleId(a),
          title: String(a.title).trim(),
          description: a.description ? String(a.description).trim() : null,
          dueDate: a.dueDate ? new Date(a.dueDate) : null,
          points: Math.max(1, Number(a.maxMarks ?? a.points ?? 100)),
          attachmentUrl: a.attachmentUrl ? String(a.attachmentUrl).trim() : null,
          questions: normalizeAssessmentQuestions(a.questions),
        },
      });
    }
  }

  if (hasQuizzes) {
    for (const q of body.quizzes) {
      if (!q || !String(q.title || "").trim()) continue;
      const normalizedQs = (Array.isArray(q.questions) ? q.questions : [])
        .filter((qq) => qq && String(qq.question || "").trim())
        .map((qq, qIdx) => normalizeQuizQuestionInput(qq, qIdx + 1));
      const totalMarks = normalizedQs.reduce((sum, qq) => sum + qq.marks, 0);

      await tx.courseQuiz.create({
        data: {
          courseId,
          moduleId: resolveModuleId(q),
          title: String(q.title).trim(),
          description: q.description ? String(q.description).trim() : null,
          durationMinutes: Math.max(1, Number(q.durationMinutes || 15)),
          passingPercent: Math.min(100, Math.max(1, Number(q.passingPercent || 60))),
          questionCount: normalizedQs.length,
          totalMarks: totalMarks || Number(q.totalMarks || 0),
          questions: normalizedQs.length ? { create: normalizedQs } : undefined,
        },
      });
    }
  }
}

async function emitCourseSubmissionNotification(instructorId, course, categoryName) {
  const instructor = await prisma.user.findUnique({
    where: { id: instructorId },
    select: { name: true, email: true },
  });
  const actorName = instructor?.name || "Instructor";
  const actorEmail = instructor?.email || null;

  await notifySuperAdmins({
    title: `New Course Approval Request: ${course.title}`,
    message: `${actorName} submitted "${course.title}" (${categoryName || "General"}) for approval.`,
    type: "NEW_SUBMISSION",
    eventKey: "COURSE_SUBMITTED",
    actorName,
    actorEmail,
    actorRole: "INSTRUCTOR",
    requestStatus: "PENDING",
    metadata: {
      courseId: course.id,
      courseTitle: course.title,
      instructorId,
    },
    actionUrl: "/superadmin/courses",
  });
}

export async function getInstructorDashboard(instructorId) {
  const [courses, enrollments, transactions, subscription] = await Promise.all([
    prisma.course.findMany({
      where: { instructorId },
      include: {
        category: { select: { name: true } },
        reviews: { select: { rating: true } },
        _count: { select: { enrollments: true } },
      },
    }),
    prisma.courseEnrollment.findMany({
      where: { course: { instructorId } },
      orderBy: { enrolledAt: "desc" },
      include: {
        course: { select: { id: true, title: true, price: true } },
        student: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.paymentTransaction.findMany({
      where: {
        type: "COURSE_PURCHASE",
        status: "SUCCESSFUL",
        course: { instructorId },
      },
      select: { amount: true, courseId: true, paidAt: true, createdAt: true },
    }),
    getInstructorSubscriptionContext(instructorId),
  ]);

  const publishedCourses = courses.filter((c) => c.status === "PUBLISHED").length;
  const draftCourses = courses.filter((c) => c.status === "DRAFT").length;

  const uniqueLearnerIds = new Set(enrollments.map((e) => e.studentId));
  const completedCount = enrollments.filter((e) => (e.progressPercent || 0) >= 100 || e.completedAt).length;
  const completionRate = enrollments.length
    ? Math.round((completedCount / enrollments.length) * 100)
    : 0;

  const allReviews = courses.flatMap((c) => c.reviews);
  const { averageRating, totalReviews } = computeRatingStats(allReviews);

  const revenueByCourse = new Map();
  let totalRevenue = 0;
  for (const t of transactions) {
    const amt = Number(t.amount || 0);
    totalRevenue += amt;
    if (t.courseId) {
      revenueByCourse.set(t.courseId, (revenueByCourse.get(t.courseId) || 0) + amt);
    }
  }

  // Fallback for direct enrollment records created on paid courses without gateway rows
  if (totalRevenue === 0) {
    for (const enr of enrollments) {
      const price = Number(enr.course?.price || 0);
      if (price > 0) {
        totalRevenue += price;
        revenueByCourse.set(enr.courseId, (revenueByCourse.get(enr.courseId) || 0) + price);
      }
    }
  }

  const monthlyTrend = buildLastSixMonthsBuckets();
  const bucketMap = new Map(monthlyTrend.map((b) => [b.key, b]));

  for (const enr of enrollments) {
    const d = new Date(enr.enrolledAt);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const bucket = bucketMap.get(key);
    if (bucket) bucket.enrollments += 1;
  }

  if (transactions.length) {
    for (const t of transactions) {
      const d = new Date(t.paidAt || t.createdAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const bucket = bucketMap.get(key);
      if (bucket) bucket.revenue += Number(t.amount || 0);
    }
  } else {
    for (const enr of enrollments) {
      const price = Number(enr.course?.price || 0);
      if (price > 0) {
        const d = new Date(enr.enrolledAt);
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
        const bucket = bucketMap.get(key);
        if (bucket) bucket.revenue += price;
      }
    }
  }

  const topCourses = courses
    .map((c) => {
      const rating = computeRatingStats(c.reviews).averageRating;
      return {
        id: c.id,
        title: c.title,
        price: Number(c.price || 0),
        enrollmentCount: c._count?.enrollments || 0,
        averageRating: rating,
        revenue: revenueByCourse.get(c.id) || 0,
      };
    })
    .sort((a, b) => b.enrollmentCount - a.enrollmentCount || b.revenue - a.revenue)
    .slice(0, 5);

  const recentEnrollments = enrollments.slice(0, 8).map((enr) => {
    const pct = Math.round(enr.progressPercent || 0);
    return {
      id: enr.id,
      learnerName: enr.student?.name || "Learner",
      learnerEmail: enr.student?.email || "",
      courseTitle: enr.course?.title || "Course",
      progressPercent: pct,
      status: pct >= 100 || enr.completedAt ? "COMPLETED" : "ACTIVE",
      enrolledAt: enr.enrolledAt,
    };
  });

  return {
    stats: {
      totalCourses: courses.length,
      publishedCourses,
      draftCourses,
      totalLearners: uniqueLearnerIds.size,
      totalEnrollments: enrollments.length,
      completionRate,
      averageRating,
      totalReviews,
      totalRevenue,
    },
    monthlyTrend: monthlyTrend.map(({ month, enrollments: e, revenue }) => ({
      month,
      enrollments: e,
      revenue,
    })),
    topCourses,
    recentEnrollments,
    subscription,
  };
}

export async function listCourses(instructorId, query = {}) {
  const where = { instructorId };

  if (query.status && query.status !== "ALL") {
    const rawStatus = String(query.status).trim().toUpperCase();
    if (rawStatus === "ARCHIVED") where.status = "UNPUBLISHED";
    else if (rawStatus === "APPROVED") where.status = "PUBLISHED";
    else where.status = rawStatus;
  }

  if (query.search?.trim()) {
    const q = query.search.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { subtitle: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const courses = await prisma.course.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      modules: { select: { _count: { select: { lessons: true } } } },
      reviews: { select: { rating: true } },
      _count: { select: { enrollments: true } },
    },
  });

  return courses.map((c) => {
    const lessonCount = c.modules.reduce((sum, m) => sum + (m._count?.lessons || 0), 0);
    const { averageRating } = computeRatingStats(c.reviews);
    return {
      id: c.id,
      title: c.title,
      subtitle: c.subtitle,
      description: c.description,
      category: c.category?.name || "General",
      level: c.level || "ALL_LEVELS",
      price: Number(c.price || 0),
      language: c.language || "English",
      durationHours: Number(c.durationHours || 0),
      thumbnailUrl: c.thumbnailUrl,
      status: c.status === "UNPUBLISHED" ? "ARCHIVED" : c.status,
      approvalStatus: mapApprovalStatus(c.status),
      reviewNote: c.reviewNote || null,
      lessonCount,
      enrollmentCount: c._count?.enrollments || 0,
      averageRating,
      createdAt: c.createdAt,
    };
  });
}

export async function createCourse(instructorId, body = {}) {
  await assertCourseCreationWithinLimit({ instructorId });

  const title = String(body.title || "").trim();
  const description = String(body.description || body.subtitle || title).trim();
  if (!title || title.length < 3) {
    throw httpError(400, "Course title must be at least 3 characters.");
  }

  const categoryName = String(body.category || "Web Development").trim() || "Web Development";
  const categoryId = await resolveCategoryId(categoryName);
  const price = Math.max(0, Number(body.price || 0));
  const rawStatus = String(body.status || "PENDING").trim().toUpperCase();
  if (rawStatus === "PUBLISHED" || rawStatus === "APPROVED") {
    throw httpError(
      403,
      "Instructors cannot self-publish courses. Submit the course request for Super Admin approval."
    );
  }
  const status = rawStatus === "DRAFT" ? "DRAFT" : "PENDING";

  const created = await prisma.$transaction(
    async (tx) => {
      const course = await tx.course.create({
        data: {
          title,
          subtitle: body.subtitle ? String(body.subtitle).trim() : null,
          description,
          categoryId,
          type: price > 0 ? "PAID" : "FREE",
          level: body.level ? String(body.level).trim().toUpperCase() : "BEGINNER",
          price,
          durationHours: Math.max(0, Number(body.durationHours || 0)),
          language: body.language ? String(body.language).trim() : "English",
          thumbnailUrl: body.thumbnailUrl ? String(body.thumbnailUrl).trim() : null,
          learnOutcomes: Array.isArray(body.learningObjectives) ? body.learningObjectives : [],
          status,
          instructorId,
          createdById: instructorId,
        },
        include: { category: { select: { name: true } } },
      });

      await replaceOrSyncCourseContent(tx, course.id, body);
      return course;
    },
    { maxWait: 10000, timeout: 25000 }
  );

  if (status === "PENDING") {
    await emitCourseSubmissionNotification(instructorId, created, created.category?.name || categoryName);
  }

  return getCourseDetail(instructorId, created.id);
}

export async function getCourseDetail(instructorId, courseId) {
  const course = await prisma.course.findFirst({
    where: { id: courseId, instructorId },
    include: {
      category: { select: { name: true } },
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          lessons: { orderBy: { sortOrder: "asc" } },
        },
      },
      materials: { orderBy: { createdAt: "desc" } },
      quizzes: {
        orderBy: { createdAt: "desc" },
        include: {
          questions: { orderBy: { sortOrder: "asc" } },
          _count: { select: { attempts: true } },
        },
      },
      assignments: {
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { submissions: true } } },
      },
      announcements: { orderBy: { createdAt: "desc" } },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { learner: { select: { name: true } } },
      },
      _count: { select: { enrollments: true } },
    },
  });

  if (!course) {
    throw httpError(404, "Course not found.");
  }

  const lessonCount = course.modules.reduce((sum, m) => sum + m.lessons.length, 0);

  return {
    id: course.id,
    title: course.title,
    subtitle: course.subtitle || "",
    description: course.description,
    category: course.category?.name || "General",
    level: course.level || "ALL_LEVELS",
    price: Number(course.price || 0),
    language: course.language || "English",
    durationHours: Number(course.durationHours || 0),
    thumbnailUrl: course.thumbnailUrl || "",
    learningObjectives: course.learnOutcomes || [],
    status: course.status === "UNPUBLISHED" ? "ARCHIVED" : course.status,
    approvalStatus: mapApprovalStatus(course.status),
    reviewNote: course.reviewNote || null,
    moduleCount: course.modules.length,
    lessonCount,
    enrollmentCount: course._count?.enrollments || 0,
    modules: course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description || "",
      sortOrder: m.sortOrder,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        type: l.type || "VIDEO",
        videoUrl: l.videoUrl || "",
        resourceUrl: l.resourceUrl || "",
        content: l.content || "",
        durationMinutes: l.durationMinutes || 0,
        isFreePreview: Boolean(l.isFreePreview),
      })),
    })),
    materials: course.materials.map((mat) => ({
      id: mat.id,
      courseId: mat.courseId,
      moduleId: mat.moduleId || null,
      name: mat.name,
      fileType: mat.fileType || "DOCUMENT",
      fileUrl: mat.fileUrl || "",
      createdAt: mat.createdAt,
    })),
    quizzes: course.quizzes.map((q) => ({
      id: q.id,
      moduleId: q.moduleId || null,
      title: q.title,
      description: q.description || "",
      durationMinutes: q.durationMinutes,
      passingPercent: q.passingPercent,
      questionCount: q.questions?.length ?? q.questionCount ?? 0,
      totalMarks: Number(q.totalMarks || 0),
      attemptCount: q._count?.attempts || 0,
      questions: q.questions || [],
      createdAt: q.createdAt,
    })),
    assignments: course.assignments.map((a) => ({
      id: a.id,
      moduleId: a.moduleId || null,
      title: a.title,
      description: a.description || "",
      maxMarks: Number(a.points || 0),
      dueDate: a.dueDate,
      attachmentUrl: a.attachmentUrl || "",
      questions: Array.isArray(a.questions) ? a.questions : [],
      submissionCount: a._count?.submissions || 0,
      createdAt: a.createdAt,
    })),
    announcements: course.announcements.map((a) => ({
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
      createdAt: r.createdAt,
    })),
  };
}

export async function updateCourse(instructorId, courseId, body = {}) {
  const existing = await requireOwnedCourse(instructorId, courseId);

  const data = {};
  if (body.title !== undefined) {
    const t = String(body.title).trim();
    if (t.length < 3) throw httpError(400, "Course title must be at least 3 characters.");
    data.title = t;
  }
  if (body.subtitle !== undefined) data.subtitle = body.subtitle ? String(body.subtitle).trim() : null;
  if (body.description !== undefined) data.description = String(body.description || "").trim();
  if (body.category !== undefined) data.categoryId = await resolveCategoryId(body.category);
  if (body.level !== undefined) data.level = String(body.level).trim().toUpperCase();
  if (body.language !== undefined) data.language = String(body.language || "English").trim();
  if (body.thumbnailUrl !== undefined) data.thumbnailUrl = body.thumbnailUrl ? String(body.thumbnailUrl).trim() : null;
  if (body.durationHours !== undefined) data.durationHours = Math.max(0, Number(body.durationHours || 0));
  if (body.price !== undefined) {
    const p = Math.max(0, Number(body.price || 0));
    data.price = p;
    data.type = p > 0 ? "PAID" : "FREE";
  }
  if (Array.isArray(body.learningObjectives)) {
    data.learnOutcomes = body.learningObjectives.map((s) => String(s).trim()).filter(Boolean);
  }
  let submittedForApproval = false;
  if (body.status !== undefined) {
    const raw = String(body.status).trim().toUpperCase();
    if (raw === "PUBLISHED" || raw === "APPROVED" || raw === "REJECTED") {
      throw httpError(403, "Only Super Admin can approve or reject courses.");
    }
    const mapped = raw === "ARCHIVED" ? "UNPUBLISHED" : raw;
    if (!["DRAFT", "PENDING", "UNPUBLISHED"].includes(mapped)) {
      throw httpError(400, "Invalid course status.");
    }
    data.status = mapped;
    if (mapped === "PENDING") {
      data.reviewNote = null;
      submittedForApproval = existing.status !== "PENDING";
    }
  }

  const updated = await prisma.$transaction(
    async (tx) => {
      const course = await tx.course.update({
        where: { id: courseId },
        data,
        include: { category: { select: { name: true } } },
      });

      await replaceOrSyncCourseContent(tx, courseId, body);
      return course;
    },
    { maxWait: 10000, timeout: 25000 }
  );

  if (submittedForApproval) {
    await emitCourseSubmissionNotification(instructorId, updated, updated.category?.name || "General");
  }

  return getCourseDetail(instructorId, courseId);
}

export async function deleteCourse(instructorId, courseId) {
  await requireOwnedCourse(instructorId, courseId);
  await prisma.course.delete({ where: { id: courseId } });
  return { id: courseId, deleted: true };
}

export async function submitCourseForReview(instructorId, courseId, body = {}) {
  await assertInstructorSubscriptionActive(instructorId);
  const course = await requireOwnedCourse(instructorId, courseId);
  if (course.status === "PUBLISHED") {
    throw httpError(400, "Course is already approved and published.");
  }

  const updated = await prisma.$transaction(
    async (tx) => {
      await replaceOrSyncCourseContent(tx, courseId, body);
      return tx.course.update({
        where: { id: courseId },
        data: { status: "PENDING", reviewNote: null },
        include: { category: { select: { name: true } } },
      });
    },
    { maxWait: 10000, timeout: 25000 }
  );

  await emitCourseSubmissionNotification(instructorId, updated, updated.category?.name || "General");

  return getCourseDetail(instructorId, courseId);
}

export async function uploadInstructorCourseFile(instructorId, { courseId, fileName, mimeType, kind, buffer }) {
  await assertStorageWithinLimit({
    instructorId,
    additionalBytes: buffer?.length || 0,
  });
  if (courseId) {
    await requireOwnedCourse(instructorId, courseId);
  }
  return saveCourseUpload({ fileName, mimeType, kind, buffer });
}

export async function createMaterial(instructorId, courseId, body = {}) {
  await assertInstructorSubscriptionActive(instructorId);
  await requireEditableCourse(instructorId, courseId);

  const name = String(body.name || "").trim();
  const fileUrl = body.fileUrl ? String(body.fileUrl).trim() : "";
  const fileType = String(body.fileType || body.type || "DOCUMENT").trim().toUpperCase();
  if (!name) throw httpError(400, "Document or video title is required.");
  if (!fileUrl) throw httpError(400, "File upload or resource URL is required.");

  let moduleId = body.moduleId ? String(body.moduleId).trim() : null;
  if (moduleId) {
    const mod = await prisma.courseModule.findFirst({ where: { id: moduleId, courseId } });
    if (!mod) throw httpError(404, "Selected module does not belong to this course.");
  }

  return prisma.courseMaterial.create({
    data: {
      courseId,
      moduleId,
      name,
      fileType,
      fileUrl,
    },
  });
}

export async function updateMaterial(instructorId, materialId, body = {}) {
  const mat = await prisma.courseMaterial.findFirst({
    where: { id: materialId, course: { instructorId } },
  });
  if (!mat) throw httpError(404, "Course material not found.");

  const data = {};
  if (body.name !== undefined) {
    const n = String(body.name).trim();
    if (!n) throw httpError(400, "Material title cannot be empty.");
    data.name = n;
  }
  if (body.fileType !== undefined) data.fileType = String(body.fileType).trim().toUpperCase();
  if (body.fileUrl !== undefined) data.fileUrl = String(body.fileUrl || "").trim();
  if (body.moduleId !== undefined) {
    if (body.moduleId) {
      const mod = await prisma.courseModule.findFirst({
        where: { id: String(body.moduleId), courseId: mat.courseId },
      });
      if (!mod) throw httpError(404, "Selected module does not belong to this course.");
      data.moduleId = mod.id;
    } else {
      data.moduleId = null;
    }
  }

  return prisma.courseMaterial.update({ where: { id: materialId }, data });
}

export async function deleteMaterial(instructorId, materialId) {
  const mat = await prisma.courseMaterial.findFirst({
    where: { id: materialId, course: { instructorId } },
  });
  if (!mat) throw httpError(404, "Course material not found.");

  await prisma.courseMaterial.delete({ where: { id: materialId } });
  return { id: materialId, deleted: true };
}

export async function createModule(instructorId, courseId, body = {}) {
  await assertInstructorSubscriptionActive(instructorId);
  await requireEditableCourse(instructorId, courseId);
  const title = String(body.title || "").trim();
  if (!title) throw httpError(400, "Module title is required.");

  const maxSort = await prisma.courseModule.aggregate({
    where: { courseId },
    _max: { sortOrder: true },
  });

  return prisma.courseModule.create({
    data: {
      courseId,
      title,
      description: body.description ? String(body.description).trim() : null,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });
}

export async function updateModule(instructorId, moduleId, body = {}) {
  const mod = await prisma.courseModule.findFirst({
    where: { id: moduleId, course: { instructorId } },
  });
  if (!mod) throw httpError(404, "Module not found.");

  const data = {};
  if (body.title !== undefined) {
    const t = String(body.title).trim();
    if (!t) throw httpError(400, "Module title cannot be empty.");
    data.title = t;
  }
  if (body.description !== undefined) {
    data.description = body.description ? String(body.description).trim() : null;
  }
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder);

  return prisma.courseModule.update({ where: { id: moduleId }, data });
}

export async function deleteModule(instructorId, moduleId) {
  const mod = await prisma.courseModule.findFirst({
    where: { id: moduleId, course: { instructorId } },
  });
  if (!mod) throw httpError(404, "Module not found.");

  await prisma.courseModule.delete({ where: { id: moduleId } });
  return { id: moduleId, deleted: true };
}

export async function createLesson(instructorId, moduleId, body = {}) {
  await assertInstructorSubscriptionActive(instructorId);
  const mod = await prisma.courseModule.findFirst({
    where: { id: moduleId, course: { instructorId } },
  });
  if (!mod) throw httpError(404, "Module not found.");

  const title = String(body.title || "").trim();
  if (!title) throw httpError(400, "Lesson title is required.");

  const maxSort = await prisma.courseLesson.aggregate({
    where: { moduleId },
    _max: { sortOrder: true },
  });

  return prisma.courseLesson.create({
    data: {
      moduleId,
      title,
      type: body.type ? String(body.type).trim().toUpperCase() : "VIDEO",
      content: body.content ? String(body.content) : null,
      videoUrl: body.videoUrl ? String(body.videoUrl).trim() : null,
      resourceUrl: body.resourceUrl ? String(body.resourceUrl).trim() : null,
      durationMinutes: Math.max(0, Number(body.durationMinutes || 0)),
      isFreePreview: Boolean(body.isFreePreview),
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });
}

export async function updateLesson(instructorId, lessonId, body = {}) {
  const lesson = await prisma.courseLesson.findFirst({
    where: { id: lessonId, module: { course: { instructorId } } },
  });
  if (!lesson) throw httpError(404, "Lesson not found.");

  const data = {};
  if (body.title !== undefined) {
    const t = String(body.title).trim();
    if (!t) throw httpError(400, "Lesson title cannot be empty.");
    data.title = t;
  }
  if (body.type !== undefined) data.type = String(body.type).trim().toUpperCase();
  if (body.content !== undefined) data.content = body.content ? String(body.content) : null;
  if (body.videoUrl !== undefined) data.videoUrl = body.videoUrl ? String(body.videoUrl).trim() : null;
  if (body.resourceUrl !== undefined) data.resourceUrl = body.resourceUrl ? String(body.resourceUrl).trim() : null;
  if (body.durationMinutes !== undefined) data.durationMinutes = Math.max(0, Number(body.durationMinutes || 0));
  if (body.isFreePreview !== undefined) data.isFreePreview = Boolean(body.isFreePreview);

  return prisma.courseLesson.update({ where: { id: lessonId }, data });
}

export async function deleteLesson(instructorId, lessonId) {
  const lesson = await prisma.courseLesson.findFirst({
    where: { id: lessonId, module: { course: { instructorId } } },
  });
  if (!lesson) throw httpError(404, "Lesson not found.");

  await prisma.courseLesson.delete({ where: { id: lessonId } });
  return { id: lessonId, deleted: true };
}

export async function listLearners(instructorId, query = {}) {
  const courses = await prisma.course.findMany({
    where: { instructorId },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  const where = {
    course: { instructorId },
  };
  if (query.courseId) {
    where.courseId = String(query.courseId);
  }
  if (query.search?.trim()) {
    const q = query.search.trim();
    where.student = {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    };
  }

  const enrollments = await prisma.courseEnrollment.findMany({
    where,
    orderBy: { enrolledAt: "desc" },
    include: {
      student: { select: { id: true, name: true, email: true } },
      course: {
        select: {
          id: true,
          title: true,
          category: { select: { name: true } },
        },
      },
    },
  });

  const learners = enrollments.map((e) => {
    const pct = Math.round(e.progressPercent || 0);
    return {
      id: e.id,
      learnerId: e.studentId,
      learnerName: e.student?.name || "Learner",
      learnerEmail: e.student?.email || "",
      courseId: e.courseId,
      courseTitle: e.course?.title || "Course",
      courseCategory: e.course?.category?.name || "General",
      progressPercent: pct,
      status: pct >= 100 || e.completedAt ? "COMPLETED" : "ACTIVE",
      enrolledAt: e.enrolledAt,
      lastAccessedAt: e.lastAccessedAt,
    };
  });

  return { courses, learners };
}

export async function getReviews(instructorId) {
  const rawReviews = await prisma.courseReview.findMany({
    where: { course: { instructorId } },
    orderBy: { createdAt: "desc" },
    include: {
      learner: { select: { name: true } },
      course: { select: { title: true } },
    },
  });

  const { averageRating, totalReviews } = computeRatingStats(rawReviews);
  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = rawReviews.filter((r) => Number(r.rating) === stars).length;
    return {
      stars,
      count,
      percentage: totalReviews ? Math.round((count / totalReviews) * 100) : 0,
    };
  });

  return {
    summary: {
      averageRating,
      totalReviews,
      distribution,
    },
    reviews: rawReviews.map((r) => ({
      id: r.id,
      learnerName: r.learner?.name || "Learner",
      courseTitle: r.course?.title || "Course",
      rating: r.rating,
      comment: r.comment || "",
      createdAt: r.createdAt,
    })),
  };
}

export async function getEarnings(instructorId) {
  const [courses, transactions] = await Promise.all([
    prisma.course.findMany({
      where: { instructorId },
      include: {
        category: { select: { name: true } },
        enrollments: { select: { id: true, enrolledAt: true } },
      },
    }),
    prisma.paymentTransaction.findMany({
      where: {
        type: "COURSE_PURCHASE",
        status: "SUCCESSFUL",
        course: { instructorId },
      },
      select: { id: true, courseId: true, amount: true, paidAt: true, createdAt: true },
    }),
  ]);

  const txRevenueByCourse = new Map();
  const txCountByCourse = new Map();
  for (const t of transactions) {
    const amt = Number(t.amount || 0);
    if (t.courseId) {
      txRevenueByCourse.set(t.courseId, (txRevenueByCourse.get(t.courseId) || 0) + amt);
      txCountByCourse.set(t.courseId, (txCountByCourse.get(t.courseId) || 0) + 1);
    }
  }

  let totalRevenue = 0;
  let totalPaidEnrollments = 0;

  const courseBreakdown = courses.map((c) => {
    const price = Number(c.price || 0);
    const enrollmentCount = c.enrollments.length;
    const rev = txRevenueByCourse.has(c.id)
      ? txRevenueByCourse.get(c.id)
      : price > 0
      ? price * enrollmentCount
      : 0;
    const paidOrders = txCountByCourse.has(c.id)
      ? txCountByCourse.get(c.id)
      : price > 0
      ? enrollmentCount
      : 0;

    totalRevenue += rev;
    totalPaidEnrollments += paidOrders;

    return {
      id: c.id,
      title: c.title,
      category: c.category?.name || "General",
      status: c.status === "UNPUBLISHED" ? "ARCHIVED" : c.status,
      price,
      enrollmentCount,
      revenue: rev,
    };
  });

  const monthlyTrend = buildLastSixMonthsBuckets();
  const bucketMap = new Map(monthlyTrend.map((b) => [b.key, b]));

  if (transactions.length) {
    for (const t of transactions) {
      const d = new Date(t.paidAt || t.createdAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const bucket = bucketMap.get(key);
      if (bucket) bucket.revenue += Number(t.amount || 0);
    }
  } else {
    for (const c of courses) {
      const price = Number(c.price || 0);
      if (price <= 0) continue;
      for (const enr of c.enrollments) {
        const d = new Date(enr.enrolledAt);
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
        const bucket = bucketMap.get(key);
        if (bucket) bucket.revenue += price;
      }
    }
  }

  return {
    summary: {
      totalRevenue,
      totalPaidEnrollments,
      avgOrderValue: totalPaidEnrollments ? Math.round(totalRevenue / totalPaidEnrollments) : 0,
      paidCourses: courses.filter((c) => Number(c.price || 0) > 0).length,
    },
    monthlyTrend: monthlyTrend.map(({ month, revenue }) => ({ month, revenue })),
    courseBreakdown: courseBreakdown.sort((a, b) => b.revenue - a.revenue),
  };
}

export async function getTransactions(instructorId) {
  const txns = await prisma.paymentTransaction.findMany({
    where: {
      type: "COURSE_PURCHASE",
      status: "SUCCESSFUL",
      course: { instructorId },
    },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true } },
      course: { select: { title: true } },
    },
  });

  let grossTotal = 0;
  let platformFeeTotal = 0;
  let netPayoutTotal = 0;

  const formatted = txns.map((t) => {
    const amount = Number(t.amount || 0);
    const platformFee = Number(((amount * PLATFORM_COMMISSION_PERCENT) / 100).toFixed(2));
    const instructorEarning = Number((amount - platformFee).toFixed(2));

    grossTotal += amount;
    platformFeeTotal += platformFee;
    netPayoutTotal += instructorEarning;

    return {
      id: t.id,
      referenceCode: t.transactionCode,
      learnerName: t.user?.name || "Learner",
      courseTitle: t.course?.title || "Course",
      amount,
      platformFee,
      instructorEarning,
      createdAt: t.paidAt || t.createdAt,
    };
  });

  return {
    commissionRatePercent: PLATFORM_COMMISSION_PERCENT,
    summary: {
      grossTotal,
      platformFeeTotal: Number(platformFeeTotal.toFixed(2)),
      netPayoutTotal: Number(netPayoutTotal.toFixed(2)),
      count: formatted.length,
    },
    transactions: formatted,
  };
}

export async function listAnnouncements(instructorId) {
  const [courses, rows] = await Promise.all([
    prisma.course.findMany({
      where: { instructorId },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true },
    }),
    prisma.courseAnnouncement.findMany({
      where: { course: { instructorId } },
      orderBy: { createdAt: "desc" },
      include: { course: { select: { title: true } } },
    }),
  ]);

  return {
    courses,
    announcements: rows.map((a) => ({
      id: a.id,
      courseId: a.courseId,
      courseTitle: a.course?.title || "Course",
      title: a.title,
      message: a.message,
      createdAt: a.createdAt,
    })),
  };
}

export async function createAnnouncement(instructorId, courseId, body = {}) {
  const course = await requireOwnedCourse(instructorId, courseId);
  const title = String(body.title || "").trim();
  const message = String(body.message || "").trim();
  if (!title || !message) {
    throw httpError(400, "Announcement title and message are required.");
  }

  const enrollments = await prisma.courseEnrollment.findMany({
    where: { courseId },
    select: { studentId: true },
  });

  const announcement = await prisma.$transaction(async (tx) => {
    const created = await tx.courseAnnouncement.create({
      data: {
        courseId,
        instructorId,
        title,
        message,
      },
    });

    if (enrollments.length) {
      await tx.notification.createMany({
        data: enrollments.map((e) => ({
          recipientId: e.studentId,
          title: `${course.title}: ${title}`,
          message,
          type: "ANNOUNCEMENT",
          actionUrl: `/learner/courses/${course.id}`,
        })),
      });
    }

    return created;
  });

  return {
    announcement,
    notifiedCount: enrollments.length,
  };
}

export async function getNotifications(instructorId) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { recipientId: instructorId },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.notification.count({
      where: { recipientId: instructorId, isRead: false },
    }),
  ]);

  return { unreadCount, notifications };
}

export async function markNotificationRead(instructorId, notificationId) {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, recipientId: instructorId },
  });
  if (!existing) throw httpError(404, "Notification not found.");

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true, readAt: existing.readAt || new Date() },
  });
}

export async function listAssignments(instructorId, query = {}) {
  const courses = await prisma.course.findMany({
    where: { instructorId },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, status: true },
  });

  const where = {
    course: { instructorId },
  };
  if (query.courseId) {
    where.courseId = String(query.courseId);
  }

  const rows = await prisma.courseAssignment.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      course: { select: { id: true, title: true } },
      submissions: {
        orderBy: { submittedAt: "desc" },
        include: {
          student: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });

  const assignments = rows.map((a) => ({
    id: a.id,
    courseId: a.courseId,
    moduleId: a.moduleId || null,
    course: a.course,
    title: a.title,
    description: a.description || "",
    maxMarks: Number(a.points || 0),
    dueDate: a.dueDate,
    attachmentUrl: a.attachmentUrl || "",
    questions: Array.isArray(a.questions) ? a.questions : [],
    createdAt: a.createdAt,
    submissions: a.submissions.map((s) => ({
      id: s.id,
      content: s.content,
      attachmentUrl: s.attachmentUrl,
      marksAwarded: s.marksAwarded,
      feedback: s.feedback,
      submittedAt: s.submittedAt,
      learner: {
        id: s.student?.id,
        name: s.student?.name || "Learner",
        email: s.student?.email || "",
      },
    })),
  }));

  return { courses, assignments };
}

export async function createAssignment(instructorId, body = {}) {
  await assertInstructorSubscriptionActive(instructorId);
  const courseId = String(body.courseId || "").trim();
  await requireEditableCourse(instructorId, courseId);

  const title = String(body.title || "").trim();
  if (!title) throw httpError(400, "Assessment title is required.");

  const dueDate = body.dueDate ? new Date(body.dueDate) : null;
  if (dueDate && Number.isNaN(dueDate.getTime())) {
    throw httpError(400, "Invalid dueDate.");
  }

  let moduleId = body.moduleId ? String(body.moduleId).trim() : null;
  if (moduleId) {
    const mod = await prisma.courseModule.findFirst({ where: { id: moduleId, courseId } });
    if (!mod) throw httpError(404, "Selected module does not belong to this course.");
  }

  return prisma.courseAssignment.create({
    data: {
      courseId,
      moduleId,
      title,
      description: body.description ? String(body.description).trim() : null,
      points: Math.max(1, Number(body.maxMarks ?? body.points ?? 100)),
      dueDate,
      attachmentUrl: body.attachmentUrl ? String(body.attachmentUrl).trim() : null,
      questions: normalizeAssessmentQuestions(body.questions),
    },
  });
}

export async function updateAssignment(instructorId, assignmentId, body = {}) {
  const existing = await prisma.courseAssignment.findFirst({
    where: { id: assignmentId, course: { instructorId } },
  });
  if (!existing) throw httpError(404, "Assessment / assignment not found.");

  const data = {};
  if (body.title !== undefined) {
    const t = String(body.title).trim();
    if (!t) throw httpError(400, "Title cannot be empty.");
    data.title = t;
  }
  if (body.description !== undefined) {
    data.description = body.description ? String(body.description).trim() : null;
  }
  if (body.maxMarks !== undefined || body.points !== undefined) {
    data.points = Math.max(1, Number(body.maxMarks ?? body.points ?? 100));
  }
  if (body.dueDate !== undefined) {
    if (!body.dueDate) {
      data.dueDate = null;
    } else {
      const d = new Date(body.dueDate);
      if (Number.isNaN(d.getTime())) throw httpError(400, "Invalid dueDate.");
      data.dueDate = d;
    }
  }
  if (body.attachmentUrl !== undefined) {
    data.attachmentUrl = body.attachmentUrl ? String(body.attachmentUrl).trim() : null;
  }
  if (body.questions !== undefined) {
    data.questions = normalizeAssessmentQuestions(body.questions);
  }
  if (body.moduleId !== undefined) {
    if (body.moduleId) {
      const mod = await prisma.courseModule.findFirst({
        where: { id: String(body.moduleId), courseId: existing.courseId },
      });
      if (!mod) throw httpError(404, "Selected module does not belong to this course.");
      data.moduleId = mod.id;
    } else {
      data.moduleId = null;
    }
  }

  return prisma.courseAssignment.update({ where: { id: assignmentId }, data });
}

export async function deleteAssignment(instructorId, assignmentId) {
  const existing = await prisma.courseAssignment.findFirst({
    where: { id: assignmentId, course: { instructorId } },
  });
  if (!existing) throw httpError(404, "Assignment not found.");

  await prisma.courseAssignment.delete({ where: { id: assignmentId } });
  return { id: assignmentId, deleted: true };
}

export async function gradeSubmission(instructorId, submissionId, body = {}) {
  const sub = await prisma.courseAssignmentSubmission.findFirst({
    where: {
      id: submissionId,
      assignment: { course: { instructorId } },
    },
    include: {
      assignment: { select: { title: true, points: true, courseId: true } },
    },
  });
  if (!sub) throw httpError(404, "Submission not found.");

  const marksAwarded = Number(body.marksAwarded);
  if (Number.isNaN(marksAwarded) || marksAwarded < 0) {
    throw httpError(400, "Marks must be a non-negative number.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.courseAssignmentSubmission.update({
      where: { id: submissionId },
      data: {
        marksAwarded,
        feedback: body.feedback ? String(body.feedback).trim() : null,
      },
    });

    await tx.notification.create({
      data: {
        recipientId: sub.studentId,
        title: `Assignment Graded: ${sub.assignment.title}`,
        message: `You received ${marksAwarded}/${sub.assignment.points} marks.`,
        type: "GENERAL",
        actionUrl: "/learner/assignments",
      },
    });

    return res;
  });

  return updated;
}

export async function listQuizzes(instructorId, query = {}) {
  const courses = await prisma.course.findMany({
    where: { instructorId },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, status: true },
  });

  const where = {
    course: { instructorId },
  };
  if (query.courseId) {
    where.courseId = String(query.courseId);
  }

  const quizzes = await prisma.courseQuiz.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      course: { select: { id: true, title: true } },
      questions: { orderBy: { sortOrder: "asc" } },
      _count: { select: { attempts: true } },
    },
  });

  return { courses, quizzes };
}

export async function createQuiz(instructorId, body = {}) {
  await assertInstructorSubscriptionActive(instructorId);
  const courseId = String(body.courseId || "").trim();
  await requireEditableCourse(instructorId, courseId);

  const title = String(body.title || "").trim();
  if (!title) throw httpError(400, "Quiz title is required.");

  let moduleId = body.moduleId ? String(body.moduleId).trim() : null;
  if (moduleId) {
    const mod = await prisma.courseModule.findFirst({ where: { id: moduleId, courseId } });
    if (!mod) throw httpError(404, "Selected module does not belong to this course.");
  }

  const normalizedQs = (Array.isArray(body.questions) ? body.questions : [])
    .filter((qq) => qq && String(qq.question || "").trim())
    .map((qq, qIdx) => normalizeQuizQuestionInput(qq, qIdx + 1));
  const totalMarks = normalizedQs.reduce((sum, qq) => sum + qq.marks, 0);

  return prisma.courseQuiz.create({
    data: {
      courseId,
      moduleId,
      title,
      description: body.description ? String(body.description).trim() : null,
      durationMinutes: Math.max(1, Number(body.durationMinutes || 15)),
      passingPercent: Math.min(100, Math.max(1, Number(body.passingPercent || 60))),
      questionCount: normalizedQs.length,
      totalMarks,
      questions: normalizedQs.length ? { create: normalizedQs } : undefined,
    },
    include: { questions: { orderBy: { sortOrder: "asc" } } },
  });
}

export async function updateQuiz(instructorId, quizId, body = {}) {
  const existing = await prisma.courseQuiz.findFirst({
    where: { id: quizId, course: { instructorId } },
  });
  if (!existing) throw httpError(404, "Quiz not found.");

  const data = {};
  if (body.title !== undefined) {
    const t = String(body.title).trim();
    if (!t) throw httpError(400, "Quiz title cannot be empty.");
    data.title = t;
  }
  if (body.description !== undefined) {
    data.description = body.description ? String(body.description).trim() : null;
  }
  if (body.durationMinutes !== undefined) {
    data.durationMinutes = Math.max(1, Number(body.durationMinutes || 15));
  }
  if (body.passingPercent !== undefined) {
    data.passingPercent = Math.min(100, Math.max(1, Number(body.passingPercent || 60)));
  }
  if (body.moduleId !== undefined) {
    if (body.moduleId) {
      const mod = await prisma.courseModule.findFirst({
        where: { id: String(body.moduleId), courseId: existing.courseId },
      });
      if (!mod) throw httpError(404, "Selected module does not belong to this course.");
      data.moduleId = mod.id;
    } else {
      data.moduleId = null;
    }
  }

  return prisma.$transaction(async (tx) => {
    if (Array.isArray(body.questions)) {
      await tx.courseQuizQuestion.deleteMany({ where: { quizId } });
      const normalizedQs = body.questions
        .filter((qq) => qq && String(qq.question || "").trim())
        .map((qq, qIdx) => normalizeQuizQuestionInput(qq, qIdx + 1));
      if (normalizedQs.length) {
        await tx.courseQuizQuestion.createMany({
          data: normalizedQs.map((qq) => ({ ...qq, quizId })),
        });
      }
      data.questionCount = normalizedQs.length;
      data.totalMarks = normalizedQs.reduce((sum, qq) => sum + qq.marks, 0);
    }

    return tx.courseQuiz.update({
      where: { id: quizId },
      data,
      include: { questions: { orderBy: { sortOrder: "asc" } } },
    });
  });
}

export async function deleteQuiz(instructorId, quizId) {
  const existing = await prisma.courseQuiz.findFirst({
    where: { id: quizId, course: { instructorId } },
  });
  if (!existing) throw httpError(404, "Quiz not found.");

  await prisma.courseQuiz.delete({ where: { id: quizId } });
  return { id: quizId, deleted: true };
}

export async function addQuizQuestion(instructorId, quizId, body = {}) {
  const quiz = await prisma.courseQuiz.findFirst({
    where: { id: quizId, course: { instructorId } },
  });
  if (!quiz) throw httpError(404, "Quiz not found.");

  const normalized = normalizeQuizQuestionInput(body, 1);

  return prisma.$transaction(async (tx) => {
    const maxSort = await tx.courseQuizQuestion.aggregate({
      where: { quizId },
      _max: { sortOrder: true },
    });

    const created = await tx.courseQuizQuestion.create({
      data: {
        quizId,
        question: normalized.question,
        type: normalized.type,
        options: normalized.options,
        correctAnswer: normalized.correctAnswer,
        marks: normalized.marks,
        sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
      },
    });

    const agg = await tx.courseQuizQuestion.aggregate({
      where: { quizId },
      _count: { id: true },
      _sum: { marks: true },
    });

    await tx.courseQuiz.update({
      where: { id: quizId },
      data: {
        questionCount: agg._count.id || 0,
        totalMarks: agg._sum.marks || 0,
      },
    });

    return created;
  });
}

export async function updateQuizQuestion(instructorId, questionId, body = {}) {
  const q = await prisma.courseQuizQuestion.findFirst({
    where: { id: questionId, quiz: { course: { instructorId } } },
  });
  if (!q) throw httpError(404, "Question not found.");

  const normalized = normalizeQuizQuestionInput(
    {
      question: body.question ?? q.question,
      type: body.type ?? q.type,
      options: body.options ?? q.options,
      correctAnswer: body.correctAnswer ?? q.correctAnswer,
      marks: body.marks ?? q.marks,
      sortOrder: body.sortOrder ?? q.sortOrder,
    },
    q.sortOrder
  );

  return prisma.$transaction(async (tx) => {
    const updated = await tx.courseQuizQuestion.update({
      where: { id: questionId },
      data: {
        question: normalized.question,
        type: normalized.type,
        options: normalized.options,
        correctAnswer: normalized.correctAnswer,
        marks: normalized.marks,
      },
    });

    const agg = await tx.courseQuizQuestion.aggregate({
      where: { quizId: q.quizId },
      _count: { id: true },
      _sum: { marks: true },
    });

    await tx.courseQuiz.update({
      where: { id: q.quizId },
      data: {
        questionCount: agg._count.id || 0,
        totalMarks: agg._sum.marks || 0,
      },
    });

    return updated;
  });
}

export async function deleteQuizQuestion(instructorId, questionId) {
  const q = await prisma.courseQuizQuestion.findFirst({
    where: { id: questionId, quiz: { course: { instructorId } } },
  });
  if (!q) throw httpError(404, "Question not found.");

  await prisma.$transaction(async (tx) => {
    await tx.courseQuizQuestion.delete({ where: { id: questionId } });
    const agg = await tx.courseQuizQuestion.aggregate({
      where: { quizId: q.quizId },
      _count: { id: true },
      _sum: { marks: true },
    });
    await tx.courseQuiz.update({
      where: { id: q.quizId },
      data: {
        questionCount: agg._count.id || 0,
        totalMarks: agg._sum.marks || 0,
      },
    });
  });

  return { id: questionId, deleted: true };
}

export async function listLiveSessions(instructorId) {
  const [courses, sessions] = await Promise.all([
    prisma.course.findMany({
      where: { instructorId },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true },
    }),
    prisma.courseLiveSession.findMany({
      where: { instructorId },
      orderBy: { scheduledAt: "asc" },
      include: { course: { select: { id: true, title: true } } },
    }),
  ]);

  return { courses, sessions };
}

export async function createLiveSession(instructorId, body = {}) {
  const courseId = String(body.courseId || "").trim();
  const course = await requireOwnedCourse(instructorId, courseId);

  const title = String(body.title || "").trim();
  const meetingUrl = String(body.meetingUrl || "").trim();
  const scheduledAt = new Date(body.scheduledAt);

  if (!title) throw httpError(400, "Session title is required.");
  if (!meetingUrl) throw httpError(400, "Meeting URL is required.");
  if (Number.isNaN(scheduledAt.getTime())) throw httpError(400, "Valid date & time required.");

  const enrollments = await prisma.courseEnrollment.findMany({
    where: { courseId },
    select: { studentId: true },
  });

  return prisma.$transaction(async (tx) => {
    const created = await tx.courseLiveSession.create({
      data: {
        courseId,
        instructorId,
        title,
        description: body.description ? String(body.description).trim() : null,
        platform: body.platform ? String(body.platform).trim().toUpperCase() : "GOOGLE_MEET",
        meetingUrl,
        scheduledAt,
        durationMinutes: Math.max(10, Number(body.durationMinutes || 60)),
        status: "SCHEDULED",
      },
    });

    if (enrollments.length) {
      await tx.notification.createMany({
        data: enrollments.map((e) => ({
          recipientId: e.studentId,
          title: `Live Class Scheduled: ${title}`,
          message: `${course.title} live session on ${scheduledAt.toLocaleString()}.`,
          type: "CLASS_REMINDER",
          actionUrl: "/learner/live-classes",
        })),
      });
    }

    return created;
  });
}

export async function updateLiveSessionStatus(instructorId, sessionId, status) {
  const existing = await prisma.courseLiveSession.findFirst({
    where: { id: sessionId, instructorId },
  });
  if (!existing) throw httpError(404, "Live session not found.");

  const nextStatus = String(status || "").trim().toUpperCase();
  if (!["SCHEDULED", "LIVE", "COMPLETED", "CANCELLED"].includes(nextStatus)) {
    throw httpError(400, "Invalid live session status.");
  }

  return prisma.courseLiveSession.update({
    where: { id: sessionId },
    data: { status: nextStatus },
  });
}

export async function deleteLiveSession(instructorId, sessionId) {
  const existing = await prisma.courseLiveSession.findFirst({
    where: { id: sessionId, instructorId },
  });
  if (!existing) throw httpError(404, "Live session not found.");

  await prisma.courseLiveSession.delete({ where: { id: sessionId } });
  return { id: sessionId, deleted: true };
}

export async function listDiscussions(instructorId, query = {}) {
  const courses = await prisma.course.findMany({
    where: { instructorId },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  const where = {
    course: { instructorId },
  };
  if (query.courseId) where.courseId = String(query.courseId);

  const discussions = await prisma.courseDiscussion.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      course: { select: { id: true, title: true } },
      author: { select: { id: true, name: true, role: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { id: true, name: true, role: true } } },
      },
    },
  });

  return { courses, discussions };
}

export async function replyDiscussion(instructorId, discussionId, body) {
  const discussion = await prisma.courseDiscussion.findFirst({
    where: { id: discussionId, course: { instructorId } },
  });
  if (!discussion) throw httpError(404, "Discussion thread not found.");

  const cleanBody = String(body || "").trim();
  if (!cleanBody) throw httpError(400, "Reply message is required.");

  return prisma.courseDiscussionReply.create({
    data: {
      discussionId,
      authorId: instructorId,
      body: cleanBody,
    },
    include: { author: { select: { id: true, name: true, role: true } } },
  });
}

export async function resolveDiscussion(instructorId, discussionId, isResolved) {
  const discussion = await prisma.courseDiscussion.findFirst({
    where: { id: discussionId, course: { instructorId } },
  });
  if (!discussion) throw httpError(404, "Discussion thread not found.");

  return prisma.courseDiscussion.update({
    where: { id: discussionId },
    data: { isResolved: Boolean(isResolved) },
  });
}

export async function listCertificates(instructorId) {
  const [certs, completedEnrollments] = await Promise.all([
    prisma.courseCertificate.findMany({
      where: { course: { instructorId } },
      orderBy: { issuedAt: "desc" },
      include: {
        learner: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true, category: { select: { name: true } } } },
      },
    }),
    prisma.courseEnrollment.findMany({
      where: {
        course: { instructorId },
        OR: [{ progressPercent: { gte: 100 } }, { completedAt: { not: null } }],
        certificate: null,
      },
      include: {
        student: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } },
      },
    }),
  ]);

  return {
    certificates: certs.map((c) => ({
      id: c.id,
      certificateNumber: c.certificateNumber,
      issuedAt: c.issuedAt,
      learnerName: c.learner?.name || "Learner",
      learnerEmail: c.learner?.email || "",
      courseTitle: c.course?.title || "Course",
      category: c.course?.category?.name || "General",
    })),
    unissued: completedEnrollments.map((e) => ({
      enrollmentId: e.id,
      courseId: e.courseId,
      learnerId: e.studentId,
      learnerName: e.student?.name || "Learner",
      learnerEmail: e.student?.email || "",
      courseTitle: e.course?.title || "Course",
      completedAt: e.completedAt || e.lastAccessedAt,
    })),
  };
}

export async function issueCertificate(instructorId, courseId, learnerId) {
  const course = await requireOwnedCourse(instructorId, courseId);
  const enrollment = await prisma.courseEnrollment.findUnique({
    where: { courseId_studentId: { courseId, studentId: learnerId } },
    include: { certificate: true },
  });

  if (!enrollment) {
    throw httpError(404, "Learner is not enrolled in this course.");
  }
  if (enrollment.certificate) {
    return enrollment.certificate;
  }

  return prisma.$transaction(async (tx) => {
    const cert = await tx.courseCertificate.create({
      data: {
        enrollmentId: enrollment.id,
        courseId,
        learnerId,
        certificateNumber: `CERT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      },
    });

    await tx.notification.create({
      data: {
        recipientId: learnerId,
        title: `Certificate Issued — ${course.title}`,
        message: `Your instructor issued certificate ${cert.certificateNumber} for "${course.title}".`,
        type: "ANNOUNCEMENT",
        actionUrl: "/learner/certificates",
      },
    });

    return cert;
  });
}

// =========================================================================
// INSTRUCTOR SUPPORT REPORTS (SENT TO SUPER ADMIN)
// =========================================================================

const SUPPORT_REPORT_INCLUDE = {
  institution: { select: { id: true, name: true, code: true, email: true } },
  submittedBy: { select: { id: true, name: true, email: true, role: true } },
  attachments: true,
  replies: {
    orderBy: { createdAt: "asc" },
    include: {
      author: { select: { id: true, name: true, email: true, role: true } },
    },
  },
};

export async function uploadInstructorSupportFile(instructorId, { fileName, mimeType, buffer }) {
  const user = await prisma.user.findUnique({
    where: { id: instructorId },
    select: { id: true, role: true, isActive: true },
  });
  if (!user || !user.isActive || user.role !== "INSTRUCTOR") {
    throw httpError(403, "Only active instructors can upload support attachments.");
  }

  return saveSupportAttachmentUpload({ fileName, mimeType, buffer });
}

export async function listInstructorSupportReports(instructorId) {
  return prisma.supportReport.findMany({
    where: { submittedById: instructorId },
    orderBy: { createdAt: "desc" },
    include: SUPPORT_REPORT_INCLUDE,
  });
}

export async function getInstructorSupportReport(instructorId, reportId) {
  const report = await prisma.supportReport.findFirst({
    where: { id: reportId, submittedById: instructorId },
    include: SUPPORT_REPORT_INCLUDE,
  });
  if (!report) {
    throw httpError(404, "Support report not found.");
  }
  return report;
}

export async function submitInstructorSupportReport(instructorId, body = {}) {
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId: instructorId },
    select: { institutionId: true },
  });

  const attachments = Array.isArray(body.attachments)
    ? body.attachments
        .filter((a) => a && (a.fileUrl || a.url || a.dataUrl))
        .map((a) => ({
          fileName: String(a.fileName || a.name || "attachment"),
          mimeType: String(a.mimeType || a.type || "application/octet-stream"),
          sizeBytes: Math.max(0, Math.trunc(Number(a.sizeBytes ?? a.size ?? 0) || 0)),
          fileUrl: String(a.fileUrl || a.url || a.dataUrl || ""),
        }))
    : [];

  return createSupportReport({
    institutionId: profile?.institutionId || null,
    submittedById: instructorId,
    category: body.category,
    priority: body.priority || "MEDIUM",
    subject: body.subject,
    description: body.description,
    attachments,
  });
}
