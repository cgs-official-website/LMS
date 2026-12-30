import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import { prisma } from "../../config/database.js";
import { env } from "../../config/environment.js";
import { sendLoginNotificationEmail, sendTransactionalEmail } from "../superadmin/email-templates/email-templates.service.js";
import {
  generateActivationTokenPair,
  sendInstructorApprovalEmail,
} from "../superadmin/instructors/instructors.service.js";
import { isMaintenanceModeEnabled } from "../superadmin/settings/settings.service.js";
import { notifySuperAdmins } from "../superadmin/notifications/notifications.service.js";
import {
  calculateInstructorPlanQuote,
  DEFAULT_INSTRUCTOR_MODULES,
  DURATION_MULTIPLIERS,
} from "../superadmin/plans/planCatalog.js";
import { getSubscriptionContextForUser } from "../superadmin/plans/subscriptionAccess.service.js";

// Roles allowed for public registration
const PUBLIC_ROLES = ["INDIVIDUAL_LEARNER", "INSTRUCTOR"];

// Generate JWT token
function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      name: user.name,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
}

// Format user response
function formatUser(user) {
  return {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,

    // Institution Admin details
    institutionAdminProfile: user.institutionAdminProfile
      ? {
          institutionId:
            user.institutionAdminProfile.institutionId,

          institution: user.institutionAdminProfile.institution
            ? {
                id: user.institutionAdminProfile.institution.id,
                name: user.institutionAdminProfile.institution.name,
                code: user.institutionAdminProfile.institution.code,
              }
            : null,
        }
      : null,
  };
}

// Register a new public user
export async function register(data) {
  if (await isMaintenanceModeEnabled()) {
    throw Object.assign(
      new Error("Platform is currently in maintenance mode. Registration is temporarily disabled."),
      { status: 503 }
    );
  }

  const firstName = data.firstName.trim();
  const lastName = data.lastName.trim();
  const email = data.email.trim().toLowerCase();
  const password = data.password;
  const role = data.role;

  // Restrict public registration roles
  if (!PUBLIC_ROLES.includes(role)) {
    throw Object.assign(
      new Error("You cannot register with this role."),
      { status: 403 }
    );
  }

  // Check existing email in users or pending instructor requests (case-insensitive)
  const [existingUser, existingRequest] = await Promise.all([
    prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } }),
    prisma.instructorRequest.findFirst({ where: { email: { equals: email, mode: "insensitive" } } }),
  ]);

  if (existingUser || existingRequest) {
    throw Object.assign(
      new Error("An account or request with this email already exists."),
      { status: 409 }
    );
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user
  const user = await prisma.user.create({
    data: {
      firstName,
      lastName,
      name: `${firstName} ${lastName}`,
      email,
      passwordHash,
      role,

      // Instructor accounts require approval
      status: role === "INDIVIDUAL_LEARNER" ? "ACTIVE" : "INACTIVE",
      isActive: role === "INDIVIDUAL_LEARNER",
      ...(role === "INSTRUCTOR"
        ? {
            teacherProfile: {
              create: {
                applicationStatus: "PENDING",
              },
            },
          }
        : {}),
    },
  });

  // Instructor approval response
  if (role === "INSTRUCTOR") {
    return {
      pendingApproval: true,
      message:
        "Your instructor registration was submitted successfully. Your account will be available after approval.",
    };
  }

  // Generate token for individual learner
  const token = createToken(user);

  await notifySuperAdmins({
    title: "New User Registered",
    message: `${user.name} (${user.email}) registered as ${user.role.replace(/_/g, " ")}.`,
    type: "SYSTEM",
    eventKey: "USER_REGISTERED",
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    requestStatus: user.isActive ? "ACTIVE" : "PENDING",
    actionUrl: "/superadmin/users",
    metadata: {
      userId: user.id,
      status: user.status,
    },
  }).catch((err) => {
    console.warn("Registration notification error:", err.message);
  });

  return {
    token,
    user: formatUser(user),
    message: "Registration successful.",
  };
}

