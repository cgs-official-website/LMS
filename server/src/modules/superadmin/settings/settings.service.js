import { prisma } from "../../../config/database.js";
import { httpError } from "../superadmin.utils.js";

const CATEGORIES = ["platform", "general", "notifications", "configuration"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEFAULT_SETTINGS = {
  platform: {
    platformName: "Unified LMS",
    tagline: "One Platform. Endless Learning Possibilities.",
    supportEmail: "support@unifiedlms.edu",
    primaryColor: "#0b1d3a",
    accentColor: "#10b981",
  },
  general: {
    defaultCurrency: "INR",
    timezone: "Asia/Kolkata",
    allowPublicRegistration: true,
    requireInstructorApproval: true,
  },
  notifications: {
    emailEnabled: true,
    smsEnabled: false,
    notifyOnNewInstitution: true,
    notifyOnSupportReport: true,
    notifyOnCourseSubmission: true,
  },
  configuration: {
    maintenanceMode: false,
    maxUploadMb: 25,
    paymentGatewayProvider: "Razorpay",
    sessionTimeoutMinutes: 1440,
  },
};

function sanitizeAndValidate(key, payload) {
  const clean = { ...payload };

  if (key === "platform") {
    if (clean.platformName !== undefined) {
      clean.platformName = String(clean.platformName).trim();
      if (clean.platformName.length < 2) {
        throw httpError(400, "Platform Name must be at least 2 characters.");
      }
    }
    if (clean.supportEmail !== undefined) {
      clean.supportEmail = String(clean.supportEmail).trim().toLowerCase();
      if (!EMAIL_RE.test(clean.supportEmail)) {
        throw httpError(400, "Enter a valid Support Email address.");
      }
    }
  }

  if (key === "general" && clean.timezone !== undefined) {
    clean.timezone = String(clean.timezone).trim();
    if (!clean.timezone) {
      throw httpError(400, "Default Region / Timezone is required.");
    }
  }

  if (key === "configuration" && clean.maintenanceMode !== undefined) {
    clean.maintenanceMode = Boolean(clean.maintenanceMode);
  }

  return clean;
}

export async function isMaintenanceModeEnabled() {
  const row = await prisma.systemSetting.findUnique({
    where: { key: "configuration" },
    select: { value: true },
  });
  return Boolean(row?.value && typeof row.value === "object" && row.value.maintenanceMode);
}

export async function getAllSettings() {
  const rows = await prisma.systemSetting.findMany();
  const result = structuredClone(DEFAULT_SETTINGS);

  for (const row of rows) {
    if (CATEGORIES.includes(row.key) && row.value && typeof row.value === "object") {
      result[row.key] = { ...result[row.key], ...row.value };
    }
  }
  return result;
}

export async function updateSettingsCategory(category, payload, updatedById) {
  const key = String(category || "").trim().toLowerCase();
  if (!CATEGORIES.includes(key)) {
    throw httpError(400, `Invalid settings category. Allowed: ${CATEGORIES.join(", ")}`);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw httpError(400, "Settings payload must be a JSON object.");
  }

  const sanitized = sanitizeAndValidate(key, payload);
  const current = await prisma.systemSetting.findUnique({ where: { key } });
  const merged = {
    ...DEFAULT_SETTINGS[key],
    ...(current?.value && typeof current.value === "object" ? current.value : {}),
    ...sanitized,
  };

  await prisma.systemSetting.upsert({
    where: { key },
    update: { category: key, value: merged, updatedById },
    create: { key, category: key, value: merged, updatedById },
  });

  return merged;
}

export async function updateBulkSettings(body, updatedById) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw httpError(400, "Request body must be an object keyed by settings category.");
  }

  const keys = Object.keys(body).filter((k) => CATEGORIES.includes(k));
  if (!keys.length) {
    throw httpError(400, `Provide at least one category: ${CATEGORIES.join(", ")}`);
  }

  await prisma.$transaction(async (tx) => {
    for (const key of keys) {
      const val = body[key];
      if (!val || typeof val !== "object" || Array.isArray(val)) {
        throw httpError(400, `Section '${key}' must be an object.`);
      }
      const sanitized = sanitizeAndValidate(key, val);
      const existing = await tx.systemSetting.findUnique({ where: { key } });
      const merged = {
        ...DEFAULT_SETTINGS[key],
        ...(existing?.value && typeof existing.value === "object" ? existing.value : {}),
        ...sanitized,
      };
      await tx.systemSetting.upsert({
        where: { key },
        update: { category: key, value: merged, updatedById },
        create: { key, category: key, value: merged, updatedById },
      });
    }
  });

  return getAllSettings();
}
