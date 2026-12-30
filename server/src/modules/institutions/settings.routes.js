import { Router } from "express";
import bcrypt from "bcryptjs";
import multer from "multer";
import path from "path";
import fs from "fs";

import { prisma } from "../../config/database.js";
import { assertStorageWithinLimit } from "../superadmin/plans/subscriptionAccess.service.js";

const router = Router();

const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });

/* =========================================
   LOGO UPLOAD CONFIGURATION
========================================= */

const logoDir = path.resolve(process.cwd(), "uploads", "logos");

fs.mkdirSync(logoDir, { recursive: true });

const TYPES = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, logoDir);
    },

    filename: (req, file, cb) => {
      const filename = `${Date.now()}-${Math.round(
        Math.random() * 1e9
      )}${TYPES[file.mimetype]}`;

      cb(null, filename);
    },
  }),

  limits: {
    fileSize: 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    if (!TYPES[file.mimetype]) {
      return cb(
        fail("Logo must be a PNG, JPG or WebP image.")
      );
    }

    cb(null, true);
  },
});

/* =========================================
   HELPERS
========================================= */

function removeFile(url) {
  if (!url?.startsWith("/uploads/logos/")) return;

  fs.unlink(
    path.join(logoDir, path.basename(url)),
    () => {}
  );
}

function clean(value, max, label) {
  const text =
    typeof value === "string" ? value.trim() : "";

  if (text.length > max) {
    throw fail(`${label} is too long.`);
  }

  return text || null;
}

function validateEmail(email) {
  if (
    email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw fail("Enter a valid email address.");
  }
}

function validateColor(value, label) {
  if (
    typeof value !== "string" ||
    !/^#[0-9a-fA-F]{6}$/.test(value)
  ) {
    throw fail(`${label} must be a valid hexadecimal color.`);
  }

  return value;
}

function validateTimezone(value) {
  try {
    new Intl.DateTimeFormat("en-US", {
      timeZone: value,
    });
  } catch {
    throw fail("Invalid timezone.");
  }

  return value;
}

const DEFAULT_SETTINGS = {
  academicYear: "2026-2027",
  academicTerm: "Semester 1",
  gradingSystem: "PERCENTAGE",
  attendanceThreshold: 75,
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",

  studentActivityNotifications: true,
  teacherActivityNotifications: true,
  attendanceAlerts: true,
  assessmentReminders: true,
  supportTicketUpdates: true,
  systemAnnouncements: true,
  emailNotifications: true,

  primaryColor: "#1D356D",
  secondaryColor: "#86396E",
};

/* =========================================
   INSTITUTION ADMIN VALIDATION
========================================= */

async function getAdminInstitution(userId) {
  const admin =
    await prisma.institutionAdminProfile.findUnique({
      where: { userId },
      select: {
        institutionId: true,
      },
    });

  if (!admin) {
    throw fail(
      "Institution Admin profile not found.",
      404
    );
  }

  return admin.institutionId;
}

/* =========================================
   SETTINGS HANDLER
========================================= */

const handle = (fn) => async (req, res, next) => {
  try {
    const institutionId =
      await getAdminInstitution(req.user.id);

    const result = await fn(
      req,
      institutionId
    );

    res.json(result ?? { success: true });
  } catch (error) {
    next(error);
  }
};

/* =========================================
   GET ALL SETTINGS
========================================= */

router.get(
  "/settings",
  handle(async (req, institutionId) => {
    const [
      institution,
      account,
      settings,
    ] = await Promise.all([
      prisma.institution.findUnique({
        where: { id: institutionId },

        select: {
          id: true,
          name: true,
          code: true,
          address: true,
          contactEmail: true,
          phone: true,
          logoUrl: true,
        },
      }),

      prisma.user.findUnique({
        where: { id: req.user.id },

        select: {
          id: true,
          firstName: true,
          lastName: true,
          name: true,
          email: true,
          role: true,
        },
      }),

      prisma.institutionSettings.upsert({
        where: { institutionId },

        create: {
          institutionId,
          ...DEFAULT_SETTINGS,
        },

        update: {},
      }),
    ]);

    if (!institution || !account) {
      throw fail("Settings information not found.", 404);
    }

    return {
      institution,
      account,

      preferences: {
        academicYear: settings.academicYear,
        academicTerm: settings.academicTerm,
        gradingSystem: settings.gradingSystem,
        attendanceThreshold: settings.attendanceThreshold,
        timezone: settings.timezone,
        dateFormat: settings.dateFormat,

        studentActivityNotifications:
          settings.studentActivityNotifications,

        teacherActivityNotifications:
          settings.teacherActivityNotifications,

        attendanceAlerts:
          settings.attendanceAlerts,

        assessmentReminders:
          settings.assessmentReminders,

        supportTicketUpdates:
          settings.supportTicketUpdates,

        systemAnnouncements:
          settings.systemAnnouncements,

        emailNotifications:
          settings.emailNotifications,

        primaryColor: settings.primaryColor,
        secondaryColor: settings.secondaryColor,

        websiteUrl: settings.websiteUrl || "",
        description: settings.description || "",
      },
    };
  })
);

