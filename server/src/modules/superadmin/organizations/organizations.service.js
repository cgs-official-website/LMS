import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { prisma } from "../../../config/database.js";
import { env } from "../../../config/environment.js";
import { httpError, parseDateRange, parsePagination, parseSort } from "../superadmin.utils.js";
import { sendTransactionalEmail } from "../email-templates/email-templates.service.js";
import { isMaintenanceModeEnabled } from "../settings/settings.service.js";
import { notifySuperAdmins, syncSuperAdminNotificationStatus } from "../notifications/notifications.service.js";
import { calculateInstitutionPlanQuote, DURATION_MULTIPLIERS } from "../plans/planCatalog.js";

const VALID_STATUSES = ["ACTIVE", "PENDING", "SUSPENDED", "INACTIVE"];
const VALID_PAYMENT_METHODS = ["CARD", "UPI", "NETBANKING", "BANK_TRANSFER"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizePaymentMethod(method) {
  const m = String(method || "CARD").trim().toUpperCase();
  if (!VALID_PAYMENT_METHODS.includes(m)) {
    throw httpError(400, `Invalid payment method. Allowed: ${VALID_PAYMENT_METHODS.join(", ")}`);
  }
  return m;
}

function buildOrgPaymentSignature({ orderId, transactionCode, planId, amount }) {
  return crypto
    .createHmac("sha256", env.jwtSecret)
    .update(`${orderId}|${transactionCode}|${planId}|${amount}`)
    .digest("hex");
}

function normalizeStatus(status) {
  const s = String(status || "").trim().toUpperCase();
  if (!VALID_STATUSES.includes(s)) {
    throw httpError(400, `Invalid status. Allowed: ${VALID_STATUSES.join(", ")}`);
  }
  return s;
}

export async function listOrganizations(query) {
  const { page, limit, skip } = parsePagination(query);
  const createdAt = parseDateRange(query.from, query.to, "createdAt");
  const orderBy = parseSort(query.sortBy, query.sortOrder, ["name", "code", "type", "status", "createdAt"]);

  const where = {};
  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { shortName: { contains: q, mode: "insensitive" } },
      { code: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
    ];
  }
  if (query.status) where.status = normalizeStatus(query.status);
  if (query.type?.trim()) where.type = { equals: query.type.trim(), mode: "insensitive" };
  if (createdAt) where.createdAt = createdAt;

  const [data, total] = await Promise.all([
    prisma.institution.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        admins: {
          take: 1,
          include: {
            user: {
              select: { id: true, name: true, email: true, status: true, isActive: true },
            },
          },
        },
        _count: {
          select: {
            students: true,
            teachers: true,
            courses: true,
            admins: true,
            subscriptions: true,
          },
        },
        subscriptions: {
          take: 1,
          orderBy: { createdAt: "desc" },
          include: {
            plan: {
              select: {
                id: true,
                name: true,
                price: true,
                billingDuration: true,
                durationDays: true,
                studentLimit: true,
                teacherLimit: true,
                storageLimitGb: true,
                courseLimit: true,
                modules: true,
              },
            },
          },
        },
        payments: {
          take: 1,
          where: { type: "INSTITUTION_SUBSCRIPTION" },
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
        },
      },
    }),
    prisma.institution.count({ where }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getOrganizationById(id) {
  const inst = await prisma.institution.findUnique({
    where: { id },
    include: {
      admins: {
        include: {
          user: {
            select: {
              id: true,
              userCode: true,
              name: true,
              email: true,
              phone: true,
              status: true,
              isActive: true,
              createdAt: true,
            },
          },
        },
      },
      subscriptions: {
        orderBy: { createdAt: "desc" },
        include: { plan: true },
      },
      courses: {
        take: 10,
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, type: true, price: true, status: true, createdAt: true },
      },
      payments: {
        take: 10,
        orderBy: { createdAt: "desc" },
      },
      _count: {
        select: {
          students: true,
          teachers: true,
          courses: true,
          admins: true,
          departments: true,
          supportReports: true,
        },
      },
    },
  });

  if (!inst) throw httpError(404, "Institution not found.");
  return inst;
}

