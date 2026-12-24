import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { prisma } from "../../../config/database.js";
import { httpError, parseDateRange, parsePagination, parseSort, toCsv } from "../superadmin.utils.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FRONTEND_TO_PRISMA_ROLE = {
  institution_admin: "INSTITUTION_ADMIN",
  teacher: "TEACHER",
  student: "STUDENT",
  public_instructor: "INSTRUCTOR",
  public_learner: "INDIVIDUAL_LEARNER",
  super_admin: "SUPER_ADMIN",
  support_admin: "SUPPORT_ADMIN",
};

const PRISMA_TO_FRONTEND_ROLE = {
  INSTITUTION_ADMIN: "institution_admin",
  TEACHER: "teacher",
  STUDENT: "student",
  INSTRUCTOR: "public_instructor",
  INDIVIDUAL_LEARNER: "public_learner",
  SUPER_ADMIN: "super_admin",
  SUPPORT_ADMIN: "support_admin",
};

const FRONTEND_TO_PRISMA_STATUS = {
  active: "ACTIVE",
  suspended: "SUSPENDED",
  inactive: "INACTIVE",
};

const PRISMA_TO_FRONTEND_STATUS = {
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  INACTIVE: "Inactive",
};

function parseRole(input) {
  if (!input) return undefined;
  const raw = String(input).trim();
  const mapped = FRONTEND_TO_PRISMA_ROLE[raw.toLowerCase()] || raw.toUpperCase();
  if (!PRISMA_TO_FRONTEND_ROLE[mapped]) {
    throw httpError(400, "Invalid user role.");
  }
  return mapped;
}

function parseStatus(input) {
  if (!input) return undefined;
  const mapped = FRONTEND_TO_PRISMA_STATUS[String(input).trim().toLowerCase()];
  if (!mapped) {
    throw httpError(400, "Invalid account status. Use Active, Suspended, or Inactive.");
  }
  return mapped;
}

function userInclude() {
  return {
    institutionAdminProfile: { include: { institution: { select: { id: true, name: true } } } },
    teacherProfile: { include: { institution: { select: { id: true, name: true } } } },
    studentProfile: { include: { institution: { select: { id: true, name: true } } } },
    instructedCourses: { select: { id: true, title: true } },
    courseEnrollments: { include: { course: { select: { id: true, title: true } } } },
  };
}

function formatUserView(u) {
  const inst =
    u.institutionAdminProfile?.institution ||
    u.teacherProfile?.institution ||
    u.studentProfile?.institution ||
    null;

  const courses =
    u.role === "TEACHER" || u.role === "INSTRUCTOR"
      ? u.instructedCourses || []
      : (u.courseEnrollments || []).map((e) => e.course).filter(Boolean);

  return {
    id: u.id,
    userCode: u.userCode || `USR-${u.id.slice(0, 6).toUpperCase()}`,
    fullName: u.name,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    phone: u.phone || "",
    role: PRISMA_TO_FRONTEND_ROLE[u.role] || u.role.toLowerCase(),
    rawRole: u.role,
    institutionId: inst?.id || null,
    institution: inst?.name || null,
    status: PRISMA_TO_FRONTEND_STATUS[u.status] || (u.isActive ? "Active" : "Inactive"),
    isActive: u.isActive,
    photo: u.photo || "",
    joinedAt: u.createdAt,
    courses,
  };
}

function buildUserWhere(query) {
  const where = {
    role: { not: "SUPER_ADMIN" },
  };

  if (query.role) {
    where.role = parseRole(query.role);
  }

  if (query.status) {
    where.status = parseStatus(query.status);
  }

  const createdAt = parseDateRange(query.from, query.to, "joined date");
  if (createdAt) where.createdAt = createdAt;

  if (query.institution) {
    const instId = String(query.institution).trim();
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { institutionAdminProfile: { institutionId: instId } },
          { teacherProfile: { institutionId: instId } },
          { studentProfile: { institutionId: instId } },
        ],
      },
    ];
  }

  if (query.q?.trim()) {
    const q = query.q.trim();
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { userCode: { contains: q, mode: "insensitive" } },
        ],
      },
    ];
  }

  return where;
}