/* =========================================
   UPDATE INSTITUTION PROFILE
========================================= */

router.put(
  "/settings/institution",
  handle(async (req, institutionId) => {
    const contactEmail = clean(
      req.body.contactEmail,
      120,
      "Contact email"
    );

    validateEmail(contactEmail);

    const address = clean(
      req.body.address,
      300,
      "Address"
    );

    const phone = clean(
      req.body.phone,
      30,
      "Phone"
    );

    await prisma.institution.update({
      where: { id: institutionId },

      data: {
        contactEmail,
        address,
        phone,
      },
    });

    return {
      message: "Institution profile updated successfully.",
    };
  })
);

/* =========================================
   UPDATE ACADEMIC PREFERENCES
========================================= */

router.put(
  "/settings/academic",
  handle(async (req, institutionId) => {
    const {
      academicYear,
      academicTerm,
      gradingSystem,
      attendanceThreshold,
      timezone,
      dateFormat,
    } = req.body;

    const data = {};

    if (academicYear !== undefined) {
      const value = clean(
        academicYear,
        30,
        "Academic year"
      );

      if (!value) {
        throw fail("Academic year is required.");
      }

      data.academicYear = value;
    }

    if (academicTerm !== undefined) {
      const value = clean(
        academicTerm,
        50,
        "Academic term"
      );

      if (!value) {
        throw fail("Academic term is required.");
      }

      data.academicTerm = value;
    }

    if (gradingSystem !== undefined) {
      if (
        !["PERCENTAGE", "GRADE", "GPA"].includes(
          gradingSystem
        )
      ) {
        throw fail("Invalid grading system.");
      }

      data.gradingSystem = gradingSystem;
    }

    if (attendanceThreshold !== undefined) {
      const value = Number(attendanceThreshold);

      if (
        !Number.isInteger(value) ||
        value < 0 ||
        value > 100
      ) {
        throw fail(
          "Attendance requirement must be between 0 and 100."
        );
      }

      data.attendanceThreshold = value;
    }

    if (timezone !== undefined) {
      data.timezone = validateTimezone(timezone);
    }

    if (dateFormat !== undefined) {
      if (
        !["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].includes(
          dateFormat
        )
      ) {
        throw fail("Invalid date format.");
      }

      data.dateFormat = dateFormat;
    }

    if (Object.keys(data).length === 0) {
      throw fail("No academic preferences were provided.");
    }

    const settings =
      await prisma.institutionSettings.upsert({
        where: { institutionId },

        create: {
          institutionId,
          ...DEFAULT_SETTINGS,
          ...data,
        },

        update: data,
      });

    return {
      message: "Academic preferences saved successfully.",
      preferences: settings,
    };
  })
);

/* =========================================
   UPDATE NOTIFICATION PREFERENCES
========================================= */

router.put(
  "/settings/notifications",
  handle(async (req, institutionId) => {
    const allowedFields = [
      "studentActivityNotifications",
      "teacherActivityNotifications",
      "attendanceAlerts",
      "assessmentReminders",
      "supportTicketUpdates",
      "systemAnnouncements",
      "emailNotifications",
    ];

    const data = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== "boolean") {
          throw fail(`${field} must be true or false.`);
        }

        data[field] = req.body[field];
      }
    }

    if (Object.keys(data).length === 0) {
      throw fail("No notification preferences were provided.");
    }

    const settings =
      await prisma.institutionSettings.upsert({
        where: { institutionId },

        create: {
          institutionId,
          ...DEFAULT_SETTINGS,
          ...data,
        },

        update: data,
      });

    return {
      message: "Notification preferences saved successfully.",
      preferences: settings,
    };
  })
);

/* =========================================
   UPDATE BRANDING
========================================= */

