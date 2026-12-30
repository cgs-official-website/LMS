import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../../../config/database.js";
import { env } from "../../../config/environment.js";
import { httpError, parsePagination, parseSort } from "../superadmin.utils.js";
import { sendTransactionalEmail } from "../email-templates/email-templates.service.js";
import { notifySuperAdmins, syncSuperAdminNotificationStatus } from "../notifications/notifications.service.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REQUEST_UPLOAD_DIR = path.resolve(__dirname, "../../../../uploads/instructor-requests");
const ALLOWED_DOC_EXTS = new Set([".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg"]);
const ALLOWED_DOC_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
]);
const MAX_DOC_BYTES = 5 * 1024 * 1024;

const APP_STATUSES = ["PENDING", "APPROVED", "REJECTED"];
const ACC_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PUBLIC_INSTRUCTOR_WHERE = {
  role: "INSTRUCTOR",
  OR: [
    { teacherProfile: { is: null } },
    { teacherProfile: { is: { institutionId: null } } },
  ],
};

const INSTRUCTOR_SELECT = {
  id: true,
  userCode: true,
  name: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  photo: true,
  role: true,
  status: true,
  isActive: true,
  activationExpiresAt: true,
  createdAt: true,
  updatedAt: true,
  teacherProfile: {
    include: {
      institution: { select: { id: true, name: true, code: true } },
      department: { select: { id: true, name: true } },
    },
  },
  instructedCourses: {
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { id: true, name: true } },
      materials: true,
      _count: { select: { enrollments: true, modules: true, materials: true, quizzes: true, assignments: true } },
    },
  },
  _count: {
    select: { instructedCourses: true },
  },
};

