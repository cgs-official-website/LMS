import { prisma } from "../../../config/database.js";
import { httpError, parsePagination, parseSort } from "../superadmin.utils.js";
import {
  calculateInstructorPlanQuote,
  calculateInstitutionPlanQuote,
  DEFAULT_INSTRUCTOR_MODULES,
  DURATION_MULTIPLIERS,
} from "./planCatalog.js";

const BILLING_DURATIONS = ["MONTHLY", "QUARTERLY", "ANNUAL", "CUSTOM"];
const PLAN_TYPES = ["INSTITUTION", "INSTRUCTOR"];
const SUB_STATUSES = ["ACTIVE", "EXPIRED", "CANCELLED", "PENDING"];
const DEFAULT_DAYS = { MONTHLY: 30, QUARTERLY: 90, ANNUAL: 365, CUSTOM: 30 };

export async function listPlans(query) {
  const { page, limit, skip } = parsePagination(query);
  const orderBy = parseSort(query.sortBy, query.sortOrder, ["name", "price", "durationDays", "createdAt"], "price");

  const where = {};
  if (query.isActive !== undefined && query.isActive !== "") {
    where.isActive = String(query.isActive) === "true";
  }
  if (query.planType) {
    const pt = String(query.planType).trim().toUpperCase();
    if (!PLAN_TYPES.includes(pt)) {
      throw httpError(400, `Invalid planType. Allowed: ${PLAN_TYPES.join(", ")}`);
    }
    where.planType = pt;
  }
  if (query.billingDuration) {
    const bd = String(query.billingDuration).trim().toUpperCase();
    if (!BILLING_DURATIONS.includes(bd)) {
      throw httpError(400, `Invalid billingDuration. Allowed: ${BILLING_DURATIONS.join(", ")}`);
    }
    where.billingDuration = bd;
  }
  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.subscriptionPlan.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        _count: { select: { subscriptions: true, instructorSubscriptions: true } },
      },
    }),
    prisma.subscriptionPlan.count({ where }),
  ]);

  return {
    data: data.map((plan) =>
      plan.planType === "INSTRUCTOR" ? { ...plan, modules: [...DEFAULT_INSTRUCTOR_MODULES] } : plan
    ),
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getPlanById(id) {
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { id },
    include: {
      subscriptions: {
        orderBy: { expiryDate: "desc" },
        include: {
          institution: { select: { id: true, name: true, code: true, email: true, status: true } },
        },
      },
    },
  });
  if (!plan) throw httpError(404, "Subscription plan not found.");
  return plan;
}

export async function createPlan(body) {
  const name = body.name?.trim();
  const planType = String(body.planType || "INSTITUTION").trim().toUpperCase();
  const billingDuration = String(body.billingDuration || "MONTHLY").trim().toUpperCase();
  const durationDays = Number(
    body.durationDays ?? DURATION_MULTIPLIERS[billingDuration]?.days ?? DEFAULT_DAYS[billingDuration] ?? 30
  );
  const studentLimit = Number(body.studentLimit ?? 500);
  const teacherLimit = Number(body.teacherLimit ?? 50);
  const storageLimitGb = Number(body.storageLimitGb ?? 50);
  const courseLimit = Number(body.courseLimit ?? (planType === "INSTRUCTOR" ? 10 : 25));
  const institutionType = body.institutionType?.trim() || null;
  const modules =
    planType === "INSTRUCTOR"
      ? [...DEFAULT_INSTRUCTOR_MODULES]
      : Array.isArray(body.modules)
      ? body.modules.map(String)
      : [];

  const price =
    body.price !== undefined && body.price !== ""
      ? Number(body.price)
      : planType === "INSTRUCTOR"
      ? calculateInstructorPlanQuote({
          courseLimit,
          storageLimitGb,
          billingDuration,
          durationDays,
          pricingConfig: body.pricingConfig || {},
        }).totalPrice
      : calculateInstitutionPlanQuote({
          institutionType: institutionType || "College",
          studentLimit,
          storageLimitGb,
          selectedModules: modules,
          billingDuration,
          durationDays,
          pricingConfig: body.pricingConfig || {},
        }).totalPrice;

  if (!PLAN_TYPES.includes(planType)) {
    throw httpError(400, `Invalid planType. Allowed: ${PLAN_TYPES.join(", ")}`);
  }
  if (!name || name.length < 2) throw httpError(400, "Plan name is required (min 2 chars).");
  if (Number.isNaN(price) || price < 0) throw httpError(400, "Price must be 0 or greater.");
  if (!BILLING_DURATIONS.includes(billingDuration)) {
    throw httpError(400, `Invalid billingDuration. Allowed: ${BILLING_DURATIONS.join(", ")}`);
  }
  if (!(durationDays > 0)) throw httpError(400, "durationDays must be greater than 0.");
  if (!(studentLimit > 0) || !(teacherLimit > 0)) {
    throw httpError(400, "studentLimit and teacherLimit must be greater than 0.");
  }
  if (!(storageLimitGb > 0) || !(courseLimit > 0)) {
    throw httpError(400, "storageLimitGb and courseLimit must be greater than 0.");
  }

  const dup = await prisma.subscriptionPlan.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });
  if (dup) throw httpError(409, `A plan named '${name}' already exists.`);

  return prisma.subscriptionPlan.create({
    data: {
      name,
      description: body.description?.trim() || null,
      planType,
      institutionType,
      price,
      billingDuration,
      durationDays,
      studentLimit,
      teacherLimit,
      storageLimitGb,
      courseLimit,
      modules,
      pricingConfig: body.pricingConfig || undefined,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    },
  });
}

