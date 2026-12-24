import { Router } from "express";
import { prisma } from "../../config/database.js";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import { enforceMaintenanceMode } from "../../middleware/maintenanceMiddleware.js";
import {
  createSupportReportForInstitution,
  getInstitutionSupportReports,
} from "../superadmin/support/support.service.js";
import {
  getInstitutionSubscriptionContext,
  requireInstitutionModule,
} from "../superadmin/plans/subscriptionAccess.service.js";
import { httpError } from "../superadmin/superadmin.utils.js";

const router = Router();

router.use(authenticate, enforceMaintenanceMode, authorize("INSTITUTION_ADMIN", "SUPER_ADMIN"));

router.get("/subscription", async (req, res, next) => {
  try {
    let institutionId = req.query.institutionId ? String(req.query.institutionId) : null;
    if (req.user.role === "INSTITUTION_ADMIN") {
      const profile = await prisma.institutionAdminProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (!profile) return res.json({ success: true, data: null });
      institutionId = profile.institutionId;
    }
    if (!institutionId) {
      return res.json({ success: true, data: null });
    }
    const data = await getInstitutionSubscriptionContext(institutionId);
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
});

router.get("/support/meta", requireInstitutionModule("Institution Admin Panel: Help & Support"), async (req, res, next) => {
  try {
    if (req.user.role === "INSTITUTION_ADMIN") {
      const profile = await prisma.institutionAdminProfile.findUnique({
        where: { userId: req.user.id },
        include: {
          institution: { select: { id: true, name: true, code: true, email: true } },
          user: { select: { id: true, name: true, email: true } },
        },
      });
      if (!profile) {
        return res.json({ success: true, institutions: [] });
      }
      return res.json({
        success: true,
        institutions: [
          {
            institutionId: profile.institution.id,
            institution: profile.institution.name,
            code: profile.institution.code,
            adminName: profile.user.name,
            adminEmail: profile.user.email,
          },
        ],
      });
    }

    const institutions = await prisma.institution.findMany({
      orderBy: { name: "asc" },
      include: {
        admins: {
          take: 1,
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    return res.json({
      success: true,
      institutions: institutions.map((inst) => ({
        institutionId: inst.id,
        institution: inst.name,
        code: inst.code,
        adminName: inst.admins[0]?.user?.name || req.user.name,
        adminEmail: inst.admins[0]?.user?.email || inst.email || "",
      })),
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/support", requireInstitutionModule("Institution Admin Panel: Help & Support"), async (req, res, next) => {
  try {
    let institutionId = req.query.institutionId ? String(req.query.institutionId) : null;

    if (req.user.role === "INSTITUTION_ADMIN") {
      const profile = await prisma.institutionAdminProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (!profile) return res.json({ success: true, data: [] });
      institutionId = profile.institutionId;
    }

    const data = institutionId
      ? await getInstitutionSupportReports(institutionId)
      : await prisma.supportReport.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            institution: { select: { id: true, name: true, code: true, email: true } },
            submittedBy: { select: { id: true, name: true, email: true, role: true } },
            attachments: true,
            replies: {
              orderBy: { createdAt: "asc" },
              include: { author: { select: { id: true, name: true, email: true, role: true } } },
            },
          },
        });

    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
});

router.post("/support", requireInstitutionModule("Institution Admin Panel: Help & Support"), async (req, res, next) => {
  try {
    let institutionId = req.body?.institutionId;

    if (req.user.role === "INSTITUTION_ADMIN") {
      const profile = await prisma.institutionAdminProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (!profile) throw httpError(403, "No institution profile linked to this account.");
      institutionId = profile.institutionId;
    }

    const created = await createSupportReportForInstitution({
      institutionId,
      submittedById: req.user.id,
      category: req.body?.category,
      priority: req.body?.priority || "MEDIUM",
      subject: req.body?.subject,
      description: req.body?.description,
      attachments: Array.isArray(req.body?.attachments) ? req.body.attachments : [],
    });

    return res.status(201).json({
      success: true,
      message: `Report ${created.reportCode} submitted to Super Admin.`,
      data: created,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