async function syncApprovedInstructorRequests() {
  const approvedRequests = await prisma.instructorRequest.findMany({
    where: { status: "APPROVED" },
  });
  if (!approvedRequests.length) return;

  for (const req of approvedRequests) {
    const emailLower = String(req.email || "").trim().toLowerCase();
    if (!emailLower) continue;

    let linkedUser = null;
    if (req.createdUserId) {
      linkedUser = await prisma.user.findUnique({
        where: { id: req.createdUserId },
        include: { teacherProfile: true },
      });
    }
    if (!linkedUser) {
      linkedUser = await prisma.user.findFirst({
        where: { email: { equals: emailLower, mode: "insensitive" } },
        include: { teacherProfile: true },
      });
    }

    if (!linkedUser) {
      const parts = String(req.fullName || "Instructor").trim().split(/\s+/);
      const firstName = parts[0];
      const lastName = parts.slice(1).join(" ") || "-";
      const initialPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 12);
      const { activationTokenHash, activationExpiresAt } = generateActivationTokenPair();

      if (linkedUser.role === "TEACHER" || linkedUser.teacherProfile?.institutionId) {
      continue;
    }

    await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            userCode: `INS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
            email: emailLower,
            passwordHash: initialPasswordHash,
            firstName,
            lastName,
            name: req.fullName,
            phone: req.phone || null,
            role: "INSTRUCTOR",
            status: "INACTIVE",
            isActive: false,
            activationTokenHash,
            activationExpiresAt,
          },
        });

        await tx.teacherProfile.create({
          data: {
            userId: created.id,
            phone: req.phone || null,
            qualification: req.qualification || null,
            specialization: req.areaOfExpertise || null,
            experienceYears: Number(req.teachingExperience || 0),
            bio: req.description || null,
            applicationStatus: "APPROVED",
            reviewNote: req.currentOrganization ? `Organization: ${req.currentOrganization}` : null,
            reviewedAt: req.reviewedAt || new Date(),
          },
        });

        await tx.instructorRequest.update({
          where: { id: req.id },
          data: { createdUserId: created.id },
        });
      });
      continue;
    }

    if (linkedUser.role === "TEACHER" || linkedUser.teacherProfile?.institutionId) {
      continue;
    }

    await prisma.$transaction(async (tx) => {
      if (linkedUser.role === "INDIVIDUAL_LEARNER") {
        await tx.user.update({
          where: { id: linkedUser.id },
          data: { role: "INSTRUCTOR" },
        });
      }

      if (!linkedUser.teacherProfile) {
        await tx.teacherProfile.create({
          data: {
            userId: linkedUser.id,
            phone: req.phone || linkedUser.phone || null,
            qualification: req.qualification || null,
            specialization: req.areaOfExpertise || null,
            experienceYears: Number(req.teachingExperience || 0),
            bio: req.description || null,
            applicationStatus: "APPROVED",
            reviewNote: req.currentOrganization ? `Organization: ${req.currentOrganization}` : null,
            reviewedAt: req.reviewedAt || new Date(),
          },
        });
      } else if (linkedUser.teacherProfile.applicationStatus !== "APPROVED") {
        await tx.teacherProfile.update({
          where: { userId: linkedUser.id },
          data: {
            applicationStatus: "APPROVED",
            reviewedAt: req.reviewedAt || new Date(),
          },
        });
      }

      if (req.createdUserId !== linkedUser.id) {
        await tx.instructorRequest.update({
          where: { id: req.id },
          data: { createdUserId: linkedUser.id },
        });
      }
    });
  }
}

export async function listInstructors(query = {}) {
  await syncApprovedInstructorRequests();
  const { page, limit, skip } = parsePagination(query);
  const orderBy = parseSort(query.sortBy, query.sortOrder, ["name", "email", "status", "createdAt"]);

  const andClauses = [PUBLIC_INSTRUCTOR_WHERE];

  if (query.status) {
    const s = String(query.status).trim().toUpperCase();
    if (!ACC_STATUSES.includes(s)) throw httpError(400, `Invalid status. Allowed: ${ACC_STATUSES.join(", ")}`);
    andClauses.push({ status: s });
  }

  if (query.applicationStatus) {
    const app = String(query.applicationStatus).trim().toUpperCase();
    if (!APP_STATUSES.includes(app)) {
      throw httpError(400, `Invalid applicationStatus. Allowed: ${APP_STATUSES.join(", ")}`);
    }
    andClauses.push({ teacherProfile: { is: { applicationStatus: app } } });
  }

  if (query.q?.trim()) {
    const q = query.q.trim();
    andClauses.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { teacherProfile: { is: { specialization: { contains: q, mode: "insensitive" } } } },
        { teacherProfile: { is: { qualification: { contains: q, mode: "insensitive" } } } },
      ],
    });
  }

  const where = { AND: andClauses };

  const [
    data,
    total,
    totalPublicInstructors,
    activePublicInstructors,
    pendingActivation,
    pendingRequests,
  ] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      select: INSTRUCTOR_SELECT,
    }),
    prisma.user.count({ where }),
    prisma.user.count({ where: PUBLIC_INSTRUCTOR_WHERE }),
    prisma.user.count({ where: { AND: [PUBLIC_INSTRUCTOR_WHERE, { status: "ACTIVE", isActive: true }] } }),
    prisma.user.count({
      where: {
        AND: [PUBLIC_INSTRUCTOR_WHERE, { isActive: false, activationTokenHash: { not: null } }],
      },
    }),
    prisma.instructorRequest.count({ where: { status: "PENDING" } }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
    stats: {
      totalPublicInstructors,
      activePublicInstructors,
      pendingActivation,
      pendingRequests,
    },
  };
}

export async function getInstructorById(id) {
  const instructor = await prisma.user.findFirst({
    where: { AND: [{ id }, PUBLIC_INSTRUCTOR_WHERE] },
    select: INSTRUCTOR_SELECT,
  });

  if (!instructor) throw httpError(404, "Public instructor not found.");
  return instructor;
}

export async function getInstructorCourses(id) {
  const exists = await prisma.user.findFirst({
    where: { AND: [{ id }, PUBLIC_INSTRUCTOR_WHERE] },
    select: { id: true, name: true },
  });
  if (!exists) throw httpError(404, "Public instructor not found.");

  const courses = await prisma.course.findMany({
    where: { instructorId: id },
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { id: true, name: true } },
      institution: { select: { id: true, name: true } },
      modules: {
        orderBy: { sortOrder: "asc" },
        include: { lessons: { orderBy: { sortOrder: "asc" } } },
      },
      materials: true,
      quizzes: true,
      assignments: true,
      _count: { select: { enrollments: true } },
    },
  });

  return { instructor: exists, courses };
}

export async function createInstructor(body) {
  const name = body.name?.trim();
  const email = body.email?.trim().toLowerCase();
  const phone = body.phone?.trim() || null;
  const qualification = body.qualification?.trim() || null;
  const specialization = body.specialization?.trim() || null;
  const experienceYears = Number(body.experienceYears ?? body.experience ?? 0);

  if (!name || name.length < 2) throw httpError(400, "Instructor name is required.");
  if (!email || !EMAIL_RE.test(email)) throw httpError(400, "Enter a valid email address.");
  if (Number.isNaN(experienceYears) || experienceYears < 0 || experienceYears > 60) {
    throw httpError(400, "Experience must be between 0 and 60 years.");
  }

  const dup = await prisma.user.findUnique({ where: { email } });
  if (dup) throw httpError(409, "An account with this email already exists.");

  if (body.institutionId) {
    throw httpError(400, "Institution teachers must be managed in Institution Admin modules, not Public Instructors.");
  }

  const parts = name.split(/\s+/);
  const firstName = parts[0];
  const lastName = parts.slice(1).join(" ") || "-";
  const rawPassword = body.password && body.password.length >= 8 ? body.password : crypto.randomBytes(12).toString("hex");
  const passwordHash = await bcrypt.hash(rawPassword, 12);
  const role = "INSTRUCTOR";
  const nextStatus = body.status ? String(body.status).trim().toUpperCase() : "ACTIVE";
  if (!ACC_STATUSES.includes(nextStatus)) throw httpError(400, "Invalid instructor status.");

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        userCode: `INS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        email,
        passwordHash,
        firstName,
        lastName,
        name,
        phone,
        photo: body.photo || null,
        role,
        status: nextStatus,
        isActive: nextStatus === "ACTIVE",
      },
    });

    await tx.teacherProfile.create({
      data: {
        userId: user.id,
        institutionId: null,
        employeeCode: null,
        phone,
        qualification,
        specialization,
        experienceYears,
        bio: body.bio?.trim() || null,
        photo: body.photo || null,
        applicationStatus: "APPROVED",
      },
    });

    if (Array.isArray(body.courseIds) && body.courseIds.length) {
      await tx.course.updateMany({
        where: { id: { in: body.courseIds } },
        data: { instructorId: user.id },
      });
    }

    return tx.user.findUnique({ where: { id: user.id }, select: INSTRUCTOR_SELECT });
  });

  return created;
}