export async function createOrganization(body) {
  const name = body.name?.trim();
  const code = (body.code?.trim() || `CLG-${Date.now().toString().slice(-5)}`).toUpperCase();
  const email = body.email?.trim().toLowerCase() || null;
  const phone = body.phone?.trim() || null;

  if (!name || name.length < 2) throw httpError(400, "Institution name is required (min 2 chars).");
  if (!code || code.length < 2) throw httpError(400, "Institution code is required (min 2 chars).");
  if (email && !EMAIL_RE.test(email)) throw httpError(400, "Enter a valid institution email.");

  const existingCode = await prisma.institution.findUnique({ where: { code } });
  if (existingCode) throw httpError(409, `Institution code '${code}' already exists.`);

  const planId = body.planId?.trim() || null;
  let selectedPlan = null;
  if (planId) {
    selectedPlan = await prisma.subscriptionPlan.findFirst({
      where: { id: planId, planType: "INSTITUTION", isActive: true },
    });
    if (!selectedPlan) {
      throw httpError(404, "Selected institution subscription plan is not active or not found.");
    }
  }

  const paymentMethod = normalizePaymentMethod(body.paymentMethod || body.method || "CARD");
  // When onboarding with a subscription plan, keep institution & admin inactive until payment succeeds
  const status = selectedPlan ? "PENDING" : body.status ? normalizeStatus(body.status) : "ACTIVE";

  // Validate optional initial Institution Admin account (supports nested `admin` or flat `adminName`/`adminEmail`/`password`)
  let admin = body.admin;
  if (!admin && body.adminEmail?.trim() && body.password) {
    const parts = String(body.adminName || "College Admin").trim().split(/\s+/);
    admin = {
      firstName: parts[0],
      lastName: parts.slice(1).join(" ") || "Admin",
      email: body.adminEmail.trim(),
      password: body.password,
    };
  }
  if (admin) {
    if (!admin.firstName?.trim() || !admin.lastName?.trim() || !admin.email?.trim() || !admin.password) {
      throw httpError(400, "Admin firstName, lastName, email, and password are required when onboarding an admin.");
    }
    if (!EMAIL_RE.test(admin.email.trim())) {
      throw httpError(400, "Enter a valid admin email.");
    }
    if (admin.password.length < 8) {
      throw httpError(400, "Admin password must be at least 8 characters.");
    }
    const existingAdmin = await prisma.user.findUnique({
      where: { email: admin.email.trim().toLowerCase() },
    });
    if (existingAdmin) {
      throw httpError(409, "An account with this admin email already exists.");
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    const institution = await tx.institution.create({
      data: {
        name,
        shortName: body.shortName?.trim() || null,
        code,
        email,
        phone,
        type: body.type?.trim() || "College",
        status,
        address: body.address?.trim() || null,
        city: body.city?.trim() || null,
        state: body.state?.trim() || null,
        country: body.country?.trim() || "India",
        pincode: body.pincode?.trim() || null,
        website: body.website?.trim() || null,
      },
    });

    let createdAdminUser = null;
    if (admin) {
      const firstName = admin.firstName.trim();
      const lastName = admin.lastName.trim();
      const passwordHash = await bcrypt.hash(admin.password, 12);
      const adminActive = !selectedPlan && status === "ACTIVE";
      createdAdminUser = await tx.user.create({
        data: {
          firstName,
          lastName,
          name: `${firstName} ${lastName}`,
          email: admin.email.trim().toLowerCase(),
          phone: admin.phone?.trim() || null,
          passwordHash,
          role: "INSTITUTION_ADMIN",
          status: adminActive ? "ACTIVE" : "INACTIVE",
          isActive: adminActive,
        },
      });
      await tx.institutionAdminProfile.create({
        data: {
          userId: createdAdminUser.id,
          institutionId: institution.id,
        },
      });
    }

    let createdSubscription = null;
    let createdPayment = null;

    if (selectedPlan) {
      const now = new Date();
      const durKey = selectedPlan.billingDuration || "MONTHLY";
      const days =
        Number(selectedPlan.durationDays) > 0
          ? Number(selectedPlan.durationDays)
          : DURATION_MULTIPLIERS[durKey]?.days || 30;
      const expiryDate = new Date(now.getTime() + days * 86400000);
      const planModules = Array.isArray(selectedPlan.modules) ? [...selectedPlan.modules] : [];
      const amount = Number(selectedPlan.price || 0);

      createdSubscription = await tx.institutionSubscription.create({
        data: {
          institutionId: institution.id,
          planId: selectedPlan.id,
          status: "PENDING",
          institutionType: selectedPlan.institutionType || institution.type,
          billingDuration: selectedPlan.billingDuration,
          studentLimit: selectedPlan.studentLimit,
          teacherLimit: selectedPlan.teacherLimit,
          storageLimitGb: selectedPlan.storageLimitGb,
          courseLimit: selectedPlan.courseLimit,
          selectedModules: planModules,
          customPrice: amount,
          startDate: now,
          expiryDate,
        },
        include: { plan: true },
      });

      const transactionCode = `TXN-INST-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const gatewayRef = `ORD-INST-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

      createdPayment = await tx.paymentTransaction.create({
        data: {
          transactionCode,
          type: "INSTITUTION_SUBSCRIPTION",
          status: "PENDING",
          amount,
          currency: "INR",
          method: paymentMethod,
          gatewayName: "UNIFIED_PAY",
          gatewayRef,
          remarks: `Institution onboarding plan payment pending: ${selectedPlan.name}`,
          institutionId: institution.id,
          subscriptionId: createdSubscription.id,
          userId: createdAdminUser?.id || null,
        },
      });
    }

    return { institution, subscription: createdSubscription, payment: createdPayment };
  });

  const hydrated = await getOrganizationById(result.institution.id);

  if (result.payment && result.subscription && selectedPlan) {
    const paymentSignature = buildOrgPaymentSignature({
      orderId: result.payment.id,
      transactionCode: result.payment.transactionCode,
      planId: selectedPlan.id,
      amount: result.payment.amount,
    });

    return {
      ...hydrated,
      checkout: {
        orderId: result.payment.id,
        institutionId: hydrated.id,
        subscriptionId: result.subscription.id,
        transactionCode: result.payment.transactionCode,
        gatewayRef: result.payment.gatewayRef,
        amount: result.payment.amount,
        currency: result.payment.currency,
        method: result.payment.method,
        plan: selectedPlan,
        paymentSignature,
      },
    };
  }

  return hydrated;
}