export async function updatePlan(id, body) {
  const existing = await prisma.subscriptionPlan.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Subscription plan not found.");

  const data = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (name.length < 2) throw httpError(400, "Plan name must be at least 2 characters.");
    const dup = await prisma.subscriptionPlan.findFirst({
      where: { id: { not: id }, name: { equals: name, mode: "insensitive" } },
    });
    if (dup) throw httpError(409, `Another plan already uses '${name}'.`);
    data.name = name;
  }
  if (body.description !== undefined) data.description = body.description?.trim() || null;
  if (body.price !== undefined) {
    const price = Number(body.price);
    if (Number.isNaN(price) || price < 0) throw httpError(400, "Price must be >= 0.");
    data.price = price;
  }
  if (body.billingDuration !== undefined) {
    const bd = String(body.billingDuration).trim().toUpperCase();
    if (!BILLING_DURATIONS.includes(bd)) throw httpError(400, "Invalid billingDuration.");
    data.billingDuration = bd;
  }
  if (body.durationDays !== undefined) {
    const d = Number(body.durationDays);
    if (!(d > 0)) throw httpError(400, "durationDays must be > 0.");
    data.durationDays = d;
  }
  if (body.studentLimit !== undefined) {
    const s = Number(body.studentLimit);
    if (!(s > 0)) throw httpError(400, "studentLimit must be > 0.");
    data.studentLimit = s;
  }
  if (body.teacherLimit !== undefined) {
    const t = Number(body.teacherLimit);
    if (!(t > 0)) throw httpError(400, "teacherLimit must be > 0.");
    data.teacherLimit = t;
  }
  if (body.planType !== undefined) {
    const pt = String(body.planType).trim().toUpperCase();
    if (!PLAN_TYPES.includes(pt)) throw httpError(400, "Invalid planType.");
    data.planType = pt;
  }
  if (body.institutionType !== undefined) data.institutionType = body.institutionType?.trim() || null;
  if (body.storageLimitGb !== undefined) {
    const st = Number(body.storageLimitGb);
    if (!(st > 0)) throw httpError(400, "storageLimitGb must be > 0.");
    data.storageLimitGb = st;
  }
  if (body.courseLimit !== undefined) {
    const cl = Number(body.courseLimit);
    if (!(cl > 0)) throw httpError(400, "courseLimit must be > 0.");
    data.courseLimit = cl;
  }
  const effectivePlanType = data.planType || existing.planType;
  if (effectivePlanType === "INSTRUCTOR") {
    data.modules = [...DEFAULT_INSTRUCTOR_MODULES];
  } else if (Array.isArray(body.modules)) {
    data.modules = body.modules.map(String);
  }
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);

  return prisma.$transaction(async (tx) => {
    const updatedPlan = await tx.subscriptionPlan.update({ where: { id }, data });

    // Automatically propagate plan module/limit updates to linked institution subscriptions
    const subSync = {};
    if (Array.isArray(data.modules)) subSync.selectedModules = data.modules;
    if (data.studentLimit !== undefined) subSync.studentLimit = data.studentLimit;
    if (data.teacherLimit !== undefined) subSync.teacherLimit = data.teacherLimit;
    if (data.storageLimitGb !== undefined) subSync.storageLimitGb = data.storageLimitGb;
    if (data.courseLimit !== undefined) subSync.courseLimit = data.courseLimit;
    if (data.institutionType !== undefined) subSync.institutionType = data.institutionType;

    if (effectivePlanType !== "INSTRUCTOR" && Object.keys(subSync).length > 0) {
      await tx.institutionSubscription.updateMany({
        where: { planId: id, status: { in: ["ACTIVE", "PENDING"] } },
        data: subSync,
      });
    }

    if (effectivePlanType === "INSTRUCTOR") {
      const instSubSync = {};
      if (data.courseLimit !== undefined) instSubSync.courseLimit = data.courseLimit;
      if (data.storageLimitGb !== undefined) instSubSync.storageLimitGb = data.storageLimitGb;
      if (data.billingDuration !== undefined) instSubSync.billingDuration = data.billingDuration;
      if (Object.keys(instSubSync).length > 0) {
        await tx.instructorSubscription.updateMany({
          where: { planId: id, status: { in: ["ACTIVE", "PENDING"] } },
          data: instSubSync,
        });
      }
    }

    return updatedPlan;
  });
}