export async function getUserSummary() {
  const [institutionAdmins, teachers, students, publicInstructors, publicLearners] = await Promise.all([
    prisma.user.count({ where: { role: "INSTITUTION_ADMIN" } }),
    prisma.user.count({ where: { role: "TEACHER" } }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "INSTRUCTOR" } }),
    prisma.user.count({ where: { role: "INDIVIDUAL_LEARNER" } }),
  ]);

  return {
    total: institutionAdmins + teachers + students + publicInstructors + publicLearners,
    institutionAdmins,
    teachers,
    students,
    publicInstructors,
    publicLearners,
  };
}

export async function getUserMeta() {
  const [institutions, courses] = await Promise.all([
    prisma.institution.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.course.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true, institutionId: true },
    }),
  ]);
  return { institutions, courses };
}

export async function listUsers(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = buildUserWhere(query);
  const orderBy = parseSort(query.sortBy, query.sortOrder, ["name", "email", "role", "status", "createdAt"]);

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: userInclude(),
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data: rows.map(formatUserView),
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function exportUsersCsv(query) {
  const where = buildUserWhere(query);
  const rows = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: userInclude(),
  });
  const formatted = rows.map(formatUserView);
  return toCsv(
    ["User ID", "Full Name", "Email", "Phone", "Role", "Institution", "Status", "Joined Date"],
    formatted.map((u) => [
      u.userCode,
      u.fullName,
      u.email,
      u.phone,
      u.role,
      u.institution || "Public",
      u.status,
      new Date(u.joinedAt).toISOString().slice(0, 10),
    ])
  );
}

export async function getUserById(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: userInclude(),
  });
  if (!user) throw httpError(404, "User not found.");
  return formatUserView(user);
}

export async function createUser(body) {
  const fullName = body.fullName?.trim() || [body.firstName, body.lastName].filter(Boolean).join(" ").trim();
  const email = body.email?.trim().toLowerCase();
  const role = parseRole(body.role);
  const status = body.status ? parseStatus(body.status) : "ACTIVE";

  const errors = {};
  if (!fullName || fullName.length < 2) errors.fullName = "Full name is required.";
  if (!email || !EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (!role || role === "SUPER_ADMIN") errors.role = "Select a valid user role.";
  if (["INSTITUTION_ADMIN", "TEACHER", "STUDENT"].includes(role) && !body.institutionId) {
    errors.institutionId = "Institution is required for this role.";
  }
  if (Object.keys(errors).length) throw httpError(400, "Validation failed.", errors);

  const dup = await prisma.user.findUnique({ where: { email } });
  if (dup) throw httpError(409, "An account with this email already exists.", { email: "Email already in use" });

  const parts = fullName.split(/\s+/);
  const firstName = body.firstName?.trim() || parts[0];
  const lastName = body.lastName?.trim() || parts.slice(1).join(" ") || "-";
  const rawPassword = body.password && body.password.length >= 8 ? body.password : crypto.randomBytes(12).toString("hex");
  const passwordHash = await bcrypt.hash(rawPassword, 12);
  const userCode = `USR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        userCode,
        email,
        passwordHash,
        firstName,
        lastName,
        name: fullName,
        phone: body.phone?.trim() || null,
        photo: body.photo || null,
        role,
        status,
        isActive: status === "ACTIVE",
      },
    });

    if (role === "INSTITUTION_ADMIN") {
      await tx.institutionAdminProfile.create({
        data: { userId: user.id, institutionId: body.institutionId },
      });
    } else if (role === "TEACHER" || role === "INSTRUCTOR") {
      await tx.teacherProfile.create({
        data: {
          userId: user.id,
          institutionId: body.institutionId || null,
          employeeCode: body.institutionId ? `EMP-${crypto.randomBytes(3).toString("hex").toUpperCase()}` : null,
          phone: body.phone?.trim() || null,
        },
      });
    } else if (role === "STUDENT") {
      await tx.studentProfile.create({
        data: {
          userId: user.id,
          institutionId: body.institutionId,
          rollNumber: `STU-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        },
      });
    }

    if (Array.isArray(body.courseIds) && body.courseIds.length) {
      if (role === "TEACHER" || role === "INSTRUCTOR") {
        await tx.course.updateMany({
          where: { id: { in: body.courseIds } },
          data: { instructorId: user.id },
        });
      } else if (role === "STUDENT" || role === "INDIVIDUAL_LEARNER") {
        await tx.courseEnrollment.createMany({
          data: body.courseIds.map((courseId) => ({ courseId, studentId: user.id })),
          skipDuplicates: true,
        });
      }
    }

    return tx.user.findUnique({ where: { id: user.id }, include: userInclude() });
  });

  return formatUserView(created);
}