export async function updateOrganization(id, body) {
  const existing = await prisma.institution.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Institution not found.");

  const data = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (name.length < 2) throw httpError(400, "Institution name must be at least 2 characters.");
    data.name = name;
  }
  if (body.code !== undefined) {
    const code = body.code.trim().toUpperCase();
    if (code.length < 2) throw httpError(400, "Institution code must be at least 2 characters.");
    if (code !== existing.code) {
      const dup = await prisma.institution.findUnique({ where: { code } });
      if (dup) throw httpError(409, `Institution code '${code}' already exists.`);
    }
    data.code = code;
  }
  if (body.email !== undefined) {
    const email = body.email ? body.email.trim().toLowerCase() : null;
    if (email && !EMAIL_RE.test(email)) throw httpError(400, "Enter a valid institution email.");
    data.email = email;
  }
  if (body.status !== undefined) data.status = normalizeStatus(body.status);

  for (const field of ["shortName", "phone", "type", "address", "city", "state", "country", "pincode", "website"]) {
    if (body[field] !== undefined) {
      data[field] = body[field] ? String(body[field]).trim() : null;
    }
  }

  return prisma.institution.update({ where: { id }, data });
}

export async function createInstitutionRequest(body) {
  if (await isMaintenanceModeEnabled()) {
    throw httpError(503, "Platform is currently in maintenance mode. Registration is temporarily disabled.");
  }

  const name = body.name?.trim();
  const code = (body.code?.trim() || `INST-${Date.now().toString().slice(-6)}`).toUpperCase();
  const email = body.email?.trim().toLowerCase();
  const phone = body.phone?.trim() || null;
  const adminName = body.adminName?.trim();
  const adminEmail = body.adminEmail?.trim().toLowerCase();
  const password = body.password;

  if (!name || name.length < 2) throw httpError(400, "Institution name is required (min 2 characters).");
  if (!email || !EMAIL_RE.test(email)) throw httpError(400, "Enter a valid institution official email.");
  if (!code || code.length < 2) throw httpError(400, "Institution code must be at least 2 characters.");
  if (!adminName || adminName.length < 2) throw httpError(400, "Admin full name is required.");
  if (!adminEmail || !EMAIL_RE.test(adminEmail)) throw httpError(400, "Enter a valid admin email address.");
  if (!password || String(password).length < 8) throw httpError(400, "Password must be at least 8 characters.");

  const [existingCode, existingInstEmail, existingAdminUser] = await Promise.all([
    prisma.institution.findUnique({ where: { code } }),
    prisma.institution.findFirst({ where: { email: { equals: email, mode: "insensitive" } } }),
    prisma.user.findUnique({ where: { email: adminEmail } }),
  ]);

  if (existingCode) throw httpError(409, `Institution code '${code}' already exists.`);
  if (existingInstEmail) throw httpError(409, "An institution with this official email already exists.");
  if (existingAdminUser) throw httpError(409, "An account with this admin email already exists.");

  let selectedPlan = null;
  if (body.planId) {
    selectedPlan = await prisma.subscriptionPlan.findFirst({
      where: { id: String(body.planId), planType: "INSTITUTION", isActive: true },
    });
    if (!selectedPlan) throw httpError(404, "Selected institution subscription plan not found.");
  }

  const nameParts = adminName.split(/\s+/);
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(" ") || "Admin";
  const passwordHash = await bcrypt.hash(password, 12);

  const result = await prisma.$transaction(async (tx) => {
    const institution = await tx.institution.create({
      data: {
        name,
        shortName: body.shortName?.trim() || null,
        code,
        email,
        phone,
        type: body.type?.trim() || "College",
        status: "PENDING",
        address: body.address?.trim() || null,
        city: body.city?.trim() || null,
        state: body.state?.trim() || null,
        country: body.country?.trim() || "India",
        pincode: body.pincode?.trim() || null,
        website: body.website?.trim() || null,
      },
    });

    const adminUser = await tx.user.create({
      data: {
        firstName,
        lastName,
        name: `${firstName} ${lastName}`,
        email: adminEmail,
        phone,
        passwordHash,
        role: "INSTITUTION_ADMIN",
        status: "INACTIVE",
        isActive: false,
      },
    });

    await tx.institutionAdminProfile.create({
      data: {
        userId: adminUser.id,
        institutionId: institution.id,
      },
    });

    if (selectedPlan) {
      const durKey = String(selectedPlan.billingDuration || "MONTHLY").trim().toUpperCase();
      const days = DURATION_MULTIPLIERS[durKey]?.days || selectedPlan.durationDays || 30;
      const start = new Date();
      const expiry = new Date(start.getTime() + days * 86400000);

      await tx.institutionSubscription.create({
        data: {
          institutionId: institution.id,
          planId: selectedPlan.id,
          status: "PENDING",
          institutionType: selectedPlan.institutionType || institution.type,
          billingDuration: selectedPlan.billingDuration,
          studentLimit: selectedPlan.studentLimit,
          teacherLimit: selectedPlan.teacherLimit,
          storageLimitGb: selectedPlan.storageLimitGb,
          courseLimit: selectedPlan.courseLimit,
          selectedModules: selectedPlan.modules || [],
          customPrice: selectedPlan.price,
          startDate: start,
          expiryDate: expiry,
        },
      });
    }

    return {
      ...institution,
      admin: { id: adminUser.id, name: adminUser.name, email: adminUser.email, status: adminUser.status },
    };
  });

  await notifySuperAdmins({
    title: "New Institution Request",
    message: `${result.name} (${result.admin.name}) submitted an institution onboarding request.`,
    type: "ANNOUNCEMENT",
    eventKey: "INSTITUTION_REQUEST",
    actorName: result.admin.name,
    actorEmail: result.admin.email,
    actorRole: "INSTITUTION_ADMIN",
    requestStatus: "PENDING",
    actionUrl: "/superadmin/organizations",
    metadata: {
      institutionId: result.id,
      institutionName: result.name,
      institutionType: result.type,
      institutionEmail: result.email,
    },
  }).catch((err) => {
    console.warn("Institution request notification error:", err.message);
  });

  return result;
}

