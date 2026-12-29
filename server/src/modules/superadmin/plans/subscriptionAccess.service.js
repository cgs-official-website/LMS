import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../../../config/database.js";
import { httpError } from "../superadmin.utils.js";
import { ALL_SCOPED_MODULES, PANEL_MODULES, hasModuleAccess } from "./planCatalog.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COURSE_UPLOAD_DIR = path.resolve(__dirname, "../../../../uploads/courses");

function sumLocalCourseFileBytes(urls = []) {
  let bytes = 0;
  for (const url of urls) {
    if (!url || typeof url !== "string") continue;
    const prefix = "/api/public/course-files/";
    if (!url.startsWith(prefix)) continue;
    const fileName = path.basename(url.slice(prefix.length));
    const fullPath = path.join(COURSE_UPLOAD_DIR, fileName);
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
      limits: { students: 0, teachers: 0, storageGb: 0, courses: 0 },
      usage: { students: 0, teachers: 0, storageGb: 0, storageBytes: 0, courses: 0 },
      remaining: { students: 0, teachers: 0, storageGb: 0, courses: 0 },
    };
  }

  const now = new Date();
  const [activeSub, latestSub, studentsUsed, teachersUsed, coursesUsed, supportBytesAgg, courseAssets] =
    await Promise.all([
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
      prisma.studentProfile.count({ where: { institutionId } }),
      prisma.teacherProfile.count({ where: { institutionId } }),
      prisma.course.count({ where: { institutionId } }),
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
  const storageBytes = Number(supportBytesAgg._sum.sizeBytes || 0) + sumLocalCourseFileBytes(urls);
  const storageUsedGb = bytesToGb(storageBytes);

  const sub = activeSub || latestSub;
  if (!sub) {
    return {
      scope: "INSTITUTION",
      institutionId,
      hasActiveSubscription: false,
      status: "NONE",
      planName: null,
      enabledModules: [],
      limits: { students: 0, teachers: 0, storageGb: 0, courses: 0 },
      usage: { students: studentsUsed, teachers: teachersUsed, storageGb: storageUsedGb, storageBytes, courses: coursesUsed },
      remaining: { students: 0, teachers: 0, storageGb: 0, courses: 0 },
    };
  }

  const isExpired = sub.expiryDate && new Date(sub.expiryDate) < now;
  const hasActive = Boolean(activeSub);
  const studentLimit = Number(sub.studentLimit ?? sub.plan?.studentLimit ?? 0);
  const teacherLimit = Number(sub.teacherLimit ?? sub.plan?.teacherLimit ?? 0);
  const storageLimitGb = Number(sub.storageLimitGb ?? sub.plan?.storageLimitGb ?? 0);
  const courseLimit = Number(sub.courseLimit ?? sub.plan?.courseLimit ?? 0);
  const enabledModules =
    Array.isArray(sub.selectedModules) && sub.selectedModules.length
      ? sub.selectedModules
      : Array.isArray(sub.plan?.modules)
      ? sub.plan.modules
      : [];

  return {
    scope: "INSTITUTION",
    institutionId,
    subscriptionId: sub.id,
    planId: sub.planId,
    planName: sub.plan?.name || "Custom Plan",
    institutionType: sub.institutionType || sub.plan?.institutionType || "College",
    billingDuration: sub.billingDuration || sub.plan?.billingDuration || "MONTHLY",
    price: Number(sub.customPrice ?? sub.plan?.price ?? 0),
    status: isExpired && sub.status === "ACTIVE" ? "EXPIRED" : sub.status,
    hasActiveSubscription: hasActive,
    startDate: sub.startDate,
    expiryDate: sub.expiryDate,
    daysRemaining: sub.expiryDate
      ? Math.max(0, Math.ceil((new Date(sub.expiryDate).getTime() - now.getTime()) / 86400000))
      : 0,
    enabledModules,
    requestedCourses: sub.requestedCourses || "",
    requestedModules: sub.requestedModules || "",
    limits: {
      students: studentLimit,
      teachers: teacherLimit,
      storageGb: storageLimitGb,
      courses: courseLimit,
    },
    usage: {
      students: studentsUsed,
      teachers: teachersUsed,
      storageGb: storageUsedGb,
      storageBytes,
      courses: coursesUsed,
    },
    remaining: {
      students: Math.max(0, studentLimit - studentsUsed),
      teachers: Math.max(0, teacherLimit - teachersUsed),
      storageGb: Math.max(0, Number((storageLimitGb - storageUsedGb).toFixed(4))),
      courses: Math.max(0, courseLimit - coursesUsed),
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
  const storageBytes = Number(instructorReq?.documentSize || 0) + sumLocalCourseFileBytes(urls);
  const storageUsedGb = bytesToGb(storageBytes);

  const sub = activeSub || latestSub;
  if (!sub) {
    return {
      scope: "INSTRUCTOR",
      userId,
      hasActiveSubscription: false,
      status: "NONE",
      planName: null,
      enabledModules: [],
      limits: { courses: 0, storageGb: 0 },
      usage: { courses: coursesUsed, storageGb: storageUsedGb, storageBytes },
      remaining: { courses: 0, storageGb: 0 },
    };
  }

  const isExpired = sub.expiryDate && new Date(sub.expiryDate) < now;
  const courseLimit = Number(sub.courseLimit ?? sub.plan?.courseLimit ?? 0);
  const storageLimitGb = Number(sub.storageLimitGb ?? sub.plan?.storageLimitGb ?? 0);
  const enabledModules = Array.isArray(sub.plan?.modules) ? sub.plan.modules : [];

  return {
    scope: "INSTRUCTOR",
    userId,
    subscriptionId: sub.id,
    planId: sub.planId,
    planName: sub.plan?.name || "Instructor Plan",
    billingDuration: sub.billingDuration || sub.plan?.billingDuration || "MONTHLY",
    price: Number(sub.customPrice ?? sub.plan?.price ?? 0),
    status: isExpired && sub.status === "ACTIVE" ? "EXPIRED" : sub.status,
    hasActiveSubscription: Boolean(activeSub),
    startDate: sub.startDate,
    expiryDate: sub.expiryDate,
    daysRemaining: sub.expiryDate
      ? Math.max(0, Math.ceil((new Date(sub.expiryDate).getTime() - now.getTime()) / 86400000))
      : 0,
    enabledModules,
    limits: {
      courses: courseLimit,
      storageGb: storageLimitGb,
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
      if (!profile) {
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
          message: `Your institution subscription is ${ctx.status}. Renew or activate a plan to access this module.`,
        });
      }
      if (ctx.enabledModules.length && !hasModuleAccess(ctx.enabledModules, requiredModule)) {
        return res.status(403).json({
          code: "MODULE_RESTRICTED",
          message: `Your active subscription plan (${ctx.planName}) does not include "${requiredModule}".`,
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
          `Instructor public course limit (${instCtx.limits.courses}) reached on "${instCtx.planName}".`
        );
      }
    }
  }
}
