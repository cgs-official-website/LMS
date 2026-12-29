export const PANEL_MODULES = {
  "Teacher Panel": [
    "Dashboard",
    "Create Course",
    "Assessments",
    "Gradebook",
    "Live Classes",
    "Notifications",
    "Analytics",
    "Performance",
    "Settings",
    "Help & Support",
  ],
  "Student Panel": [
    "Dashboard",
    "Lessons",
    "Revision Reminders",
    "Resources",
    "Assignments",
    "Examinations",
    "Live Classes",
    "Attendance",
    "Mistake Notebook",
    "Smart Notifications",
    "AI Learning Assistant",
  ],
  "Institution Admin Panel": [
    "Dashboard",
    "Institution Profile",
    "User Management",
    "Academic Structure",
    "Teacher Allocation",
    "Student Enrollment",
    "Course Management",
    "Learning Resources",
    "Live Classes",
    "Assessments",
    "Results & Gradebook",
    "Attendance",
    "Analytics & Reports",
    "Notifications",
    "Sponsored Courses",
    "Settings",
    "Help & Support",
  ],
};

export const ALL_SCOPED_MODULES = Object.entries(PANEL_MODULES).flatMap(([panel, items]) =>
  items.map((item) => `${panel}: ${item}`)
);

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

export function hasModuleAccess(enabledModules = [], requiredModule) {
  if (!Array.isArray(enabledModules) || !enabledModules.length) return false;
  if (enabledModules.includes(requiredModule)) return true;

  // Backwards compatibility for legacy unscoped module names stored before panel scoping
  const shortName = requiredModule.includes(": ")
    ? requiredModule.split(": ").slice(1).join(": ")
    : requiredModule;

  const legacyAliases = {
    "Help & Support": ["Reports & Analytics", "Academic Structure", "Notifications"],
    "Course Management": ["Course Management"],
    "User Management": ["Student Management", "Teacher Management"],
    "Assessments": ["Exams & Marks", "Assignments & Submissions"],
    "Results & Gradebook": ["Results Management", "Exams & Marks"],
    "Attendance": ["Attendance Management"],
    "Analytics & Reports": ["Reports & Analytics"],
    "Learning Resources": ["Learning Materials"],
  };

  if (enabledModules.includes(shortName)) return true;
  const aliases = legacyAliases[shortName] || [];
  return aliases.some((a) => enabledModules.includes(a));
}