export async function initiateOrganizationPayment(id, body = {}) {
  const existing = await prisma.institution.findUnique({
    where: { id },
    include: {
      admins: { take: 1, select: { userId: true } },
      subscriptions: {
        orderBy: { createdAt: "desc" },
        include: { plan: true },
      },
    },
  });
  if (!existing) throw httpError(404, "Institution not found.");

  const method = normalizePaymentMethod(body.method || body.paymentMethod || "CARD");
  const requestedPlanId = body.planId?.trim() || null;

  let plan = null;
  if (requestedPlanId) {
    plan = await prisma.subscriptionPlan.findFirst({
      where: { id: requestedPlanId, planType: "INSTITUTION", isActive: true },
    });
    if (!plan) {
      throw httpError(404, "Selected institution subscription plan is not active or not found.");
    }
  } else {
    const pendingSub = existing.subscriptions.find((s) => s.status === "PENDING") || existing.subscriptions[0];
    if (pendingSub?.plan) {
      plan = pendingSub.plan;
    }
  }

  if (!plan) {
    throw httpError(400, "Please select an institution subscription plan before proceeding to payment.");
  }

  const durKey = plan.billingDuration || "MONTHLY";
  const days =
    Number(plan.durationDays) > 0
      ? Number(plan.durationDays)
      : DURATION_MULTIPLIERS[durKey]?.days || 30;
  const now = new Date();
  const expiryDate = new Date(now.getTime() + days * 86400000);
  const planModules = Array.isArray(plan.modules) ? [...plan.modules] : [];
  const pendingExistingSub = existing.subscriptions.find((s) => s.status === "PENDING");
  const amount = Number(plan.price || 0);

  const transactionCode = `TXN-INST-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const gatewayRef = `ORD-INST-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const { subscription, payment } = await prisma.$transaction(async (tx) => {
    const subData = {
      planId: plan.id,
      status: "PENDING",
      institutionType: plan.institutionType || existing.type,
      billingDuration: plan.billingDuration,
      studentLimit: plan.studentLimit,
      teacherLimit: plan.teacherLimit,
      storageLimitGb: plan.storageLimitGb,
      courseLimit: plan.courseLimit,
      selectedModules: planModules,
      customPrice: amount,
      startDate: now,
      expiryDate,
    };

    const sub = pendingExistingSub
      ? await tx.institutionSubscription.update({
          where: { id: pendingExistingSub.id },
          data: subData,
        })
      : await tx.institutionSubscription.create({
          data: {
            institutionId: existing.id,
            ...subData,
          },
        });

    const pay = await tx.paymentTransaction.create({
      data: {
        transactionCode,
        type: "INSTITUTION_SUBSCRIPTION",
        status: "PENDING",
        amount,
        currency: "INR",
        method,
        gatewayName: "UNIFIED_PAY",
        gatewayRef,
        remarks: `Institution subscription checkout: ${plan.name}`,
        institutionId: existing.id,
        subscriptionId: sub.id,
        userId: existing.admins[0]?.userId || null,
      },
    });

    return { subscription: sub, payment: pay };
  });

  const paymentSignature = buildOrgPaymentSignature({
    orderId: payment.id,
    transactionCode: payment.transactionCode,
    planId: plan.id,
    amount: payment.amount,
  });

  return {
    orderId: payment.id,
    institutionId: existing.id,
    subscriptionId: subscription.id,
    transactionCode: payment.transactionCode,
    gatewayRef: payment.gatewayRef,
    amount: payment.amount,
    currency: payment.currency,
    method: payment.method,
    plan,
    paymentSignature,
  };
}

