import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";
import officeParser from "officeparser";
import { Router } from "express";
import { prisma } from "../../config/database.js";
import { COURSE_UPLOAD_DIR } from "../superadmin/courses/courses.service.js";
import { SUPPORT_UPLOAD_DIR } from "../superadmin/support/support.service.js";
import { createInstitutionRequest } from "../superadmin/organizations/organizations.service.js";
import { createInstructorRequest } from "../superadmin/instructors/instructors.service.js";
import {
  calculateInstructorPlanQuote,
  calculateInstitutionPlanQuote,
  DEFAULT_INSTRUCTOR_MODULES,
  DEFAULT_PRICING_RATES,
  DURATION_MULTIPLIERS,
  INSTITUTION_TYPE_RATES,
  PANEL_MODULES,
} from "../superadmin/plans/planCatalog.js";

const router = Router();

const PUBLIC_COURSE_SELECT = {
  id: true,
  title: true,
  description: true,
  type: true,
  price: true,
  durationHours: true,
  language: true,
  thumbnailUrl: true,
  learnOutcomes: true,
  createdAt: true,
  category: { select: { id: true, name: true, slug: true } },
  institution: { select: { id: true, name: true, code: true } },
  instructor: {
    select: {
      id: true,
      name: true,
      teacherProfile: {
        select: { qualification: true, specialization: true, experienceYears: true },
      },
    },
  },
  modules: {
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      title: true,
      sortOrder: true,
      lessons: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, title: true, durationMinutes: true, sortOrder: true },
      },
    },
  },
  _count: {
    select: { modules: true, materials: true, assignments: true, quizzes: true, enrollments: true },
  },
};

async function buildFilePreviewPayload(fullPath, safeName, rawUrl) {
  const ext = path.extname(safeName).toLowerCase();

  if (ext === ".docx") {
    const result = await mammoth.convertToHtml({ path: fullPath });
    const safeHtml = String(result?.value || "")
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/javascript:/gi, "");
    return {
      success: true,
      fileName: safeName,
      kind: "html",
      html: safeHtml,
      fileUrl: rawUrl,
    };
  }

  if ([".doc", ".ppt", ".pptx", ".xls", ".xlsx"].includes(ext)) {
    try {
      const parsed =
        typeof officeParser?.parseOfficeAsync === "function"
          ? await officeParser.parseOfficeAsync(fullPath)
          : typeof officeParser === "function"
          ? await officeParser(fullPath)
          : "";
      const text =
        typeof parsed === "string"
          ? parsed
          : typeof parsed?.toText === "function"
          ? parsed.toText()
          : JSON.stringify(parsed || "", null, 2);
      return {
        success: true,
        fileName: safeName,
        kind: "text",
        text: String(text || "").trim(),
        fileUrl: rawUrl,
      };
    } catch {
      return {
        success: true,
        fileName: safeName,
        kind: "download",
        message: "Use Open / Download to inspect this Office file.",
        fileUrl: rawUrl,
      };
    }
  }

  if ([".txt", ".csv", ".log", ".json", ".md"].includes(ext)) {
    const text = await fsp.readFile(fullPath, "utf8");
    return {
      success: true,
      fileName: safeName,
      kind: "text",
      text: text.slice(0, 120000),
      fileUrl: rawUrl,
    };
  }

  return {
    success: true,
    fileName: safeName,
    kind: ext === ".pdf" ? "pdf" : "binary",
    fileUrl: rawUrl,
  };
}

router.get("/course-files/:fileName/preview", async (req, res) => {
  try {
    const safeName = path.basename(String(req.params.fileName || ""));
    if (!safeName || safeName.includes("..")) {
      return res.status(400).json({ success: false, message: "Invalid file name." });
    }
    const fullPath = path.join(COURSE_UPLOAD_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: "File not found." });
    }

    const payload = await buildFilePreviewPayload(
      fullPath,
      safeName,
      `/api/public/course-files/${safeName}`
    );
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to generate file preview.",
    });
  }
});

router.get("/course-files/:fileName", (req, res) => {
  const safeName = path.basename(String(req.params.fileName || ""));
  if (!safeName || safeName.includes("..")) {
    return res.status(400).json({ success: false, message: "Invalid file name." });
  }
  const fullPath = path.join(COURSE_UPLOAD_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ success: false, message: "File not found." });
  }
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
  return res.sendFile(fullPath);
});

router.get("/support-files/:fileName/preview", async (req, res) => {
  try {
    const safeName = path.basename(String(req.params.fileName || ""));
    if (!safeName || safeName.includes("..")) {
      return res.status(400).json({ success: false, message: "Invalid file name." });
    }
    const fullPath = path.join(SUPPORT_UPLOAD_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: "File not found." });
    }

    const payload = await buildFilePreviewPayload(
      fullPath,
      safeName,
      `/api/public/support-files/${safeName}`
    );
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to generate attachment preview.",
    });
  }
});

