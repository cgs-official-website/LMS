import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../../../config/database.js";
import { httpError } from "../superadmin.utils.js";
import {
  ALL_SCOPED_MODULES,
  DEFAULT_INSTRUCTOR_MODULES,
  PANEL_MODULES,
  hasAnyModuleAccess,
  hasModuleAccess,
} from "./planCatalog.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_ROOT = path.resolve(__dirname, "../../../../uploads");
const COURSE_UPLOAD_DIR = path.join(UPLOADS_ROOT, "courses");

function sumLocalUploadBytes(urls = []) {
  let bytes = 0;
  for (const url of urls) {
    if (!url || typeof url !== "string") continue;
    let fullPath = null;
    if (url.startsWith("/api/public/course-files/")) {
      const fileName = path.basename(url.slice("/api/public/course-files/".length));
      fullPath = path.join(COURSE_UPLOAD_DIR, fileName);
    } else if (url.startsWith("/uploads/")) {
      const relPath = url.slice("/uploads/".length).replace(/^[/\\]+/, "");
      fullPath = path.resolve(UPLOADS_ROOT, relPath);
      if (!fullPath.startsWith(UPLOADS_ROOT)) fullPath = null;
    }
    if (!fullPath) continue;
    try {
      const stat = fs.statSync(fullPath);
      if (stat.isFile()) bytes += stat.size;
    } catch {
      // Ignore missing or external files
    }
  }
  return bytes;
}

function bytesToGb(bytes) {
  return Number((Number(bytes || 0) / (1024 ** 3)).toFixed(4));
}