export async function confirmOrganizationPayment(id, body = {}) {
  const orderId = String(body.orderId || "").trim();
  const transactionCode = String(body.transactionCode || "").trim();
  const paymentSignature = String(body.paymentSignature || "").trim();
  const gatewayPaymentId = body.gatewayPaymentId ? String(body.gatewayPaymentId).trim() : null;
  const outcome = String(body.outcome || "SUCCESSFUL").trim().toUpperCase();
  const failureReason = body.failureReason ? String(body.failureReason).trim() : "";

  if (!orderId) {
    throw httpError(400, "orderId is required to confirm subscription payment.");
  }
  if (!["SUCCESSFUL", "FAILED", "PENDING"].includes(outcome)) {
    throw httpError(400, "outcome must be SUCCESSFUL, FAILED, or PENDING.");
  }

  const payment = await prisma.paymentTransaction.findFirst({
    where: {
      id: orderId,
      institutionId: id,
      type: "INSTITUTION_SUBSCRIPTION",
    },
    include: {
      subscription: { include: { plan: true } },
      institution: {
        include: {
          admins: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
        },
      },
    },
  });

  if (!payment || !payment.subscription || !payment.institution) {
    throw httpError(404, "Institution subscription payment order not found.");
  }

  if (transactionCode && payment.transactionCode !== transactionCode) {
    throw httpError(400, "Transaction code mismatch during payment confirmation.");
  }

  const expectedSig = buildOrgPaymentSignature({
    orderId: payment.id,
    transactionCode: payment.transactionCode,
    planId: payment.subscription.planId,
    amount: payment.amount,
  });

  const providedBuf = Buffer.from(paymentSignature, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (!paymentSignature || providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    throw httpError(400, "Invalid payment verification signature.");
  }

  const nextMethod = body.method ? normalizePaymentMethod(body.method) : payment.method;
  const now = new Date();
  const plan = payment.subscription.plan;
  const durKey = payment.subscription.billingDuration || plan?.billingDuration || "MONTHLY";
  const days =
    Number(plan?.durationDays) > 0
      ? Number(plan.durationDays)
      : DURATION_MULTIPLIERS[durKey]?.days || 30;
  const planModules =
    Array.isArray(plan?.modules) && plan.modules.length
      ? [...plan.modules]
      : Array.isArray(payment.subscription.selectedModules)
      ? [...payment.subscription.selectedModules]
      : [];

  const txResult = await prisma.$transaction(async (tx) => {
    if (outcome === "SUCCESSFUL") {
      await tx.institutionSubscription.updateMany({
        where: {
          institutionId: id,
          status: "ACTIVE",
          id: { not: payment.subscriptionId },
        },
        data: { status: "EXPIRED" },
      });

      const updatedSub = await tx.institutionSubscription.update({
        where: { id: payment.subscriptionId },
        data: {
          status: "ACTIVE",
          studentLimit: plan?.studentLimit ?? payment.subscription.studentLimit,
          teacherLimit: plan?.teacherLimit ?? payment.subscription.teacherLimit,
          storageLimitGb: plan?.storageLimitGb ?? payment.subscription.storageLimitGb,
          courseLimit: plan?.courseLimit ?? payment.subscription.courseLimit,
          selectedModules: planModules,
          startDate: now,
          expiryDate: new Date(now.getTime() + days * 86400000),
        },
        include: { plan: true },
      });

      const updatedPayment = await tx.paymentTransaction.update({
        where: { id: payment.id },
        data: {
          status: "SUCCESSFUL",
          paidAt: now,
          method: nextMethod,
          gatewayRef: gatewayPaymentId || payment.gatewayRef,
          remarks: `Subscription payment confirmed for ${plan?.name || "selected plan"}.`,
        },
      });

      const updatedInst = await tx.institution.update({
        where: { id },
        data: { status: "ACTIVE" },
      });

      const adminUserIds = payment.institution.admins.map((a) => a.userId);
      if (adminUserIds.length) {
        await tx.user.updateMany({
          where: { id: { in: adminUserIds } },
          data: { status: "ACTIVE", isActive: true },
        });

        await tx.notification.createMany({
          data: adminUserIds.map((uid) => ({
            recipientId: uid,
            title: `Plan Activated: ${plan?.name || "Institution Plan"}`,
            message: `Payment confirmed for "${updatedInst.name}". Unlocked ${planModules.length} subscribed modules.`,
            type: "ANNOUNCEMENT",
            actionUrl: "/institution/billing",
          })),
        });
      }

      return { updatedSub, updatedPayment, updatedInst };
    }

    // Payment FAILED or still PENDING -> Keep institution inactive and keep subscription PENDING
    const hasOtherActiveSub = await tx.institutionSubscription.findFirst({
      where: {
        institutionId: id,
        id: { not: payment.subscriptionId },
        status: "ACTIVE",
        expiryDate: { gte: now },
      },
    });

    const updatedSub = await tx.institutionSubscription.update({
      where: { id: payment.subscriptionId },
      data: { status: "PENDING" },
      include: { plan: true },
    });

    const updatedPayment = await tx.paymentTransaction.update({
      where: { id: payment.id },
      data: {
        status: outcome,
        paidAt: null,
        method: nextMethod,
        remarks:
          failureReason ||
          (outcome === "FAILED"
            ? `Payment failed for ${plan?.name || "selected plan"}. Institution remains inactive.`
            : `Payment pending for ${plan?.name || "selected plan"}. Institution remains inactive.`),
      },
    });

    let updatedInst = payment.institution;
    if (!hasOtherActiveSub) {
      const nextInstStatus = outcome === "FAILED" ? "INACTIVE" : "PENDING";
      updatedInst = await tx.institution.update({
        where: { id },
        data: { status: nextInstStatus },
      });

      const adminUserIds = payment.institution.admins.map((a) => a.userId);
      if (adminUserIds.length) {
        await tx.user.updateMany({
          where: { id: { in: adminUserIds } },
          data: { status: "INACTIVE", isActive: false },
        });
      }
    }

    return { updatedSub, updatedPayment, updatedInst };
  });

  if (outcome === "SUCCESSFUL") {
    const primaryAdmin = payment.institution.admins[0]?.user;
    const recipient = primaryAdmin?.email || payment.institution.email;
    if (recipient) {
      await sendTransactionalEmail({
        to: recipient,
        recipientRole: "INSTITUTION_ADMIN",
        subject: `Subscription Activated — ${txResult.updatedInst.name} | Unified LMS`,
        html: `<p>Hello ${primaryAdmin?.name || txResult.updatedInst.name},</p><p>Your payment (${txResult.updatedPayment.transactionCode}) for the <strong>${plan?.name || "Institution"}</strong> plan is confirmed and <strong>${txResult.updatedInst.name}</strong> is now active with ${planModules.length} enabled modules.</p><p>Sign in at <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/login">/login</a> to access your Institution Dashboard.</p>`,
      }).catch((err) => {
        console.warn("Institution activation email dispatch error:", err.message);
      });
    }

    await syncSuperAdminNotificationStatus({
      eventKey: "INSTITUTION_REQUEST",
      actorEmail: primaryAdmin?.email || payment.institution.email,
      nextStatus: "APPROVED",
    }).catch(() => {});
  }

  const hydrated = await getOrganizationById(id);
  return {
    institution: hydrated,
    subscription: txResult.updatedSub,
    payment: txResult.updatedPayment,
    activated: outcome === "SUCCESSFUL",
    outcome,
  };
}

export async function approveOrganization(id) {
  const existing = await prisma.institution.findUnique({
    where: { id },
    include: {
      admins: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      subscriptions: {
        where: { status: "PENDING" },
        include: {
          plan: true,
          payments: {
            where: { status: "SUCCESSFUL" },
            take: 1,
          },
        },
      },
    },
  });
  if (!existing) throw httpError(404, "Institution not found.");

  const unpaidPendingSub = existing.subscriptions.find((sub) => !sub.payments || sub.payments.length === 0);
  if (unpaidPendingSub) {
    throw httpError(
      402,
      `Subscription payment for "${unpaidPendingSub.plan?.name || "selected plan"}" is not confirmed yet. Complete payment before activating this institution.`
    );
  }

  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const inst = await tx.institution.update({
      where: { id },
      data: { status: "ACTIVE" },
    });

    const adminUserIds = existing.admins.map((a) => a.userId);
    if (adminUserIds.length) {
      await tx.user.updateMany({
        where: { id: { in: adminUserIds } },
        data: { status: "ACTIVE", isActive: true },
      });

      await tx.notification.createMany({
        data: adminUserIds.map((uid) => ({
          recipientId: uid,
          title: `Institution Approved: ${inst.name}`,
          message: `Your institution "${inst.name}" has been approved. Sign in to access your Institution Admin dashboard.`,
          type: "ANNOUNCEMENT",
          actionUrl: "/institution-admin/support",
        })),
      });
    }

    for (const sub of existing.subscriptions) {
      const durKey = sub.billingDuration || sub.plan?.billingDuration || "MONTHLY";
      const days =
        Number(sub.plan?.durationDays) > 0
          ? Number(sub.plan.durationDays)
          : DURATION_MULTIPLIERS[durKey]?.days || 30;
      await tx.institutionSubscription.update({
        where: { id: sub.id },
        data: {
          status: "ACTIVE",
          startDate: now,
          expiryDate: new Date(now.getTime() + days * 86400000),
        },
      });
    }

    return inst;
  });

  const primaryAdmin = existing.admins[0]?.user;
  const recipient = primaryAdmin?.email || existing.email;
  if (recipient) {
    await sendTransactionalEmail({
      to: recipient,
      recipientRole: "INSTITUTION_ADMIN",
      subject: `Institution Approved — ${updated.name} | Unified LMS`,
      html: `<p>Hello ${primaryAdmin?.name || updated.name},</p><p>Your institution <strong>${updated.name}</strong> has been approved by Super Admin and is now active. You can now sign in at <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/login">/login</a> to access your Institution Dashboard.</p>`,
    }).catch((err) => {
      console.warn("Institution approval email dispatch error:", err.message);
    });
  }

  await syncSuperAdminNotificationStatus({
    eventKey: "INSTITUTION_REQUEST",
    actorEmail: primaryAdmin?.email || existing.email,
    nextStatus: "APPROVED",
  }).catch((err) => {
    console.warn("Institution notification status sync error:", err.message);
  });

  return updated;
}