export async function updateInstructor(id, body) {
  const existing = await prisma.user.findFirst({
    where: { AND: [{ id }, PUBLIC_INSTRUCTOR_WHERE] },
    include: { teacherProfile: true },
  });
  if (!existing) throw httpError(404, "Public instructor not found.");

  const userData = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (name.length < 2) throw httpError(400, "Instructor name must be at least 2 characters.");
    const parts = name.split(/\s+/);
    userData.name = name;
    userData.firstName = parts[0];
    userData.lastName = parts.slice(1).join(" ") || "-";
  }
  if (body.email !== undefined) {
    const email = body.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw httpError(400, "Enter a valid email address.");
    if (email !== existing.email) {
      const dup = await prisma.user.findUnique({ where: { email } });
      if (dup) throw httpError(409, "This email is already used.");
    }
    userData.email = email;
  }
  if (body.phone !== undefined) userData.phone = body.phone ? body.phone.trim() : null;
  if (body.photo !== undefined) userData.photo = body.photo || null;
  if (body.status !== undefined) {
    const s = String(body.status).trim().toUpperCase();
    if (!ACC_STATUSES.includes(s)) throw httpError(400, "Invalid status.");
    userData.status = s;
    userData.isActive = s === "ACTIVE";
  }

  const profileData = {};
  if (body.phone !== undefined) profileData.phone = body.phone ? body.phone.trim() : null;
  if (body.qualification !== undefined) profileData.qualification = body.qualification ? body.qualification.trim() : null;
  if (body.specialization !== undefined) profileData.specialization = body.specialization ? body.specialization.trim() : null;
  if (body.bio !== undefined) profileData.bio = body.bio ? body.bio.trim() : null;
  if (body.photo !== undefined) profileData.photo = body.photo || null;
  if (body.experienceYears !== undefined || body.experience !== undefined) {
    const exp = Number(body.experienceYears ?? body.experience);
    if (Number.isNaN(exp) || exp < 0 || exp > 60) throw httpError(400, "Experience must be 0 to 60.");
    profileData.experienceYears = exp;
  }

  return prisma.$transaction(async (tx) => {
    if (Object.keys(userData).length) {
      await tx.user.update({ where: { id }, data: userData });
    }
    if (Object.keys(profileData).length) {
      if (existing.teacherProfile) {
        await tx.teacherProfile.update({ where: { userId: id }, data: profileData });
      } else {
        await tx.teacherProfile.create({ data: { userId: id, ...profileData } });
      }
    }
    if (Array.isArray(body.courseIds) && body.courseIds.length) {
      await tx.course.updateMany({
        where: { id: { in: body.courseIds } },
        data: { instructorId: id },
      });
    }
    const updatedInstructor = await tx.user.findUnique({ where: { id }, select: INSTRUCTOR_SELECT });
    return updatedInstructor;
  });
}

export const ACTIVATION_TOKEN_TTL_HOURS = 48;
export const ACTIVATION_TOKEN_TTL_MS = ACTIVATION_TOKEN_TTL_HOURS * 60 * 60 * 1000;

export function generateActivationTokenPair() {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const activationTokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const activationExpiresAt = new Date(Date.now() + ACTIVATION_TOKEN_TTL_MS);
  return { rawToken, activationTokenHash, activationExpiresAt };
}

function buildClientUrls(rawToken = null) {
  const baseClientUrl = env.clientUrl.replace(/\/$/, "");
  const loginUrl = new URL("/login", baseClientUrl).toString();
  let activationUrl = null;
  if (rawToken) {
    const act = new URL("/activate-instructor", baseClientUrl);
    act.searchParams.set("token", rawToken);
    activationUrl = act.toString();
  }
  return { loginUrl, activationUrl };
}

async function resolveInstructorRecipientFromDb(userId) {
  const instructor = await prisma.user.findFirst({
    where: {
      AND: [{ id: userId }, PUBLIC_INSTRUCTOR_WHERE],
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      activationExpiresAt: true,
      teacherProfile: { select: { id: true, applicationStatus: true } },
    },
  });

  if (!instructor || !instructor.email) {
    throw httpError(404, "Registered instructor email could not be found in PostgreSQL.");
  }
  if (instructor.role === "SUPER_ADMIN") {
    throw httpError(400, "Refusing to send instructor approval email to a Super Admin account.");
  }

  return instructor;
}