export async function getInstitutionSubscriptionContext(institutionId) {
  if (!institutionId) {
    return {
      scope: "INSTITUTION",
      hasActiveSubscription: false,
      status: "NONE",
      planName: null,
      enabledModules: [],
      limits: { students: 0, teachers: 0, storageGb: 0, courses: 0, durationDays: 0 },
      usage: { students: 0, teachers: 0, storageGb: 0, storageBytes: 0, courses: 0 },
      remaining: { students: 0, teachers: 0, storageGb: 0, courses: 0 },
    };
  }

  const now = new Date();
  // Automatically expire any overdue active subscription rows in PostgreSQL
  await prisma.institutionSubscription.updateMany({
    where: { institutionId, status: "ACTIVE", expiryDate: { lt: now } },
    data: { status: "EXPIRED" },
  });

  const [
    activeSub,
    latestSub,
    latestPayment,
    institutionRow,
    studentsUsed,
    teachersUsed,
    coursesUsed,
    teacherCoursesUsed,
    supportBytesAgg,
    courseAssets,
    teacherMaterialAssets,
  ] = await Promise.all([
    prisma.institutionSubscription.findFirst({
      where: { institutionId, status: "ACTIVE", expiryDate: { gte: now } },
      orderBy: { expiryDate: "desc" },
      include: { plan: true },
    }),
    prisma.institutionSubscription.findFirst({
      where: { institutionId },
      orderBy: { createdAt: "desc" },
      include: { plan: true },
    }),
    prisma.paymentTransaction.findFirst({
      where: { institutionId, type: "INSTITUTION_SUBSCRIPTION" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        transactionCode: true,
        status: true,
        amount: true,
        currency: true,
        method: true,
        gatewayRef: true,
        remarks: true,
        paidAt: true,
        createdAt: true,
      },
    }),
    prisma.institution.findUnique({
      where: { id: institutionId },
      select: { logoUrl: true },
    }),
    prisma.studentProfile.count({ where: { institutionId, isRemoved: false } }),
    prisma.teacherProfile.count({ where: { institutionId, isRemoved: false } }),
    prisma.course.count({ where: { institutionId } }),
    prisma.teacherCourse.count({ where: { teacher: { institutionId } } }).catch(() => 0),
    prisma.supportAttachment.aggregate({
      _sum: { sizeBytes: true },
      where: { report: { institutionId } },
    }),
    prisma.course.findMany({
      where: { institutionId },
      select: {
        thumbnailUrl: true,
        materials: { select: { fileUrl: true } },
        modules: { select: { lessons: { select: { videoUrl: true } } } },
        assignments: { select: { attachmentUrl: true } },
      },
    }),
    prisma.teacherCourseMaterial
      .findMany({
        where: { lesson: { chapter: { course: { teacher: { institutionId } } } } },
        select: { fileUrl: true },
      })
      .catch(() => []),
  ]);

  const urls = [];
  if (institutionRow?.logoUrl) urls.push(institutionRow.logoUrl);
  for (const m of teacherMaterialAssets) {
    if (m.fileUrl) urls.push(m.fileUrl);
  }
  for (const c of courseAssets) {
    if (c.thumbnailUrl) urls.push(c.thumbnailUrl);
    for (const m of c.materials || []) urls.push(m.fileUrl);
    for (const a of c.assignments || []) urls.push(a.attachmentUrl);
    for (const mod of c.modules || []) {
      for (const l of mod.lessons || []) urls.push(l.videoUrl);
    }
  }
  const storageBytes = Number(supportBytesAgg._sum.sizeBytes || 0) + sumLocalUploadBytes(urls);
  const storageUsedGb = bytesToGb(storageBytes);
  const totalCoursesUsed = coursesUsed + teacherCoursesUsed;

  const sub = activeSub || latestSub;
  if (!sub) {
    return {
      scope: "INSTITUTION",
      institutionId,
      hasActiveSubscription: false,
      status: "NONE",
      planName: null,
      enabledModules: [],
      limits: { students: 0, teachers: 0, storageGb: 0, courses: 0, durationDays: 0 },
      usage: { students: studentsUsed, teachers: teachersUsed, storageGb: storageUsedGb, storageBytes, courses: totalCoursesUsed },
      remaining: { students: 0, teachers: 0, storageGb: 0, courses: 0 },
    };
  }

  const isExpired = sub.expiryDate && new Date(sub.expiryDate) < now;
  const hasActive = Boolean(activeSub);
  const studentLimit = Number(sub.plan?.studentLimit ?? sub.studentLimit ?? 0);
  const teacherLimit = Number(sub.plan?.teacherLimit ?? sub.teacherLimit ?? 0);
  const storageLimitGb = Number(sub.plan?.storageLimitGb ?? sub.storageLimitGb ?? 0);
  const courseLimit = Number(sub.plan?.courseLimit ?? sub.courseLimit ?? 0);
  const durationDays = Number(sub.plan?.durationDays ?? 30);
  const configuredModules = Array.isArray(sub.plan?.modules)
    ? sub.plan.modules
    : Array.isArray(sub.selectedModules)
    ? sub.selectedModules
    : [];
  const enabledModules = hasActive ? configuredModules : [];

  return {
    scope: "INSTITUTION",
    institutionId,
    subscriptionId: sub.id,
    planId: sub.planId,
    planName: sub.plan?.name || "Custom Plan",
    institutionType: sub.institutionType || sub.plan?.institutionType || "College",
    billingDuration: sub.billingDuration || sub.plan?.billingDuration || "MONTHLY",
    durationDays,
    price: Number(sub.customPrice ?? sub.plan?.price ?? 0),
    status: isExpired && sub.status === "ACTIVE" ? "EXPIRED" : sub.status,
    hasActiveSubscription: hasActive,
    startDate: sub.startDate,
    expiryDate: sub.expiryDate,
    daysRemaining: sub.expiryDate
      ? Math.max(0, Math.ceil((new Date(sub.expiryDate).getTime() - now.getTime()) / 86400000))
      : 0,
    enabledModules,
    configuredModules,
    latestPayment: latestPayment || null,
    requestedCourses: sub.requestedCourses || "",
    requestedModules: sub.requestedModules || "",
    limits: {
      students: studentLimit,
      teachers: teacherLimit,
      storageGb: storageLimitGb,
      courses: courseLimit,
      durationDays,
    },
    usage: {
      students: studentsUsed,
      teachers: teachersUsed,
      storageGb: storageUsedGb,
      storageBytes,
      courses: totalCoursesUsed,
    },
    remaining: {
      students: Math.max(0, studentLimit - studentsUsed),
      teachers: Math.max(0, teacherLimit - teachersUsed),
      storageGb: Math.max(0, Number((storageLimitGb - storageUsedGb).toFixed(4))),
      courses: Math.max(0, courseLimit - totalCoursesUsed),
    },
    panelModulesCatalog: PANEL_MODULES,
  };
}