export async function updateOrganizationStatus(id, status) {
  const existing = await prisma.institution.findUnique({
    where: { id },
    include: { admins: { select: { userId: true } } },
  });
  if (!existing) throw httpError(404, "Institution not found.");

  const nextStatus = normalizeStatus(status);
  if (nextStatus === "ACTIVE" && existing.status !== "ACTIVE") {
    const pendingSubs = await prisma.institutionSubscription.findMany({
      where: { institutionId: id, status: "PENDING" },
      include: {
        plan: true,
        payments: { where: { status: "SUCCESSFUL" }, take: 1 },
      },
    });
    const hasUnpaidPending = pendingSubs.some((sub) => !sub.payments?.length);
    if (hasUnpaidPending) {
      throw httpError(
        402,
        "Cannot activate institution while subscription payment is pending or failed. Complete payment first."
      );
    }
    if (existing.status === "PENDING") {
      return approveOrganization(id);
    }
  }

  return prisma.$transaction(async (tx) => {
    const inst = await tx.institution.update({
      where: { id },
      data: { status: nextStatus },
    });

    const adminIds = existing.admins.map((a) => a.userId);
    if (adminIds.length) {
      await tx.user.updateMany({
        where: { id: { in: adminIds } },
        data: {
          status: nextStatus === "ACTIVE" ? "ACTIVE" : nextStatus === "SUSPENDED" ? "SUSPENDED" : "INACTIVE",
          isActive: nextStatus === "ACTIVE",
        },
      });
    }

    return inst;
  });
}