const LOGIN_USER_INCLUDE = {
  institutionAdminProfile: {
    include: {
      institution: {
        select: { id: true, name: true, code: true, status: true },
      },
    },
  },
  teacherProfile: { include: { institution: { select: { name: true } } } },
  studentProfile: { include: { institution: { select: { name: true } } } },
};

async function findUserByEmailInsensitive(normalizedEmail) {
  if (!normalizedEmail) return null;
  const exact = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: LOGIN_USER_INCLUDE,
  });
  if (exact) return exact;

  return prisma.user.findFirst({
    where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    include: LOGIN_USER_INCLUDE,
  });
}

// Login existing user
export async function login(email, password) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail || typeof password !== "string" || !password) {
    throw Object.assign(
      new Error("Invalid email or password."),
      { status: 401 }
    );
  }

  const user = await findUserByEmailInsensitive(normalizedEmail);

  if (!user) {
    const pendingReq = await prisma.instructorRequest.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });

    if (pendingReq?.status === "PENDING") {
      throw Object.assign(
        new Error("Your instructor request is awaiting Super Admin approval."),
        { status: 403 }
      );
    }

    if (pendingReq?.status === "REJECTED") {
      throw Object.assign(
        new Error("Your instructor request was rejected. You cannot sign in."),
        { status: 403 }
      );
    }

    throw Object.assign(
      new Error("Invalid email or password."),
      { status: 401 }
    );
  }

  if (
    user.role === "INSTRUCTOR" &&
    user.teacherProfile?.applicationStatus === "REJECTED"
  ) {
    throw Object.assign(
      new Error("Your instructor application was rejected. Access is denied."),
      { status: 403 }
    );
  }

  if (
    user.role === "INSTRUCTOR" &&
    user.teacherProfile?.applicationStatus === "PENDING"
  ) {
    throw Object.assign(
      new Error("Your instructor account is awaiting Super Admin approval."),
      { status: 403 }
    );
  }

  if (user.role === "INSTITUTION_ADMIN") {
    const instStatus = user.institutionAdminProfile?.institution?.status;

    if (instStatus === "PENDING") {
      throw Object.assign(
        new Error("Your institution registration is pending Super Admin approval."),
        { status: 403 }
      );
    }

    if (instStatus && instStatus !== "ACTIVE") {
      throw Object.assign(
        new Error("Your institution account is currently inactive or suspended."),
        { status: 403 }
      );
    }
  }

  if (!user.isActive || (user.status && user.status !== "ACTIVE")) {
    const message =
      user.role === "INSTRUCTOR" && user.activationTokenHash
        ? "Your instructor account is approved. Please set your password using the activation link sent to your email."
        : user.role === "INSTRUCTOR"
        ? "Your instructor account is awaiting approval."
        : "Your account is inactive. Contact your administrator.";

    throw Object.assign(new Error(message), { status: 403 });
  }

  if (!user.passwordHash) {
    throw Object.assign(
      new Error("Invalid email or password."),
      { status: 401 }
    );
  }

  const validPassword = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!validPassword) {
    throw Object.assign(
      new Error("Invalid email or password."),
      { status: 401 }
    );
  }

  if (user.role !== "SUPER_ADMIN" && (await isMaintenanceModeEnabled())) {
    throw Object.assign(
      new Error("Platform is currently in maintenance mode. Only Super Admins can sign in."),
      { status: 503 }
    );
  }

  await sendLoginNotificationEmail(user).catch((err) => {
    console.warn("Login email dispatch error:", err.message);
  });

  await notifySuperAdmins({
    title: "User Logged In",
    message: `${user.name} (${user.role.replace(/_/g, " ")}) signed in to the platform.`,
    type: "GENERAL",
    eventKey: "USER_LOGIN",
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    requestStatus: "LOGGED_IN",
    actionUrl: "/superadmin/users",
    metadata: {
      userId: user.id,
      institutionName:
        user.institutionAdminProfile?.institution?.name ||
        user.teacherProfile?.institution?.name ||
        user.studentProfile?.institution?.name ||
        null,
    },
  }).catch((err) => {
    console.warn("Login notification error:", err.message);
  });

  return {
    token: createToken(user),
    user: formatUser(user),
    message: "Login successful.",
  };
}
// Get currently logged-in user
export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      institutionAdminProfile: {
        include: {
          institution: {
            select: {
              id: true,
              name: true,
              code: true,
              status: true,
            },
          },
        },
      },
      teacherProfile: {
        select: {
          applicationStatus: true,
        },
      },
    },
  });

  const instructorBlocked =
    user?.role === "INSTRUCTOR" &&
    ["PENDING", "REJECTED"].includes(user.teacherProfile?.applicationStatus);

  const instStatus = user?.institutionAdminProfile?.institution?.status;
  const institutionBlocked =
    user?.role === "INSTITUTION_ADMIN" &&
    instStatus &&
    instStatus !== "ACTIVE";

  if (
    !user ||
    !user.isActive ||
    (user.status && user.status !== "ACTIVE") ||
    instructorBlocked ||
    institutionBlocked
  ) {
    throw Object.assign(
      new Error("Your account is unavailable."),
      { status: 401 }
    );
  }

  if (user.role !== "SUPER_ADMIN" && (await isMaintenanceModeEnabled())) {
    throw Object.assign(
      new Error("Platform is currently in maintenance mode. Only Super Admins have access."),
      { status: 503 }
    );
  }

  return formatUser(user);
}