export async function updateUser(id, body) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "User not found.");
  if (existing.role === "SUPER_ADMIN") throw httpError(403, "Super Admin accounts cannot be modified here.");

  const data = {};
  if (body.fullName !== undefined) {
    const fullName = body.fullName.trim();
    if (fullName.length < 2) throw httpError(400, "Full name must be at least 2 characters.");
    const parts = fullName.split(/\s+/);
    data.name = fullName;
    data.firstName = parts[0];
    data.lastName = parts.slice(1).join(" ") || "-";
  }
  if (body.email !== undefined) {
    const email = body.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw httpError(400, "Enter a valid email.");
    if (email !== existing.email) {
      const dup = await prisma.user.findUnique({ where: { email } });
      if (dup) throw httpError(409, "This email is already in use.");
    }
    data.email = email;
  }
  if (body.phone !== undefined) data.phone = body.phone ? body.phone.trim() : null;
  if (body.photo !== undefined) data.photo = body.photo || null;
  if (body.status !== undefined) {
    const nextStatus = parseStatus(body.status);
    data.status = nextStatus;
    data.isActive = nextStatus === "ACTIVE";
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data });

    if (Array.isArray(body.courseIds)) {
      if (existing.role === "TEACHER" || existing.role === "INSTRUCTOR") {
        if (body.courseIds.length) {
          await tx.course.updateMany({
            where: { id: { in: body.courseIds } },
            data: { instructorId: id },
          });
        }
      } else if (existing.role === "STUDENT" || existing.role === "INDIVIDUAL_LEARNER") {
        await tx.courseEnrollment.deleteMany({
          where: { studentId: id, courseId: { notIn: body.courseIds } },
        });
        if (body.courseIds.length) {
          await tx.courseEnrollment.createMany({
            data: body.courseIds.map((courseId) => ({ courseId, studentId: id })),
            skipDuplicates: true,
          });
        }
      }
    }

    return tx.user.findUnique({
      where: { id },
      include: userInclude(),
    });
  });
  return formatUserView(updated);
}

export async function updateUserStatus(id, status, currentUserId) {
  if (id === currentUserId) throw httpError(400, "You cannot deactivate your own account.");
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "User not found.");
  if (existing.role === "SUPER_ADMIN") throw httpError(403, "Cannot change status of a Super Admin.");

  const nextStatus = parseStatus(status);
  const updated = await prisma.user.update({
    where: { id },
    data: { status: nextStatus, isActive: nextStatus === "ACTIVE" },
    include: userInclude(),
  });
  return formatUserView(updated);
}

export async function deleteUser(id, currentUserId) {
  if (id === currentUserId) throw httpError(400, "You cannot delete your own account.");
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "User not found.");
  if (existing.role === "SUPER_ADMIN") throw httpError(403, "Super Admin accounts cannot be deleted.");

  await prisma.$transaction(async (tx) => {
    await tx.instructorRequest.deleteMany({
      where: {
        OR: [{ createdUserId: id }, { email: { equals: existing.email, mode: "insensitive" } }],
      },
    });
    await tx.user.delete({ where: { id } });
  });
  return { id, deleted: true };
}