export async function deleteOrganization(id, { force = false } = {}) {
  const inst = await prisma.institution.findUnique({
    where: { id },
    include: {
      admins: { include: { user: { select: { id: true, email: true } } } },
      _count: {
        select: {
          students: true,
          teachers: true,
          courses: true,
          payments: true,
          subscriptions: true,
        },
      },
    },
  });
  if (!inst) throw httpError(404, "Institution not found.");

  const deps = inst._count;
  const nonPendingSubs = inst.status === "PENDING" ? 0 : deps.subscriptions;
  const totalDeps = deps.students + deps.teachers + deps.courses + deps.payments + nonPendingSubs;
  if (totalDeps > 0 && !force) {
    throw httpError(
      409,
      "Institution has linked students, teachers, courses, subscriptions, or payments. Deactivate it instead or pass ?force=true."
    );
  }

  const adminUserIds = inst.admins.map((a) => a.userId);

  await prisma.$transaction(async (tx) => {
    await tx.institution.delete({ where: { id } });
    if (adminUserIds.length) {
      await tx.user.deleteMany({
        where: {
          id: { in: adminUserIds },
          role: "INSTITUTION_ADMIN",
          institutionAdminProfile: null,
        },
      });
    }
  });

  if (inst.status === "PENDING") {
    await syncSuperAdminNotificationStatus({
      eventKey: "INSTITUTION_REQUEST",
      actorEmail: inst.admins[0]?.user?.email || inst.email,
      nextStatus: "REJECTED",
    }).catch((err) => {
      console.warn("Institution deletion notification sync error:", err.message);
    });
  }

  return { id, deleted: true };
}