export async function setPlanActive(id, isActive) {
  const existing = await prisma.subscriptionPlan.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Subscription plan not found.");
  return prisma.subscriptionPlan.update({
    where: { id },
    data: { isActive: Boolean(isActive) },
  });
}

export async function deletePlan(id) {
  const existing = await prisma.subscriptionPlan.findUnique({
    where: { id },
    include: { _count: { select: { subscriptions: true } } },
  });
  if (!existing) throw httpError(404, "Subscription plan not found.");
  if (existing._count.subscriptions > 0) {
    throw httpError(409, "Plan has linked institution subscriptions. Deactivate it instead.");
  }
  await prisma.subscriptionPlan.delete({ where: { id } });
  return { id, deleted: true };
}

// ----- Institution Subscriptions -----

export async function listSubscriptions(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.status) {
    const s = String(query.status).trim().toUpperCase();
    if (!SUB_STATUSES.includes(s)) throw httpError(400, `Invalid status. Allowed: ${SUB_STATUSES.join(", ")}`);
    where.status = s;
  }
  if (query.planId) where.planId = String(query.planId);
  if (query.institutionId) where.institutionId = String(query.institutionId);
  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { institution: { name: { contains: q, mode: "insensitive" } } },
      { institution: { code: { contains: q, mode: "insensitive" } } },
      { plan: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.institutionSubscription.findMany({
      where,
      skip,
      take: limit,
      orderBy: { expiryDate: "asc" },
      include: {
        institution: { select: { id: true, name: true, code: true, email: true, status: true, type: true } },
        plan: {
          select: {
            id: true,
            name: true,
            price: true,
            billingDuration: true,
            studentLimit: true,
            teacherLimit: true,
            storageLimitGb: true,
            courseLimit: true,
            modules: true,
          },
        },
      },
    }),
    prisma.institutionSubscription.count({ where }),
  ]);

  const now = Date.now();
  const data = rows.map((sub) => ({
    ...sub,
    daysRemaining: Math.ceil((new Date(sub.expiryDate).getTime() - now) / 86400000),
  }));

  return {
    data: data.map((plan) =>
      plan.planType === "INSTRUCTOR" ? { ...plan, modules: [...DEFAULT_INSTRUCTOR_MODULES] } : plan
    ),
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function assignSubscription(planId, body) {
  const {
    institutionId,
    startDate,
    expiryDate,
    status = "ACTIVE",
    autoRenew = false,
    institutionType,
    billingDuration,
    studentLimit,
    teacherLimit,
    storageLimitGb,
    courseLimit,
    selectedModules,
    requestedCourses,
    requestedModules,
  } = body;
  if (!institutionId) throw httpError(400, "institutionId is required.");

  const [plan, inst] = await Promise.all([
    prisma.subscriptionPlan.findUnique({ where: { id: planId } }),
    prisma.institution.findUnique({ where: { id: institutionId } }),
  ]);
  if (!plan) throw httpError(404, "Subscription plan not found.");
  if (!plan.isActive) throw httpError(400, "Cannot assign an inactive subscription plan.");
  if (!inst) throw httpError(404, "Institution not found.");

  const nextStatus = String(status).trim().toUpperCase();
  if (!SUB_STATUSES.includes(nextStatus)) throw httpError(400, "Invalid subscription status.");

  const effType = institutionType || plan.institutionType || inst.type || "College";
  const effDuration = billingDuration ? String(billingDuration).trim().toUpperCase() : plan.billingDuration;
  const effStudents = Number(studentLimit ?? plan.studentLimit);
  const effTeachers = Number(teacherLimit ?? plan.teacherLimit);
  const effStorage = Number(storageLimitGb ?? plan.storageLimitGb);
  const effCourses = Number(courseLimit ?? plan.courseLimit);
  const effModules = Array.isArray(selectedModules) && selectedModules.length ? selectedModules.map(String) : plan.modules;

  const isCustom =
    studentLimit !== undefined ||
    storageLimitGb !== undefined ||
    billingDuration !== undefined ||
    institutionType !== undefined ||
    (Array.isArray(selectedModules) && selectedModules.length > 0);

  const quote = isCustom
    ? calculateInstitutionPlanQuote({
        institutionType: effType,
        studentLimit: effStudents,
        storageLimitGb: effStorage,
        selectedModules: effModules,
        billingDuration: effDuration,
        durationDays: plan.durationDays,
        pricingConfig: plan.pricingConfig || {},
      })
    : null;

  const days = quote?.durationDays || DURATION_MULTIPLIERS[effDuration]?.days || plan.durationDays || 30;
  const start = startDate ? new Date(startDate) : new Date();
  const expiry = expiryDate ? new Date(expiryDate) : new Date(start.getTime() + days * 86400000);

  if (Number.isNaN(start.getTime()) || Number.isNaN(expiry.getTime()) || expiry <= start) {
    throw httpError(400, "Invalid startDate or expiryDate.");
  }

  return prisma.$transaction(async (tx) => {
    if (nextStatus === "ACTIVE") {
      await tx.institutionSubscription.updateMany({
        where: { institutionId, status: "ACTIVE" },
        data: { status: "EXPIRED" },
      });
    }
    return tx.institutionSubscription.create({
      data: {
        institutionId,
        planId,
        status: nextStatus,
        institutionType: effType,
        billingDuration: effDuration,
        studentLimit: effStudents,
        teacherLimit: effTeachers,
        storageLimitGb: effStorage,
        courseLimit: effCourses,
        selectedModules: effModules,
        customPrice: quote ? quote.totalPrice : plan.price,
        requestedCourses: requestedCourses?.trim() || null,
        requestedModules: requestedModules?.trim() || null,
        startDate: start,
        expiryDate: expiry,
        autoRenew: Boolean(autoRenew),
      },
      include: {
        institution: { select: { id: true, name: true, code: true } },
        plan: true,
      },
    });
  });
}

export async function updateSubscription(subscriptionId, body) {
  const existing = await prisma.institutionSubscription.findUnique({ where: { id: subscriptionId } });
  if (!existing) throw httpError(404, "Subscription not found.");

  const data = {};
  if (body.status !== undefined) {
    const s = String(body.status).trim().toUpperCase();
    if (!SUB_STATUSES.includes(s)) throw httpError(400, "Invalid subscription status.");
    data.status = s;
  }
  if (body.expiryDate !== undefined) {
    const exp = new Date(body.expiryDate);
    if (Number.isNaN(exp.getTime())) throw httpError(400, "Invalid expiryDate.");
    data.expiryDate = exp;
  }
  if (body.autoRenew !== undefined) data.autoRenew = Boolean(body.autoRenew);
  if (body.institutionType !== undefined) data.institutionType = body.institutionType?.trim() || null;
  if (body.billingDuration !== undefined) {
    const bd = String(body.billingDuration).trim().toUpperCase();
    if (!BILLING_DURATIONS.includes(bd)) throw httpError(400, "Invalid billingDuration.");
    data.billingDuration = bd;
  }
  if (body.studentLimit !== undefined) data.studentLimit = Math.max(1, Number(body.studentLimit));
  if (body.teacherLimit !== undefined) data.teacherLimit = Math.max(1, Number(body.teacherLimit));
  if (body.storageLimitGb !== undefined) data.storageLimitGb = Math.max(1, Number(body.storageLimitGb));
  if (body.courseLimit !== undefined) data.courseLimit = Math.max(1, Number(body.courseLimit));
  if (Array.isArray(body.selectedModules)) data.selectedModules = body.selectedModules.map(String);
  if (body.customPrice !== undefined && body.customPrice !== "") {
    data.customPrice = Math.max(0, Number(body.customPrice));
  }

  return prisma.institutionSubscription.update({
    where: { id: subscriptionId },
    data,
    include: {
      institution: { select: { id: true, name: true, code: true } },
      plan: true,
    },
  });
}