router.get("/support-files/:fileName", (req, res) => {
  const safeName = path.basename(String(req.params.fileName || ""));
  if (!safeName || safeName.includes("..")) {
    return res.status(400).json({ success: false, message: "Invalid file name." });
  }
  const fullPath = path.join(SUPPORT_UPLOAD_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ success: false, message: "Attachment not found." });
  }
  const downloadName = path.basename(String(req.query.name || safeName)).replace(/["\r\n]/g, "") || safeName;
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  if (req.query.download === "1" || req.query.download === "true") {
    return res.download(fullPath, downloadName);
  }
  res.setHeader("Content-Disposition", `inline; filename="${downloadName}"`);
  return res.sendFile(fullPath);
});

router.get("/courses", async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const category = String(req.query.category || "").trim();
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 24));

    const where = { status: "PUBLISHED" };
    if (category) {
      where.category = { name: { equals: category, mode: "insensitive" } };
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { instructor: { name: { contains: q, mode: "insensitive" } } },
        { category: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    const courses = await prisma.course.findMany({
      where,
      take: limit,
      orderBy: { updatedAt: "desc" },
      select: PUBLIC_COURSE_SELECT,
    });

    return res.json({ success: true, data: courses });
  } catch (error) {
    return next(error);
  }
});

router.get("/courses/:id", async (req, res, next) => {
  try {
    const course = await prisma.course.findFirst({
      where: { id: req.params.id, status: "PUBLISHED" },
      select: PUBLIC_COURSE_SELECT,
    });

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }

    return res.json({ success: true, data: course });
  } catch (error) {
    return next(error);
  }
});

router.get("/stats", async (req, res, next) => {
  try {
    const [
      totalStudents,
      individualLearners,
      activeInstructors,
      publishedCourses,
      partnerInstitutions,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "STUDENT", isActive: true } }),
      prisma.user.count({ where: { role: "INDIVIDUAL_LEARNER", isActive: true } }),
      prisma.user.count({
        where: {
          role: { in: ["INSTRUCTOR", "TEACHER"] },
          isActive: true,
        },
      }),
      prisma.course.count({ where: { status: "PUBLISHED" } }),
      prisma.institution.count({ where: { status: "ACTIVE" } }),
    ]);

    return res.json({
      success: true,
      data: {
        totalLearners: totalStudents + individualLearners,
        expertInstructors: activeInstructors,
        publishedCourses,
        partnerInstitutions,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/plans", async (req, res, next) => {
  try {
    const where = { isActive: true };
    if (req.query.planType) {
      const pt = String(req.query.planType).trim().toUpperCase();
      if (!["INSTITUTION", "INSTRUCTOR"].includes(pt)) {
        return res.status(400).json({ success: false, message: "Invalid planType filter." });
      }
      where.planType = pt;
    }

    const plans = await prisma.subscriptionPlan.findMany({
      where,
      orderBy: { price: "asc" },
    });

    res.setHeader("Cache-Control", "no-store");
    return res.json({
      success: true,
      data: plans.map((p) =>
        p.planType === "INSTRUCTOR" ? { ...p, modules: [...DEFAULT_INSTRUCTOR_MODULES] } : p
      ),
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/plans/catalog", (req, res) => {
  return res.json({
    success: true,
    data: {
      panelModules: PANEL_MODULES,
      defaultInstructorModules: DEFAULT_INSTRUCTOR_MODULES,
      institutionTypeRates: INSTITUTION_TYPE_RATES,
      durations: DURATION_MULTIPLIERS,
      pricingRates: DEFAULT_PRICING_RATES,
    },
  });
});

router.post("/plans/quote", async (req, res, next) => {
  try {
    const body = req.body || {};
    const planType = String(body.planType || "INSTITUTION").trim().toUpperCase();
    let planPricing = {};
    if (body.planId) {
      const plan = await prisma.subscriptionPlan.findUnique({ where: { id: String(body.planId) } });
      if (plan?.pricingConfig) planPricing = plan.pricingConfig;
    }

    const quote =
      planType === "INSTRUCTOR"
        ? calculateInstructorPlanQuote({
            courseLimit: body.courseLimit,
            storageLimitGb: body.storageLimitGb,
            billingDuration: body.billingDuration,
            durationDays: body.durationDays,
            pricingConfig: planPricing,
          })
        : calculateInstitutionPlanQuote({
            institutionType: body.institutionType,
            studentLimit: body.studentLimit,
            storageLimitGb: body.storageLimitGb,
            selectedModules: body.selectedModules,
            billingDuration: body.billingDuration,
            durationDays: body.durationDays,
            pricingConfig: planPricing,
          });

    return res.json({ success: true, data: quote });
  } catch (error) {
    return next(error);
  }
});

router.get("/testimonials", async (req, res, next) => {
  try {
    const testimonials = await prisma.testimonial.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        designation: true,
        review: true,
        rating: true,
        avatarUrl: true,
      },
    });
    return res.json({ success: true, data: testimonials });
  } catch (error) {
    return next(error);
  }
});

router.post("/instructor-requests", async (req, res, next) => {
  try {
    const created = await createInstructorRequest(req.body || {});
    return res.status(201).json({
      success: true,
      message: "Instructor registration request submitted successfully.",
      data: created,
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/institution-requests", async (req, res, next) => {
  try {
    const created = await createInstitutionRequest(req.body || {});
    return res.status(201).json({
      success: true,
      message:
        "Institution registration submitted successfully with Pending status. Your admin account will activate once Super Admin approves the request.",
      data: created,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