export async function getInstructorSubscriptionContext(userId) {
  const now = new Date();
  const [activeSub, latestSub, coursesUsed, instructorReq, courseAssets] = await Promise.all([
    prisma.instructorSubscription.findFirst({
      where: { userId, status: "ACTIVE", expiryDate: { gte: now } },
      orderBy: { expiryDate: "desc" },
      include: { plan: true },
    }),
    prisma.instructorSubscription.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { plan: true },
    }),
    prisma.course.count({ where: { instructorId: userId } }),
    prisma.instructorRequest.findFirst({
      where: { createdUserId: userId },
      select: { documentSize: true },
    }),
    prisma.course.findMany({
      where: { instructorId: userId },
      select: {
        thumbnailUrl: true,
        materials: { select: { fileUrl: true } },
        modules: { select: { lessons: { select: { videoUrl: true } } } },
        assignments: { select: { attachmentUrl: true } },
      },
    }),
  ]);

  const urls = [];
  for (const c of courseAssets) {
    if (c.thumbnailUrl) urls.push(c.thumbnailUrl);
    for (const m of c.materials || []) urls.push(m.fileUrl);
    for (const a of c.assignments || []) urls.push(a.attachmentUrl);
    for (const mod of c.modules || []) {
      for (const l of mod.lessons || []) urls.push(l.videoUrl);
    }
  }
  const storageBytes = Number(instructorReq?.documentSize || 0) + sumLocalUploadBytes(urls);
  const storageUsedGb = bytesToGb(storageBytes);

  const sub = activeSub || latestSub;
  if (!sub) {
    return {
      scope: "INSTRUCTOR",
      userId,
      hasActiveSubscription: false,
      status: "NONE",
      planName: null,
      enabledModules: [...DEFAULT_INSTRUCTOR_MODULES],
      defaultModules: [...DEFAULT_INSTRUCTOR_MODULES],
      limits: { courses: 0, storageGb: 0, durationDays: 0 },
      usage: { courses: coursesUsed, storageGb: storageUsedGb, storageBytes },
      remaining: { courses: 0, storageGb: 0 },
    };
  }

  const isExpired = sub.expiryDate && new Date(sub.expiryDate) < now;
  const courseLimit = Number(sub.plan?.courseLimit ?? sub.courseLimit ?? 0);
  const storageLimitGb = Number(sub.plan?.storageLimitGb ?? sub.storageLimitGb ?? 0);
  const durationDays = Number(sub.plan?.durationDays ?? 30);
  // Default instructor modules are always included across every instructor subscription plan
  const enabledModules = [...DEFAULT_INSTRUCTOR_MODULES];

  return {
    scope: "INSTRUCTOR",
    userId,
    subscriptionId: sub.id,
    planId: sub.planId,
    planName: sub.plan?.name || "Instructor Plan",
    billingDuration: sub.billingDuration || sub.plan?.billingDuration || "MONTHLY",
    durationDays,
    price: Number(sub.customPrice ?? sub.plan?.price ?? 0),
    status: isExpired && sub.status === "ACTIVE" ? "EXPIRED" : sub.status,
    hasActiveSubscription: Boolean(activeSub),
    startDate: sub.startDate,
    expiryDate: sub.expiryDate,
    daysRemaining: sub.expiryDate
      ? Math.max(0, Math.ceil((new Date(sub.expiryDate).getTime() - now.getTime()) / 86400000))
      : 0,
    enabledModules,
    defaultModules: [...DEFAULT_INSTRUCTOR_MODULES],
    limits: {
      courses: courseLimit,
      storageGb: storageLimitGb,
      durationDays,
    },
    usage: {
      courses: coursesUsed,
      storageGb: storageUsedGb,
      storageBytes,
    },
    remaining: {
      courses: Math.max(0, courseLimit - coursesUsed),
      storageGb: Math.max(0, Number((storageLimitGb - storageUsedGb).toFixed(4))),
    },
  };
}

