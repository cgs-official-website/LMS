
import { Router } from "express";
import { prisma } from "../../config/database.js";

const router = Router();

export const TEACHER_MODULES = [
  "createCourse",
  "assessments",
  "gradebook",
  "liveClasses",
  "notifications",
  "analytics",
  "performance",
  "resources",
  "attendance",
];

const MODULE_DETAILS = {
  createCourse: {
    label: "Create Course",
    description: "Create and manage academic courses for assigned classes.",
    category: "Teaching",
  },
  assessments: {
    label: "Assessments",
    description: "Create examinations and manage assessment activities.",
    category: "Teaching",
  },
  gradebook: {
    label: "Gradebook",
    description: "View and manage student marks and grades.",
    category: "Academic Management",
  },
  liveClasses: {
    label: "Live Classes",
    description: "Schedule and conduct online classes.",
    category: "Teaching",
  },
  notifications: {
    label: "Notifications",
    description: "Access teaching-related notifications.",
    category: "Communication",
  },
  analytics: {
    label: "Analytics",
    description: "View academic analytics and reports.",
    category: "Reports",
  },
  performance: {
    label: "Performance",
    description: "Monitor student academic performance.",
    category: "Reports",
  },
  resources: {
    label: "Resources",
    description: "Upload and manage teaching resources.",
    category: "Teaching",
  },
  attendance: {
    label: "Attendance",
    description: "Allow access to attendance management APIs.",
    category: "Academic Management",
  },
};

async function getInstitutionId(userId) {
  return prisma.institutionAdminProfile.findUnique({
    where: { userId },
    select: { institutionId: true },
  });
}

// GET: institution's teacher module settings
router.get("/teacher-module-access", async (req, res, next) => {
  try {
    const admin = await getInstitutionId(req.user.id);

    if (!admin) {
      return res.status(404).json({
        message: "Institution administrator not found.",
      });
    }

    const rows = await prisma.teacherModuleAccess.findMany({
      where: {
        institutionId: admin.institutionId,
      },
    });

    const saved = new Map(
      rows.map((row) => [row.module, row.enabled])
    );

    const result = TEACHER_MODULES.map((module) => ({
      key: module,
      ...MODULE_DETAILS[module],
      enabled: saved.get(module) ?? false,
    }));

    return res.json(result);
  } catch (error) {
    next(error);
  }
});

// PUT: save institution's teacher module settings
router.put("/teacher-module-access", async (req, res, next) => {
  try {
    const admin = await getInstitutionId(req.user.id);

    if (!admin) {
      return res.status(404).json({
        message: "Institution administrator not found.",
      });
    }

    const { modules } = req.body ?? {};

    if (!Array.isArray(modules) || modules.length === 0) {
      return res.status(400).json({
        message: "Please provide at least one module setting.",
      });
    }

    const invalid = modules.some(
      (item) =>
        !item ||
        !TEACHER_MODULES.includes(item.module) ||
        typeof item.enabled !== "boolean"
    );

    if (invalid) {
      return res.status(400).json({
        message: "Invalid teacher module selection.",
      });
    }

    const uniqueModules = [
      ...new Map(
        modules.map((item) => [item.module, item])
      ).values(),
    ];

    await prisma.$transaction(
      uniqueModules.map((item) =>
        prisma.teacherModuleAccess.upsert({
          where: {
            institutionId_module: {
              institutionId: admin.institutionId,
              module: item.module,
            },
          },
          update: {
            enabled: item.enabled,
          },
          create: {
            institutionId: admin.institutionId,
            module: item.module,
            enabled: item.enabled,
          },
        })
      )
    );

    return res.json({
      success: true,
      message: "Teacher module permissions updated successfully.",
    });
  } catch (error) {
    next(error);
  }
});

export default router;
