export const INSTITUTION_ADMIN_MODULES = [
  "Dashboard",
  "People",
  "Academic Setup",
  "Roles & Permissions",
  "Sponsored Courses",
  "Billing",
  "Reports",
  "Support",
  "Settings",
];

export const DEFAULT_INSTRUCTOR_MODULES = [
  "Dashboard",
  "My Courses",
  "Assignments",
  "Quizzes",
  "Live Classes",
  "Learners",
  "Q&A Discussions",
  "Certificates",
  "Earnings & Payouts",
  "Reviews",
  "Announcements",
];

export const PANEL_MODULES = {
  "Institution Admin Panel": INSTITUTION_ADMIN_MODULES,
};

export const ALL_SCOPED_MODULES = [...INSTITUTION_ADMIN_MODULES];

export const INSTITUTION_TYPE_RATES = {
  School: { baseMonthly: 1499, multiplier: 1.0 },
  College: { baseMonthly: 2999, multiplier: 1.15 },
  University: { baseMonthly: 4999, multiplier: 1.35 },
  "Training Institution": { baseMonthly: 1999, multiplier: 1.05 },
};

export const DURATION_MULTIPLIERS = {
  MONTHLY: { months: 1, discount: 0, days: 30, label: "Monthly (1 Month)" },
  QUARTERLY: { months: 3, discount: 0.1, days: 90, label: "Quarterly (3 Months · 10% off)" },
  ANNUAL: { months: 12, discount: 0.2, days: 365, label: "Yearly (12 Months · 20% off)" },
  CUSTOM: { months: 1, discount: 0, days: 30, label: "Custom" },
};

export const DEFAULT_PRICING_RATES = {
  perStudentMonthly: 4,
  perStorageGbMonthly: 15,
  perModuleMonthly: 120,
  instructorBaseMonthly: 499,
  perPublicCourseMonthly: 150,
  perInstructorStorageGbMonthly: 20,
};

export function normalizeInstitutionType(raw) {
  const clean = String(raw || "College").trim().toLowerCase();
  if (clean.includes("school")) return "School";
  if (clean.includes("university")) return "University";
  if (clean.includes("training")) return "Training Institution";
  return "College";
}

export function normalizeDurationKey(raw) {
  const clean = String(raw || "MONTHLY").trim().toUpperCase();
  if (clean === "YEARLY") return "ANNUAL";
  return DURATION_MULTIPLIERS[clean] ? clean : "MONTHLY";
}

export function calculateInstitutionPlanQuote({
  institutionType = "College",
  studentLimit = 500,
  storageLimitGb = 50,
  selectedModules = [],
  billingDuration = "MONTHLY",
  durationDays,
  pricingConfig = {},
}) {
  const instKey = normalizeInstitutionType(institutionType);
  const typeRate = INSTITUTION_TYPE_RATES[instKey] || INSTITUTION_TYPE_RATES.College;
  const durKey = normalizeDurationKey(billingDuration);
  const durInfo = DURATION_MULTIPLIERS[durKey];

  const students = Math.max(1, Number(studentLimit) || 500);
  const storage = Math.max(1, Number(storageLimitGb) || 50);
  const modulesCount = Array.isArray(selectedModules) ? selectedModules.length : 0;

  const perStudent = Number(pricingConfig?.perStudentMonthly ?? DEFAULT_PRICING_RATES.perStudentMonthly);
  const perStorage = Number(pricingConfig?.perStorageGbMonthly ?? DEFAULT_PRICING_RATES.perStorageGbMonthly);
  const perModule = Number(pricingConfig?.perModuleMonthly ?? DEFAULT_PRICING_RATES.perModuleMonthly);

  const monthlySubtotal =
    (typeRate.baseMonthly + students * perStudent + storage * perStorage + modulesCount * perModule) *
    typeRate.multiplier;

  const effectiveDays =
    durKey === "CUSTOM" && Number(durationDays) > 0 ? Number(durationDays) : durInfo.days;
  const effectiveMonths =
    durKey === "CUSTOM" && Number(durationDays) > 0 ? Number(durationDays) / 30 : durInfo.months;

  const totalPrice = Math.round(monthlySubtotal * effectiveMonths * (1 - durInfo.discount));

  return {
    institutionType: instKey,
    billingDuration: durKey,
    durationDays: effectiveDays,
    studentLimit: students,
    storageLimitGb: storage,
    modulesCount,
    monthlySubtotal: Math.round(monthlySubtotal),
    discountPercent: Math.round(durInfo.discount * 100),
    totalPrice: Math.max(0, totalPrice),
  };
}