export async function sendInstructorApprovalEmail({
  userId = null,
  name,
  email,
  rawToken = null,
  expiresAt = null,
}) {
  const recipient = userId ? await resolveInstructorRecipientFromDb(userId) : null;
  const targetEmail = (recipient?.email || email || "").trim().toLowerCase();
  const targetName = recipient?.name || name;

  if (!targetEmail || !EMAIL_RE.test(targetEmail)) {
    throw httpError(400, "Valid instructor recipient email is required.");
  }

  const { loginUrl, activationUrl } = buildClientUrls(rawToken);
  const expiryText = (expiresAt || recipient?.activationExpiresAt)
    ? new Date(expiresAt || recipient.activationExpiresAt).toUTCString()
    : `${ACTIVATION_TOKEN_TTL_HOURS} hours`;

  const instructorPlans = activationUrl
    ? await prisma.subscriptionPlan.findMany({
        where: { planType: "INSTRUCTOR", isActive: true },
        orderBy: { price: "asc" },
        select: { name: true, price: true, billingDuration: true },
      })
    : [];

  const plansSummaryText = instructorPlans.length
    ? instructorPlans
        .map((p) => `- ${p.name}: ₹${Number(p.price).toLocaleString("en-IN")} / ${p.billingDuration.toLowerCase()}`)
        .join("\n")
    : "";

  const plansHtml = instructorPlans.length
    ? `<div style="margin:14px 0;padding:12px 16px;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:8px;">
         <p style="margin:0 0 6px;font-weight:bold;color:#4c1d95;">Available Instructor Subscription Plans:</p>
         <ul style="margin:0;padding-left:18px;font-size:13px;color:#1f2937;">
           ${instructorPlans
             .map(
               (p) =>
                 `<li><strong>${escapeHtml(p.name)}</strong> — ₹${Number(p.price).toLocaleString("en-IN")} (${escapeHtml(p.billingDuration.toLowerCase())})</li>`
             )
             .join("")}
         </ul>
       </div>`
    : "";

  const plainText = activationUrl
    ? [
        `Hello ${targetName},`,
        "",
        "Your Instructor application on Unified LMS has been approved.",
        "",
        plansSummaryText ? `Available Instructor Subscription Plans:\n${plansSummaryText}\n` : "",
        `Next steps: Select an Instructor Subscription Plan, complete payment verification, and set your password to activate your account (link valid for ${ACTIVATION_TOKEN_TTL_HOURS} hours, until ${expiryText}):`,
        activationUrl,
        "",
        `Registered Email (Login ID): ${targetEmail}`,
        `LMS Login Page: ${loginUrl}`,
        "",
        "If you did not request an instructor account on Unified LMS, you can ignore this email.",
      ]
        .filter(Boolean)
        .join("\n")
    : [
        `Hello ${targetName},`,
        "",
        "Your Instructor application on Unified LMS has been approved and your account is active.",
        "",
        `Registered Email (Login ID): ${targetEmail}`,
        `LMS Login Page: ${loginUrl}`,
      ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Unified LMS Instructor Account Approved</title>
</head>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;line-height:1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="padding:24px 28px;background:#6d28d9;color:#ffffff;">
        <strong style="font-size:18px;">Unified LMS</strong>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <h2 style="margin:0 0 12px;color:#4c1d95;font-size:21px;">Instructor Application Approved</h2>
        <p style="margin:0 0 14px;">Hello ${escapeHtml(targetName)},</p>
        <p style="margin:0 0 16px;">Your Instructor application for Unified LMS has been approved.</p>
        ${
          activationUrl
            ? `<p style="margin:0 0 14px;">To activate your Instructor Dashboard access, select an instructor subscription plan, complete payment, and set your password using the link below (valid for <strong>${ACTIVATION_TOKEN_TTL_HOURS} hours</strong>, expires ${escapeHtml(expiryText)}):</p>
               ${plansHtml}
               <p style="margin:22px 0;">
                 <a href="${escapeHtml(activationUrl)}" style="display:inline-block;padding:12px 24px;background:#6d28d9;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Choose Plan, Pay &amp; Activate Account</a>
               </p>`
            : `<p style="margin:0 0 18px;">Your Instructor account is active and ready to sign in.</p>`
        }
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:18px 0;">
          <tr>
            <td style="padding:14px 16px;font-size:14px;">
              <p style="margin:0 0 6px;"><strong>Registered Email (Login ID):</strong> ${escapeHtml(targetEmail)}</p>
              <p style="margin:0;"><strong>LMS Login URL:</strong> <a href="${escapeHtml(loginUrl)}" style="color:#6d28d9;">${escapeHtml(loginUrl)}</a></p>
            </td>
          </tr>
        </table>
        ${
          activationUrl
            ? `<p style="margin:14px 0 0;font-size:12px;color:#475569;">If the button does not work, copy and paste this setup URL into your browser:<br /><span style="word-break:break-all;color:#1e293b;">${escapeHtml(activationUrl)}</span></p>`
            : ""
        }
      </td>
    </tr>
    <tr>
      <td style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        Sent by Unified LMS Platform Administration.
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendTransactionalEmail({
    to: targetEmail,
    userId: recipient?.id ?? userId,
    recipientRole: recipient?.role || "INSTRUCTOR",
    subject: activationUrl
      ? "Action Required: Activate Your Unified LMS Instructor Account"
      : "Your Unified LMS Instructor Account Is Approved",
    text: plainText,
    html,
  });
}

async function sendInstructorRejectionEmail({ userId = null, name, email, reason }) {
  return sendTransactionalEmail({
    to: email,
    userId,
    recipientRole: "INSTRUCTOR",
    subject: "Update on Your Instructor Registration Request — Unified LMS",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a">
        <h2 style="color:#dc2626">Instructor Application Not Approved</h2>
        <p>Dear ${escapeHtml(name)},</p>
        <p>Thank you for applying to teach on <strong>Unified LMS</strong>. After reviewing your application, our team was unable to approve your request at this time.</p>
        <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:16px;margin:16px 0">
          <p style="margin:0"><strong>Review Note:</strong> ${escapeHtml(reason)}</p>
        </div>
        <p>If you have questions, please contact platform support.</p>
      </div>
    `,
  });
}

export async function reviewInstructorApplication(id, { status, reviewNote }) {
  const nextAppStatus = String(status || "").trim().toUpperCase();
  if (!["APPROVED", "REJECTED"].includes(nextAppStatus)) {
    throw httpError(400, "Application status must be APPROVED or REJECTED.");
  }
  if (nextAppStatus === "REJECTED" && (!reviewNote || reviewNote.trim().length < 5)) {
    throw httpError(400, "Provide a rejection reason (at least 5 characters).");
  }

  const instructor = await prisma.user.findFirst({
    where: { AND: [{ id }, PUBLIC_INSTRUCTOR_WHERE] },
    include: { teacherProfile: true },
  });
  if (!instructor) throw httpError(404, "Public instructor not found.");

  const isApproved = nextAppStatus === "APPROVED";
  const rawToken = isApproved && !instructor.passwordHash ? crypto.randomBytes(32).toString("hex") : null;
  const activationTokenHash = rawToken ? crypto.createHash("sha256").update(rawToken).digest("hex") : null;

  const updatedInstructor = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: {
        isActive: isApproved && !rawToken,
        status: isApproved && !rawToken ? "ACTIVE" : "INACTIVE",
        ...(activationTokenHash
          ? {
              activationTokenHash,
              activationExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
            }
          : {}),
      },
    });

    if (instructor.teacherProfile) {
      await tx.teacherProfile.update({
        where: { userId: id },
        data: {
          applicationStatus: nextAppStatus,
          reviewNote: reviewNote?.trim() || null,
          reviewedAt: new Date(),
        },
      });
    } else {
      await tx.teacherProfile.create({
        data: {
          userId: id,
          applicationStatus: nextAppStatus,
          reviewNote: reviewNote?.trim() || null,
          reviewedAt: new Date(),
        },
      });
    }

    await tx.instructorRequest.updateMany({
      where: {
        OR: [{ createdUserId: id }, { email: { equals: instructor.email, mode: "insensitive" } }],
      },
      data: {
        status: nextAppStatus,
        reviewNote: reviewNote?.trim() || null,
        reviewedAt: new Date(),
        createdUserId: id,
      },
    });

    return tx.user.findUnique({ where: { id }, select: INSTRUCTOR_SELECT });
  });

  const emailLog = isApproved
    ? await sendInstructorApprovalEmail({
        userId: updatedInstructor.id,
        name: updatedInstructor.name,
        email: updatedInstructor.email,
        rawToken,
      })
    : await sendInstructorRejectionEmail({
        userId: updatedInstructor.id,
        name: updatedInstructor.name,
        email: updatedInstructor.email,
        reason: reviewNote.trim(),
      });

  return {
    ...updatedInstructor,
    recipientEmail: emailLog.recipientEmail,
    emailSent: emailLog.status === "SENT",
    emailStatus: emailLog.status,
    emailError: emailLog.errorMessage || null,
  };
}

export async function updateInstructorStatus(id, status) {
  const nextStatus = String(status || "").trim().toUpperCase();
  if (!ACC_STATUSES.includes(nextStatus)) {
    throw httpError(400, `Invalid status. Allowed: ${ACC_STATUSES.join(", ")}`);
  }

  const instructor = await prisma.user.findFirst({
    where: { AND: [{ id }, PUBLIC_INSTRUCTOR_WHERE] },
  });
  if (!instructor) throw httpError(404, "Public instructor not found.");

  return prisma.user.update({
    where: { id },
    data: {
      status: nextStatus,
      isActive: nextStatus === "ACTIVE",
    },
    select: INSTRUCTOR_SELECT,
  });
}

export async function deleteInstructor(id) {
  const existing = await prisma.user.findFirst({
    where: { AND: [{ id }, PUBLIC_INSTRUCTOR_WHERE] },
    include: { _count: { select: { instructedCourses: true } } },
  });
  if (!existing) throw httpError(404, "Public instructor not found.");
  if (existing._count.instructedCourses > 0) {
    throw httpError(409, "Instructor has assigned courses. Reassign courses or deactivate the instructor instead.");
  }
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

// ----- Public Instructor Registration Requests & Approval Workflow -----

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function saveUploadedRequestDocument(doc) {
  if (!doc || !doc.fileData) {
    throw httpError(400, "Resume or certificate upload is required.");
  }

  const originalName = path.basename(String(doc.fileName || "document.pdf").trim());
  const ext = path.extname(originalName).toLowerCase();
  const mimeType = String(doc.mimeType || "").trim().toLowerCase();

  if (!ALLOWED_DOC_EXTS.has(ext) && !ALLOWED_DOC_MIMES.has(mimeType)) {
    throw httpError(400, "Allowed document formats: PDF, DOC, DOCX, PNG, JPG.");
  }

  const rawData = String(doc.fileData);
  const base64Part = rawData.includes(",") ? rawData.split(",").pop() : rawData;
  const buffer = Buffer.from(base64Part, "base64");

  if (!buffer.length) {
    throw httpError(400, "Uploaded document is empty.");
  }
  if (buffer.length > MAX_DOC_BYTES) {
    throw httpError(400, "Uploaded document exceeds the 5 MB size limit.");
  }

  await fs.mkdir(REQUEST_UPLOAD_DIR, { recursive: true });
  const safeExt = ALLOWED_DOC_EXTS.has(ext) ? ext : ".pdf";
  const storedFileName = `${crypto.randomUUID()}${safeExt}`;
  const fullPath = path.join(REQUEST_UPLOAD_DIR, storedFileName);
  await fs.writeFile(fullPath, buffer);

  return {
    documentName: originalName,
    documentType: mimeType || (safeExt === ".pdf" ? "application/pdf" : "application/octet-stream"),
    documentSize: buffer.length,
    documentPath: storedFileName,
  };
}

export async function createInstructorRequest(body) {
  const fullName = body.fullName?.trim();
  const email = body.email?.trim().toLowerCase();
  const phone = body.phone?.trim();
  const qualification = body.qualification?.trim();
  const areaOfExpertise = body.areaOfExpertise?.trim();
  const teachingExperience = Number(body.teachingExperience);
  const currentOrganization = body.currentOrganization?.trim();
  const description = body.description?.trim();

  if (!fullName || fullName.length < 2) throw httpError(400, "Full name is required (min 2 characters).");
  if (!email || !EMAIL_RE.test(email)) throw httpError(400, "Enter a valid email address.");
  if (!phone || !/^\+?\d[\d\s-]{7,18}$/.test(phone)) throw httpError(400, "Enter a valid phone number.");
  if (!qualification) throw httpError(400, "Professional qualification is required.");
  if (!areaOfExpertise) throw httpError(400, "Area of expertise is required.");
  if (Number.isNaN(teachingExperience) || teachingExperience < 0 || teachingExperience > 60) {
    throw httpError(400, "Teaching experience must be between 0 and 60 years.");
  }
  if (!currentOrganization) throw httpError(400, "Current organization is required.");
  if (!description || description.length < 15) {
    throw httpError(400, "Brief professional description must be at least 15 characters.");
  }

  const [existingRequest, existingUser] = await Promise.all([
    prisma.instructorRequest.findUnique({ where: { email } }),
    prisma.user.findUnique({ where: { email } }),
  ]);

  if (existingUser) {
    throw httpError(409, "An account with this email address already exists in the LMS.");
  }
  if (existingRequest) {
    if (existingRequest.status === "PENDING") {
      throw httpError(409, "An instructor request with this email is already pending review.");
    }
    if (existingRequest.status === "APPROVED") {
      throw httpError(409, "An instructor request with this email has already been approved.");
    }
    throw httpError(409, "An instructor request with this email has already been submitted.");
  }

  const rawPlanId = (body.selectedPlanId || body.planId || "").trim();
  const activeInstructorPlansCount = await prisma.subscriptionPlan.count({
    where: { planType: "INSTRUCTOR", isActive: true },
  });

  let selectedPlanId = null;
  if (rawPlanId) {
    const plan = await prisma.subscriptionPlan.findFirst({
      where: { id: rawPlanId, planType: "INSTRUCTOR", isActive: true },
      select: { id: true },
    });
    if (!plan) {
      throw httpError(400, "Selected instructor subscription plan is invalid or inactive.");
    }
    selectedPlanId = plan.id;
  } else if (activeInstructorPlansCount > 0) {
    throw httpError(400, "Please choose an available instructor subscription plan.");
  }

  const storedDoc = await saveUploadedRequestDocument(body.document);

  try {
    const created = await prisma.instructorRequest.create({
      data: {
        fullName,
        email,
        phone,
        qualification,
        areaOfExpertise,
        teachingExperience,
        currentOrganization,
        description,
        ...storedDoc,
        selectedPlanId,
        status: "PENDING",
      },
      include: {
        selectedPlan: {
          select: {
            id: true,
            name: true,
            price: true,
            billingDuration: true,
            durationDays: true,
            courseLimit: true,
            storageLimitGb: true,
          },
        },
      },
    });

    const emailLog = await sendTransactionalEmail({
      to: created.email,
      recipientRole: "INSTRUCTOR",
      subject: "Instructor Registration Received — Unified LMS",
      html: `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a;line-height:1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <tr><td style="padding:20px 28px;background:#6d28d9;color:#fff;"><strong>Unified LMS</strong></td></tr>
    <tr>
      <td style="padding:28px;">
        <h2 style="margin:0 0 12px;color:#4c1d95;">Application Received</h2>
        <p>Hello ${escapeHtml(created.fullName)},</p>
        <p>Thank you for registering as an Instructor on Unified LMS. Your application has been recorded with <strong>Pending</strong> status and is currently awaiting Super Admin review.</p>
        <p>Once approved, you will receive an email with instructor subscription plans and your secure account activation link.</p>
      </td>
    </tr>
  </table>
</body>
</html>`,
    });

    await notifySuperAdmins({
      title: "New Instructor Request",
      message: `${created.fullName} (${created.email}) submitted an instructor application.`,
      type: "ANNOUNCEMENT",
      eventKey: "INSTRUCTOR_REQUEST",
      actorName: created.fullName,
      actorEmail: created.email,
      actorRole: "INSTRUCTOR",
      requestStatus: "PENDING",
      actionUrl: "/superadmin/instructors",
      metadata: {
        requestId: created.id,
        areaOfExpertise: created.areaOfExpertise,
        qualification: created.qualification,
        planName: created.selectedPlan?.name || null,
      },
    }).catch((err) => {
      console.warn("Instructor request notification error:", err.message);
    });

    return {
      ...created,
      confirmationEmailSent: emailLog.status === "SENT",
    };
  } catch (err) {
    if (storedDoc.documentPath) {
      await fs.unlink(path.join(REQUEST_UPLOAD_DIR, storedDoc.documentPath)).catch(() => {});
    }
    throw err;
  }
}

export async function listInstructorRequests(query = {}) {
  const where = {};
  if (query.status) {
    const s = String(query.status).trim().toUpperCase();
    if (!APP_STATUSES.includes(s)) {
      throw httpError(400, `Invalid status. Allowed: ${APP_STATUSES.join(", ")}`);
    }
    where.status = s;
  }

  const data = await prisma.instructorRequest.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      selectedPlan: {
        select: {
          id: true,
          name: true,
          price: true,
          billingDuration: true,
          durationDays: true,
          courseLimit: true,
          storageLimitGb: true,
        },
      },
    },
  });

  return { data, total: data.length };
}

export async function getInstructorRequestById(id) {
  const request = await prisma.instructorRequest.findUnique({ where: { id } });
  if (!request) throw httpError(404, "Instructor request not found.");
  return request;
}

export async function getInstructorRequestDocument(id) {
  const request = await prisma.instructorRequest.findUnique({ where: { id } });
  if (!request || !request.documentPath) {
    throw httpError(404, "Uploaded document not found.");
  }

  const safeName = path.basename(request.documentPath);
  const filePath = path.join(REQUEST_UPLOAD_DIR, safeName);
  try {
    await fs.access(filePath);
  } catch {
    throw httpError(404, "Uploaded document file is missing on server.");
  }

  return {
    filePath,
    fileName: request.documentName || safeName,
    mimeType: request.documentType || "application/octet-stream",
  };
}

export async function approveInstructorRequest(id, superAdminId) {
  const request = await prisma.instructorRequest.findUnique({ where: { id } });
  if (!request) throw httpError(404, "Instructor request not found.");
  if (request.status !== "PENDING") {
    throw httpError(400, `Request is already ${request.status.toLowerCase()}.`);
  }

  const existingUser = await prisma.user.findUnique({ where: { email: request.email } });
  if (existingUser) {
    throw httpError(409, "A user account with this email already exists.");
  }

  const parts = request.fullName.trim().split(/\s+/);
  const firstName = parts[0];
  const lastName = parts.slice(1).join(" ") || "-";
  const initialPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 12);
  const { rawToken, activationTokenHash, activationExpiresAt } = generateActivationTokenPair();

  const { updatedRequest, createdInstructor } = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        userCode: `INS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        email: request.email,
        passwordHash: initialPasswordHash,
        firstName,
        lastName,
        name: request.fullName,
        phone: request.phone,
        role: "INSTRUCTOR",
        status: "INACTIVE",
        isActive: false,
        activationTokenHash,
        activationExpiresAt,
      },
    });

    await tx.teacherProfile.create({
      data: {
        userId: user.id,
        phone: request.phone,
        qualification: request.qualification,
        specialization: request.areaOfExpertise,
        experienceYears: request.teachingExperience,
        bio: request.description,
        applicationStatus: "APPROVED",
        reviewNote: `Organization: ${request.currentOrganization}`,
        reviewedAt: new Date(),
      },
    });

    const updated = await tx.instructorRequest.update({
      where: { id },
      data: {
        status: "APPROVED",
        reviewedById: superAdminId,
        reviewedAt: new Date(),
        createdUserId: user.id,
      },
    });

    await tx.notification.create({
      data: {
        recipientId: user.id,
        title: "Welcome to Unified LMS — Set Up Your Instructor Password",
        message: "Your instructor request was approved. Use the activation link in your email to set your password and activate your account.",
        type: "SYSTEM",
        actionUrl: "/instructor/dashboard",
      },
    });

    const fullInstructor = await tx.user.findUnique({
      where: { id: user.id },
      select: INSTRUCTOR_SELECT,
    });

    return { updatedRequest: updated, createdInstructor: fullInstructor };
  });

  const emailLog = await sendInstructorApprovalEmail({
    userId: createdInstructor.id,
    rawToken,
    expiresAt: activationExpiresAt,
  });

  await syncSuperAdminNotificationStatus({
    eventKey: "INSTRUCTOR_REQUEST",
    actorEmail: request.email,
    nextStatus: "APPROVED",
  }).catch((err) => {
    console.warn("Instructor approval notification sync error:", err.message);
  });

  return {
    request: updatedRequest,
    instructor: createdInstructor,
    recipientEmail: emailLog.recipientEmail,
    activationExpiresAt,
    emailSent: emailLog.status === "SENT",
    emailStatus: emailLog.status,
    emailError: emailLog.errorMessage || null,
  };
}

