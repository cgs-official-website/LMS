import bcrypt from "bcryptjs";
import { prisma } from "../../../config/database.js";
import { httpError, parseDateRange, parsePagination, parseSort } from "../superadmin.utils.js";
import { sendTransactionalEmail } from "../email-templates/email-templates.service.js";
import { isMaintenanceModeEnabled } from "../settings/settings.service.js";
import { notifySuperAdmins, syncSuperAdminNotificationStatus } from "../notifications/notifications.service.js";
import { calculateInstitutionPlanQuote, DURATION_MULTIPLIERS } from "../plans/planCatalog.js";

const VALID_STATUSES = ["ACTIVE", "PENDING", "SUSPENDED", "INACTIVE"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
          orderBy: { expiryDate: "desc" },
          include: { plan: { select: { id: true, name: true, price: true } } },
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

  const status = body.status ? normalizeStatus(body.status) : "ACTIVE";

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

    if (admin) {
      const firstName = admin.firstName.trim();
      const lastName = admin.lastName.trim();
      const passwordHash = await bcrypt.hash(admin.password, 12);
      const user = await tx.user.create({
        data: {
          firstName,
          lastName,
          name: `${firstName} ${lastName}`,
          email: admin.email.trim().toLowerCase(),
          phone: admin.phone?.trim() || null,
          passwordHash,
          role: "INSTITUTION_ADMIN",
          status: "ACTIVE",
          isActive: true,
        },
      });
      await tx.institutionAdminProfile.create({
        data: {
          userId: user.id,
          institutionId: institution.id,
        },
      });
    }

    return institution;
  });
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
        include: { plan: true },
      },
    },
  });
  if (!existing) throw httpError(404, "Institution not found.");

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
      const days = DURATION_MULTIPLIERS[durKey]?.days || sub.plan?.durationDays || 30;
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
  if (nextStatus === "ACTIVE" && existing.status === "PENDING") {
    return approveOrganization(id);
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