// Change password for authenticated user
export async function changePassword(
  userId,
  currentPassword,
  newPassword
) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!user || !user.isActive) {
    throw Object.assign(
      new Error("User account not found or inactive."),
      { status: 404 }
    );
  }

  const passwordMatches = await bcrypt.compare(
    currentPassword,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw Object.assign(
      new Error("Your current password is incorrect."),
      { status: 400 }
    );
  }

  const samePassword = await bcrypt.compare(
    newPassword,
    user.passwordHash
  );

  if (samePassword) {
    throw Object.assign(
      new Error("New password must be different from your current password."),
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      passwordHash,
    },
  });

  return {
    success: true,
    message: "Your password has been changed successfully.",
  };
}

function hashActivationToken(rawToken) {
  return crypto
    .createHash("sha256")
    .update(String(rawToken || "").trim().replace(/\s+/g, ""))
    .digest("hex");
}

function cleanActivationToken(rawToken) {
  return String(rawToken || "").trim().replace(/\s+/g, "");
}

async function validatePendingInstructorToken(rawToken) {
  const cleanToken = cleanActivationToken(rawToken);

  if (!cleanToken) {
    throw Object.assign(new Error("Activation token is missing."), {
      status: 400,
      code: "TOKEN_MISSING",
    });
  }

  const tokenHash = hashActivationToken(cleanToken);

  const user = await prisma.user.findFirst({
    where: {
      activationTokenHash: tokenHash,
      role: "INSTRUCTOR",
    },
    include: {
      teacherProfile: {
        select: {
          applicationStatus: true,
        },
      },
      instructorSubscriptions: {
        where: {
          status: "ACTIVE",
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        include: {
          plan: true,
        },
      },
    },
  });

  if (!user) {
    throw Object.assign(
      new Error("Activation link is invalid or has already been used. If already activated, sign in on the login page."),
      { status: 400, code: "TOKEN_INVALID" }
    );
  }

  if (user.teacherProfile?.applicationStatus !== "APPROVED") {
    const statusMsg =
      user.teacherProfile?.applicationStatus === "REJECTED"
        ? "Instructor application was rejected."
        : "Instructor application is awaiting Super Admin approval.";

    throw Object.assign(new Error(statusMsg), { status: 403 });
  }

  if (!user.activationExpiresAt || user.activationExpiresAt <= new Date()) {
    throw Object.assign(
      new Error("Your 48-hour activation link has expired. Request a new activation link below."),
      { status: 410, code: "TOKEN_EXPIRED", expired: true }
    );
  }

  return user;
}

export async function verifyInstructorActivationToken(rawToken) {
  const user = await validatePendingInstructorToken(rawToken);

  const [plans, reqRecord] = await Promise.all([
    prisma.subscriptionPlan.findMany({
      where: {
        planType: "INSTRUCTOR",
        isActive: true,
      },
      orderBy: {
        price: "asc",
      },
    }),

    prisma.instructorRequest.findFirst({
      where: {
        OR: [
          { createdUserId: user.id },
          { email: user.email },
        ],
      },
      select: {
        selectedPlanId: true,
      },
    }),
  ]);

  const activeSubscription = user.instructorSubscriptions[0] || null;

  let paymentVerified = false;

  if (activeSubscription) {
    const paidTxn = await prisma.paymentTransaction.findFirst({
      where: {
        userId: user.id,
        instructorSubscriptionId: activeSubscription.id,
        type: "INSTRUCTOR_SUBSCRIPTION",
        status: "SUCCESSFUL",
      },
    });

    paymentVerified = Boolean(paidTxn);
  }

  return {
    valid: true,
    name: user.name,
    email: user.email,
    expiresAt: user.activationExpiresAt,
    selectedPlanId: reqRecord?.selectedPlanId || null,
    paymentVerified,
    subscription: activeSubscription,
    plans: plans.map((p) => ({
      ...p,
      modules: [...DEFAULT_INSTRUCTOR_MODULES],
    })),
  };
}

function buildPaymentSignature({
  orderId,
  transactionCode,
  planId,
  amount,
}) {
  return crypto
    .createHmac("sha256", env.jwtSecret)
    .update(`${orderId}|${transactionCode}|${planId}|${amount}`)
    .digest("hex");
}

export async function getSubscriptionSummaryForUser(userId) {
  return getSubscriptionContextForUser(userId);
}
export async function createInstructorSubscriptionCheckout({
  token,
  planId,
  method = "CARD",
}) {
  const user = await validatePendingInstructorToken(token);
  const cleanPlanId = String(planId || "").trim();
  const cleanMethod = String(method || "CARD").trim().toUpperCase();

  if (!cleanPlanId) {
    throw Object.assign(
      new Error("Please select an instructor subscription plan."),
      { status: 400 }
    );
  }

  if (!["CARD", "UPI", "NETBANKING"].includes(cleanMethod)) {
    throw Object.assign(
      new Error("Payment method must be CARD, UPI, or NETBANKING."),
      { status: 400 }
    );
  }

  const plan = await prisma.subscriptionPlan.findFirst({
    where: {
      id: cleanPlanId,
      planType: "INSTRUCTOR",
      isActive: true,
    },
  });

  if (!plan) {
    throw Object.assign(
      new Error("Selected instructor subscription plan is not available."),
      { status: 404 }
    );
  }

  const effCourses = Number(plan.courseLimit || 10);
  const effStorage = Number(plan.storageLimitGb || 25);
  const finalAmount = Number(plan.price);
  const finalDuration = plan.billingDuration;

  const transactionCode = `TXN-INS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const gatewayRef = `ORD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const { subscription, payment } = await prisma.$transaction(async (tx) => {
    const sub = await tx.instructorSubscription.create({
      data: {
        userId: user.id,
        planId: plan.id,
        status: "PENDING",
        billingDuration: finalDuration,
        courseLimit: effCourses,
        storageLimitGb: effStorage,
        customPrice: finalAmount,
      },
    });

    const pay = await tx.paymentTransaction.create({
      data: {
        transactionCode,
        type: "INSTRUCTOR_SUBSCRIPTION",
        status: "PENDING",
        amount: finalAmount,
        currency: "INR",
        method: cleanMethod,
        gatewayName: "UNIFIED_PAY",
        gatewayRef,
        remarks: `Instructor subscription plan checkout: ${plan.name} (${effCourses} courses, ${effStorage} GB, ${finalDuration})`,
        userId: user.id,
        instructorSubscriptionId: sub.id,
      },
    });

    return {
      subscription: sub,
      payment: pay,
    };
  });

  const paymentSignature = buildPaymentSignature({
    orderId: payment.id,
    transactionCode: payment.transactionCode,
    planId: plan.id,
    amount: payment.amount,
  });

  return {
    orderId: payment.id,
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

export async function verifyInstructorSubscriptionPayment({
  token,
  orderId,
  transactionCode,
  paymentSignature,
  gatewayPaymentId,
}) {
  const user = await validatePendingInstructorToken(token);

  if (!orderId || !transactionCode || !paymentSignature) {
    throw Object.assign(
      new Error("Order ID, transaction code, and payment signature are required."),
      { status: 400 }
    );
  }

  const payment = await prisma.paymentTransaction.findFirst({
    where: {
      id: String(orderId),
      userId: user.id,
      type: "INSTRUCTOR_SUBSCRIPTION",
    },
    include: {
      instructorSubscription: {
        include: {
          plan: true,
        },
      },
    },
  });

  if (!payment || !payment.instructorSubscription) {
    throw Object.assign(
      new Error("Subscription payment order not found."),
      { status: 404 }
    );
  }

  if (payment.transactionCode !== String(transactionCode).trim()) {
    throw Object.assign(
      new Error("Transaction code mismatch during payment verification."),
      { status: 400 }
    );
  }

  const expectedSig = buildPaymentSignature({
    orderId: payment.id,
    transactionCode: payment.transactionCode,
    planId: payment.instructorSubscription.planId,
    amount: payment.amount,
  });

  const providedBuf = Buffer.from(String(paymentSignature).trim(), "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    await prisma.paymentTransaction.update({
      where: {
        id: payment.id,
      },
      data: {
        status: "FAILED",
        remarks: "Payment signature verification failed.",
      },
    });

    throw Object.assign(
      new Error("Payment verification signature is invalid."),
      { status: 400 }
    );
  }

  const now = new Date();
  const plan = payment.instructorSubscription.plan;

  const subDur =
    payment.instructorSubscription.billingDuration ||
    plan.billingDuration ||
    "MONTHLY";

  const days =
    Number(plan.durationDays) > 0
      ? Number(plan.durationDays)
      : DURATION_MULTIPLIERS[subDur]?.days || 30;

  const expiryDate = new Date(now.getTime() + days * 86400000);

  const { updatedPayment, updatedSub } = await prisma.$transaction(
    async (tx) => {
      await tx.instructorSubscription.updateMany({
        where: {
          userId: user.id,
          status: "ACTIVE",
        },
        data: {
          status: "EXPIRED",
        },
      });

      const sub = await tx.instructorSubscription.update({
        where: {
          id: payment.instructorSubscriptionId,
        },
        data: {
          status: "ACTIVE",
          startDate: now,
          expiryDate,
        },
        include: {
          plan: true,
        },
      });

      const pay = await tx.paymentTransaction.update({
        where: {
          id: payment.id,
        },
        data: {
          status: "SUCCESSFUL",
          paidAt: now,
          gatewayRef: gatewayPaymentId
            ? String(gatewayPaymentId).trim()
            : payment.gatewayRef,
          gatewayPayload: {
            verifiedAt: now.toISOString(),
            signatureVerified: true,
          },
        },
      });

      return {
        updatedPayment: pay,
        updatedSub: sub,
      };
    }
  );

  return {
    success: true,
    paymentVerified: true,
    transactionCode: updatedPayment.transactionCode,
    amount: updatedPayment.amount,
    subscription: updatedSub,
    message: `Payment verified for ${plan.name}. Set your password to activate your Instructor account.`,
  };
}
export async function activateInstructorAccount({
  token,
  password,
  confirmPassword,
}) {
  if (!password || password.length < 8 || password.length > 72) {
    throw Object.assign(
      new Error("Password must be between 8 and 72 characters."),
      { status: 400 }
    );
  }

  if (
    confirmPassword !== undefined &&
    password !== confirmPassword
  ) {
    throw Object.assign(
      new Error("Passwords do not match."),
      { status: 400 }
    );
  }

  const user = await validatePendingInstructorToken(token);

  const activeSub = user.instructorSubscriptions[0] || null;

  const paidTxn = activeSub
    ? await prisma.paymentTransaction.findFirst({
        where: {
          userId: user.id,
          instructorSubscriptionId: activeSub.id,
          type: "INSTRUCTOR_SUBSCRIPTION",
          status: "SUCCESSFUL",
        },
      })
    : null;

  if (!activeSub || !paidTxn) {
    throw Object.assign(
      new Error("Please select an instructor subscription plan and complete payment before activating your account."),
      { status: 402, code: "PAYMENT_REQUIRED" }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: {
        id: user.id,
      },
      data: {
        passwordHash,
        isActive: true,
        status: "ACTIVE",
        activationTokenHash: null,
        activationExpiresAt: null,
      },
    });

    if (user.teacherProfile) {
      await tx.teacherProfile.update({
        where: {
          userId: user.id,
        },
        data: {
          applicationStatus: "APPROVED",
        },
      });
    } else {
      await tx.teacherProfile.create({
        data: {
          userId: user.id,
          applicationStatus: "APPROVED",
          reviewedAt: new Date(),
        },
      });
    }
  });

  const loginUrl = new URL(
    "/login",
    env.clientUrl.replace(/\/$/, "")
  ).toString();

  await sendTransactionalEmail({
    to: user.email,
    userId: user.id,
    recipientRole: "INSTRUCTOR",
    subject: "Welcome to Unified LMS — Your Instructor Account Is Active",
    html: `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a;line-height:1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <tr><td style="padding:20px 28px;background:#6d28d9;color:#fff;"><strong>Unified LMS</strong></td></tr>
    <tr>
      <td style="padding:28px;">
        <h2 style="margin:0 0 12px;color:#059669;">Account Activated</h2>
        <p>Hello ${escapeHtml(user.name)},</p>
        <p>Your subscription payment (<strong>${escapeHtml(activeSub.plan.name)}</strong>) has been verified and your Instructor account is now active.</p>
        <p>Sign in at <a href="${escapeHtml(loginUrl)}">${escapeHtml(loginUrl)}</a> using your registered email (<strong>${escapeHtml(user.email)}</strong>) to access your Instructor Dashboard.</p>
      </td>
    </tr>
  </table>
</body>
</html>`,
  }).catch(() => {});

  return {
    success: true,
    token: createToken(user),
    user: formatUser(user),
    email: user.email,
    subscriptionPlan: activeSub.plan.name,
    message: "Payment verified and Instructor account activated. Redirecting to your Instructor Dashboard.",
  };
}

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function resendInstructorActivationLink({
  token,
  email,
}) {
  const cleanToken = cleanActivationToken(token);
  const cleanEmail = String(email || "").trim().toLowerCase();

  if (!cleanToken && !cleanEmail) {
    throw Object.assign(
      new Error("Provide your registered email address or expired activation token."),
      { status: 400 }
    );
  }

  let user = null;

  if (cleanToken) {
    user = await prisma.user.findFirst({
      where: {
        activationTokenHash: hashActivationToken(cleanToken),
        role: "INSTRUCTOR",
      },
      include: {
        teacherProfile: true,
      },
    });
  }

  if (!user && cleanEmail) {
    user = await prisma.user.findUnique({
      where: {
        email: cleanEmail,
      },
      include: {
        teacherProfile: true,
      },
    });
  }

  if (!user || user.role !== "INSTRUCTOR") {
    throw Object.assign(
      new Error("No pending activation instructor account matches these details."),
      { status: 404 }
    );
  }

  if (user.teacherProfile?.applicationStatus !== "APPROVED") {
    throw Object.assign(
      new Error("Your instructor application has not been approved yet."),
      { status: 403 }
    );
  }

  if (user.isActive) {
    throw Object.assign(
      new Error("This instructor account is already active. Please sign in on the login page."),
      { status: 400 }
    );
  }

  const {
    rawToken,
    activationTokenHash,
    activationExpiresAt,
  } = generateActivationTokenPair();

  await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      activationTokenHash,
      activationExpiresAt,
    },
  });

  const emailLog = await sendInstructorApprovalEmail({
    userId: user.id,
    rawToken,
    expiresAt: activationExpiresAt,
  });

  if (emailLog.status !== "SENT") {
    throw Object.assign(
      new Error(
        emailLog.errorMessage ||
          "Failed to send activation email. Please try again later."
      ),
      { status: 502 }
    );
  }

  return {
    success: true,
    emailSent: true,
    recipientEmail: emailLog.recipientEmail,
    activationExpiresAt,
    message: `A new 48-hour activation link has been sent to ${emailLog.recipientEmail}.`,
  };
}