export async function resendInstructorActivation(instructorId) {
  const instructor = await resolveInstructorRecipientFromDb(instructorId);
  if (instructor.isActive) {
    throw httpError(400, "Instructor account is already active.");
  }
  if (instructor.teacherProfile?.applicationStatus !== "APPROVED") {
    throw httpError(400, "Instructor must be approved before issuing an activation link.");
  }

  const { rawToken, activationTokenHash, activationExpiresAt } = generateActivationTokenPair();
  await prisma.user.update({
    where: { id: instructor.id },
    data: {
      activationTokenHash,
      activationExpiresAt,
    },
  });

  const emailLog = await sendInstructorApprovalEmail({
    userId: instructor.id,
    rawToken,
    expiresAt: activationExpiresAt,
  });

  return {
    instructorId: instructor.id,
    recipientEmail: emailLog.recipientEmail,
    activationExpiresAt,
    emailSent: emailLog.status === "SENT",
    emailStatus: emailLog.status,
    emailError: emailLog.errorMessage || null,
  };
}

export async function rejectInstructorRequest(id, superAdminId, reviewNote) {
  const reason = String(reviewNote || "").trim();
  if (reason.length < 5) {
    throw httpError(400, "Provide a rejection reason of at least 5 characters.");
  }

  const request = await prisma.instructorRequest.findUnique({ where: { id } });
  if (!request) throw httpError(404, "Instructor request not found.");
  if (request.status !== "PENDING") {
    throw httpError(400, `Request is already ${request.status.toLowerCase()}.`);
  }

  const updated = await prisma.instructorRequest.update({
    where: { id },
    data: {
      status: "REJECTED",
      reviewNote: reason,
      reviewedById: superAdminId,
      reviewedAt: new Date(),
    },
  });

  const emailLog = await sendInstructorRejectionEmail({
    name: request.fullName,
    email: request.email,
    reason,
  });

  await syncSuperAdminNotificationStatus({
    eventKey: "INSTRUCTOR_REQUEST",
    actorEmail: request.email,
    nextStatus: "REJECTED",
  }).catch((err) => {
    console.warn("Instructor rejection notification sync error:", err.message);
  });

  return {
    request: updated,
    recipientEmail: emailLog.recipientEmail,
    emailSent: emailLog.status === "SENT",
    emailStatus: emailLog.status,
    emailError: emailLog.errorMessage || null,
  };
}

export async function deleteInstructorRequest(id) {
  const request = await prisma.instructorRequest.findUnique({ where: { id } });
  if (!request) throw httpError(404, "Instructor request not found.");

  await prisma.instructorRequest.delete({ where: { id } });
  if (request.documentPath) {
    await fs.unlink(path.join(REQUEST_UPLOAD_DIR, path.basename(request.documentPath))).catch(() => {});
  }
  return { id, deleted: true };
}