router.put(
  "/settings/branding",
  handle(async (req, institutionId) => {
    const {
      primaryColor,
      secondaryColor,
      websiteUrl,
      description,
    } = req.body;

    const data = {};

    if (primaryColor !== undefined) {
      data.primaryColor = validateColor(
        primaryColor,
        "Primary color"
      );
    }

    if (secondaryColor !== undefined) {
      data.secondaryColor = validateColor(
        secondaryColor,
        "Secondary color"
      );
    }

    if (websiteUrl !== undefined) {
      const value = clean(
        websiteUrl,
        200,
        "Website URL"
      );

      if (value) {
        let parsed;

        try {
          parsed = new URL(value);
        } catch {
          throw fail("Enter a valid website URL.");
        }

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw fail("Website URL must use HTTP or HTTPS.");
        }
      }

      data.websiteUrl = value;
    }

    if (description !== undefined) {
      data.description = clean(
        description,
        1000,
        "Description"
      );
    }

    if (Object.keys(data).length === 0) {
      throw fail("No branding information was provided.");
    }

    const settings =
      await prisma.institutionSettings.upsert({
        where: { institutionId },

        create: {
          institutionId,
          ...DEFAULT_SETTINGS,
          ...data,
        },

        update: data,
      });

    return {
      message: "Institution branding saved successfully.",
      preferences: settings,
    };
  })
);

/* =========================================
   UPLOAD LOGO
========================================= */

router.post(
  "/settings/logo",
  (req, res, next) => {
    upload.single("logo")(req, res, (err) => {
      if (err?.code === "LIMIT_FILE_SIZE") {
        return next(
          fail("Logo must be 1 MB or smaller.")
        );
      }

      if (err) return next(err);

      if (!req.file) {
        return next(
          fail("Please choose an image.")
        );
      }

      handle(async (request, institutionId) => {
        try {
          await assertStorageWithinLimit({
            institutionId,
            additionalBytes: request.file.size,
          });
        } catch (limitErr) {
          removeFile(`/uploads/logos/${request.file.filename}`);
          throw limitErr;
        }

        const old =
          await prisma.institution.findUnique({
            where: { id: institutionId },
            select: { logoUrl: true },
          });

        const logoUrl =
          `/uploads/logos/${req.file.filename}`;

        await prisma.institution.update({
          where: { id: institutionId },
          data: { logoUrl },
        });

        removeFile(old?.logoUrl);

        return {
          message: "Institution logo updated successfully.",
          logoUrl,
        };
      })(req, res, next);
    });
  }
);

/* =========================================
   REMOVE LOGO
========================================= */

router.delete(
  "/settings/logo",
  handle(async (req, institutionId) => {
    const old =
      await prisma.institution.findUnique({
        where: { id: institutionId },
        select: { logoUrl: true },
      });

    await prisma.institution.update({
      where: { id: institutionId },
      data: { logoUrl: null },
    });

    removeFile(old?.logoUrl);

    return {
      message: "Institution logo removed successfully.",
    };
  })
);

/* =========================================
   UPDATE ADMIN ACCOUNT
========================================= */

router.put(
  "/settings/account",
  handle(async (req) => {
    const firstName = clean(
      req.body.firstName,
      60,
      "First name"
    );

    const lastName = clean(
      req.body.lastName,
      60,
      "Last name"
    );

    if (!firstName || !lastName) {
      throw fail("First name and last name are required.");
    }

    await prisma.user.update({
      where: { id: req.user.id },

      data: {
        firstName,
        lastName,
        name: `${firstName} ${lastName}`,
      },
    });

    return {
      message: "Account details updated successfully.",
    };
  })
);

/* =========================================
   CHANGE PASSWORD
========================================= */

router.put(
  "/settings/password",
  handle(async (req) => {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body;

    if (!currentPassword || !newPassword) {
      throw fail("Enter your current and new passwords.");
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 8 ||
      newPassword.length > 72
    ) {
      throw fail(
        "New password must contain 8 to 72 characters."
      );
    }

    if (
      confirmPassword !== undefined &&
      newPassword !== confirmPassword
    ) {
      throw fail("Password confirmation does not match.");
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { passwordHash: true },
    });

    if (!user) {
      throw fail("Account not found.", 404);
    }

    const valid = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!valid) {
      throw fail("Current password is incorrect.", 401);
    }

    if (currentPassword === newPassword) {
      throw fail(
        "New password must be different from the current password."
      );
    }

    const passwordHash = await bcrypt.hash(
      newPassword,
      12
    );

    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });

    return {
      message: "Password changed successfully.",
    };
  })
);

export default router;