export function calculateInstructorPlanQuote({
  courseLimit = 10,
  storageLimitGb = 25,
  billingDuration = "MONTHLY",
  durationDays,
  pricingConfig = {},
}) {
  const durKey = normalizeDurationKey(billingDuration);
  const durInfo = DURATION_MULTIPLIERS[durKey];

  const courses = Math.max(1, Number(courseLimit) || 10);
  const storage = Math.max(1, Number(storageLimitGb) || 25);

  const baseMonthly = Number(pricingConfig?.instructorBaseMonthly ?? DEFAULT_PRICING_RATES.instructorBaseMonthly);
  const perCourse = Number(pricingConfig?.perPublicCourseMonthly ?? DEFAULT_PRICING_RATES.perPublicCourseMonthly);
  const perStorage = Number(
    pricingConfig?.perInstructorStorageGbMonthly ?? DEFAULT_PRICING_RATES.perInstructorStorageGbMonthly
  );

  const monthlySubtotal = baseMonthly + courses * perCourse + storage * perStorage;
  const effectiveDays =
    durKey === "CUSTOM" && Number(durationDays) > 0 ? Number(durationDays) : durInfo.days;
  const effectiveMonths =
    durKey === "CUSTOM" && Number(durationDays) > 0 ? Number(durationDays) / 30 : durInfo.months;

  const totalPrice = Math.round(monthlySubtotal * effectiveMonths * (1 - durInfo.discount));

  return {
    billingDuration: durKey,
    durationDays: effectiveDays,
    courseLimit: courses,
    storageLimitGb: storage,
    monthlySubtotal: Math.round(monthlySubtotal),
    discountPercent: Math.round(durInfo.discount * 100),
    totalPrice: Math.max(0, totalPrice),
  };
}

const MODULE_ALIASES = {
  Dashboard: ["Dashboard", "Institution Admin Panel: Dashboard"],
  People: [
    "People",
    "Institution Admin Panel: People",
    "Institution Admin Panel: User Management",
    "User Management",
    "Student Management",
    "Teacher Management",
    "Admission Management",
    "Teacher Allocation",
    "Student Enrollment",
  ],
  "Academic Setup": [
    "Academic Setup",
    "Institution Admin Panel: Academic Setup",
    "Institution Admin Panel: Academic Structure",
    "Academic Structure",
    "Department Management",
    "Course Management",
  ],
  "Roles & Permissions": [
    "Roles & Permissions",
    "Institution Admin Panel: Roles & Permissions",
    "Institution Admin Panel: User Management",
    "User Management",
  ],
  "Sponsored Courses": [
    "Sponsored Courses",
    "Institution Admin Panel: Sponsored Courses",
  ],
  Billing: ["Billing", "Institution Admin Panel: Billing", "Fees & Financials"],
  Reports: [
    "Reports",
    "Institution Admin Panel: Reports",
    "Institution Admin Panel: Analytics & Reports",
    "Analytics & Reports",
    "Reports & Analytics",
  ],
  Support: [
    "Support",
    "Institution Admin Panel: Support",
    "Institution Admin Panel: Help & Support",
    "Help & Support",
  ],
  Settings: [
    "Settings",
    "Institution Admin Panel: Settings",
    "Institution Admin Panel: Institution Profile",
    "Institution Profile",
    "API Integrations",
  ],
};

export function normalizePlanModuleName(mod) {
  const clean = String(mod || "").trim();
  if (!clean) return "";
  return clean.includes(": ") ? clean.split(": ").slice(1).join(": ") : clean;
}

export function hasModuleAccess(enabledModules = [], requiredModule) {
  if (!Array.isArray(enabledModules) || !enabledModules.length) return false;
  if (enabledModules.includes(requiredModule)) return true;

  const shortName = normalizePlanModuleName(requiredModule);
  if (enabledModules.includes(shortName)) return true;

  const normalizedEnabled = enabledModules.map(normalizePlanModuleName);
  if (normalizedEnabled.includes(shortName)) return true;

  const aliases = MODULE_ALIASES[shortName] || [];
  if (aliases.some((alias) => enabledModules.includes(alias) || normalizedEnabled.includes(normalizePlanModuleName(alias)))) {
    return true;
  }

  // Also check reverse alias match (e.g., requiredModule is legacy "Help & Support" and plan has "Support")
  for (const [canonical, aliasList] of Object.entries(MODULE_ALIASES)) {
    if (aliasList.includes(requiredModule) || aliasList.includes(shortName)) {
      if (enabledModules.includes(canonical) || normalizedEnabled.includes(canonical)) {
        return true;
      }
    }
  }
  return false;
}

export function hasAnyModuleAccess(enabledModules = [], requiredModules) {
  const candidates = Array.isArray(requiredModules) ? requiredModules : [requiredModules];
  return candidates.some((mod) => hasModuleAccess(enabledModules, mod));
}