export async function getSubscriptionContextForUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      institutionAdminProfile: { select: { institutionId: true } },
      teacherProfile: { select: { institutionId: true } },
      studentProfile: { select: { institutionId: true } },
    },
  });
  if (!user) throw httpError(404, "User not found.");

  if (user.role === "SUPER_ADMIN") {
    return {
      scope: "PLATFORM",
      hasActiveSubscription: true,
      status: "ACTIVE",
      planName: "Super Admin Unrestricted",
      enabledModules: ALL_SCOPED_MODULES,
      panelModulesCatalog: PANEL_MODULES,
    };
  }

  if (user.role === "INSTRUCTOR") {
    return getInstructorSubscriptionContext(user.id);
  }

  const institutionId =
    user.institutionAdminProfile?.institutionId ||
    user.teacherProfile?.institutionId ||
    user.studentProfile?.institutionId ||
    null;

  if (institutionId) {
    return getInstitutionSubscriptionContext(institutionId);
  }

  return {
    scope: user.role,
    hasActiveSubscription: false,
    status: "NONE",
    planName: null,
    enabledModules: [],
    panelModulesCatalog: PANEL_MODULES,
  };
}

export function requireInstitutionModule(requiredModule) {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.role === "SUPER_ADMIN") return next();
      if (req.user.role !== "INSTITUTION_ADMIN") return next();

      const profile = await prisma.institutionAdminProfile.findUnique({
        where: { userId: req.user.id },
        select: { institutionId: true },
      });
      if (!profile?.institutionId) {
        return res.status(403).json({ message: "No institution profile linked to this account." });
      }

      const ctx = await getInstitutionSubscriptionContext(profile.institutionId);
      if (ctx.status === "NONE") {
        // Legacy institutions without any subscription record are not blocked; once subscribed, enforce strictly
        return next();
      }
      if (!ctx.hasActiveSubscription) {
        return res.status(403).json({
          code: "SUBSCRIPTION_INACTIVE",
          message: `Your institution subscription is ${ctx.status}. Complete payment or renew your plan to unlock modules.`,
        });
      }
      if (requiredModule && !hasAnyModuleAccess(ctx.enabledModules, requiredModule)) {
        const label = Array.isArray(requiredModule) ? requiredModule.join(" / ") : requiredModule;
        return res.status(403).json({
          code: "MODULE_RESTRICTED",
          message: `Your active subscription plan (${ctx.planName}) does not include "${label}".`,
        });
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export async function assertCourseCreationWithinLimit({ instructorId, institutionId }) {
  if (institutionId) {
    const instCtx = await getInstitutionSubscriptionContext(institutionId);
    if (instCtx.status !== "NONE") {
      if (!instCtx.hasActiveSubscription) {
        throw httpError(
          403,
          `Institution subscription is ${instCtx.status}. Renew the subscription before creating courses.`
        );
      }
      if (instCtx.limits.courses > 0 && instCtx.usage.courses >= instCtx.limits.courses) {
        throw httpError(
          403,
          `Institution course limit (${instCtx.limits.courses}) reached on "${instCtx.planName}".`
        );
      }
    }
  }

  if (instructorId) {
    const instCtx = await getInstructorSubscriptionContext(instructorId);
    if (instCtx.status !== "NONE") {
      if (!instCtx.hasActiveSubscription) {
        throw httpError(
          403,
          `Instructor subscription is ${instCtx.status}. An active instructor subscription is required.`
        );
      }
      if (instCtx.limits.courses > 0 && instCtx.usage.courses >= instCtx.limits.courses) {
        throw httpError(
          403,
          `Instructor course limit (${instCtx.limits.courses}) reached on "${instCtx.planName}". Upgrade your plan to create more courses.`
        );
      }
    }
  }
}

export async function assertInstructorSubscriptionActive(instructorId) {
  if (!instructorId) return;
  const ctx = await getInstructorSubscriptionContext(instructorId);
  if (ctx.status !== "NONE" && !ctx.hasActiveSubscription) {
    throw httpError(
      403,
      `Your instructor subscription is ${ctx.status}. Renew or activate your plan to continue.`
    );
  }
}

export async function assertStudentCreationWithinLimit({ institutionId, additionalCount = 1 }) {
  if (!institutionId) return;
  const ctx = await getInstitutionSubscriptionContext(institutionId);
  if (ctx.status === "NONE") return;

  if (!ctx.hasActiveSubscription) {
    throw httpError(
      403,
      `Institution subscription is ${ctx.status}. Renew or activate a plan before adding students.`
    );
  }
  const limit = Number(ctx.limits?.students || 0);
  const current = Number(ctx.usage?.students || 0);
  if (limit > 0 && current + additionalCount > limit) {
    throw httpError(
      403,
      `Student limit (${limit}) reached on "${ctx.planName}". Upgrade your plan to add more students.`
    );
  }
}

export async function assertTeacherCreationWithinLimit({ institutionId, additionalCount = 1 }) {
  if (!institutionId) return;
  const ctx = await getInstitutionSubscriptionContext(institutionId);
  if (ctx.status === "NONE") return;

  if (!ctx.hasActiveSubscription) {
    throw httpError(
      403,
      `Institution subscription is ${ctx.status}. Renew or activate a plan before adding teachers.`
    );
  }
  const limit = Number(ctx.limits?.teachers || 0);
  const current = Number(ctx.usage?.teachers || 0);
  if (limit > 0 && current + additionalCount > limit) {
    throw httpError(
      403,
      `Teacher limit (${limit}) reached on "${ctx.planName}". Upgrade your plan to add more teachers.`
    );
  }
}

export async function assertStorageWithinLimit({ institutionId, instructorId, additionalBytes = 0 }) {
  if (institutionId) {
    const instCtx = await getInstitutionSubscriptionContext(institutionId);
    if (instCtx.status !== "NONE") {
      if (!instCtx.hasActiveSubscription) {
        throw httpError(
          403,
          `Institution subscription is ${instCtx.status}. Renew or activate your plan before uploading files.`
        );
      }
      const instLimitGb = Number(instCtx.limits?.storageGb || 0);
      if (instLimitGb > 0) {
        const limitBytes = instLimitGb * (1024 ** 3);
        const currentBytes = Number(instCtx.usage?.storageBytes || 0);
        const incomingBytes = Math.max(0, Number(additionalBytes || 0));
        if (currentBytes + incomingBytes > limitBytes) {
          throw httpError(
            403,
            `Storage limit (${instLimitGb} GB) exceeded for "${instCtx.planName}". Used: ${instCtx.usage.storageGb} GB.`
          );
        }
      }
    }
  }

  if (!instructorId) return;
  const ctx = await getInstructorSubscriptionContext(instructorId);
  if (ctx.status === "NONE") return;

  if (!ctx.hasActiveSubscription) {
    throw httpError(
      403,
      `Your instructor subscription is ${ctx.status}. Renew or activate your plan before uploading files.`
    );
  }

  const limitGb = Number(ctx.limits?.storageGb || 0);
  if (limitGb <= 0) return;

  const limitBytes = limitGb * (1024 ** 3);
  const currentBytes = Number(ctx.usage?.storageBytes || 0);
  const incomingBytes = Math.max(0, Number(additionalBytes || 0));

  if (currentBytes + incomingBytes > limitBytes) {
    throw httpError(
      403,
      `Storage limit (${limitGb} GB) exceeded for your subscription plan (${ctx.planName}). Used: ${ctx.usage.storageGb} GB.`
    );
  }
}
