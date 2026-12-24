import dns from "node:dns/promises";
import nodemailer from "nodemailer";
import { prisma } from "../../../config/database.js";
import { env } from "../../../config/environment.js";
import { httpError, parsePagination, parseSort } from "../superadmin.utils.js";

const VALID_STATUSES = ["ACTIVE", "INACTIVE"];
const VALID_ROLES = [
  "SUPER_ADMIN",
  "SUPPORT_ADMIN",
  "INSTITUTION_ADMIN",
  "TEACHER",
  "STUDENT",
  "INDIVIDUAL_LEARNER",
  "INSTRUCTOR",
];

const ROLE_LABELS = {
  SUPER_ADMIN: "Super Admin",
  SUPPORT_ADMIN: "Support Admin",
  INSTITUTION_ADMIN: "Institution Admin",
  TEACHER: "Teacher",
  STUDENT: "Student",
  INDIVIDUAL_LEARNER: "Individual Learner",
  INSTRUCTOR: "Instructor",
};

export const TEMPLATE_VARIABLES = [
  "{{name}}",
  "{{email}}",
  "{{role}}",
  "{{collegeName}}",
  "{{loginDate}}",
  "{{loginTime}}",
];

function normalizeStatus(status) {
  const s = String(status || "ACTIVE").trim().toUpperCase();
  if (!VALID_STATUSES.includes(s)) {
    throw httpError(400, `Invalid status. Allowed: ${VALID_STATUSES.join(", ")}`);
  }
  return s;
}

function normalizeRole(role) {
  if (role === undefined || role === null || String(role).trim() === "") return null;
  const r = String(role).trim().toUpperCase();
  if (!VALID_ROLES.includes(r)) {
    throw httpError(400, `Invalid targetRole. Allowed: ${VALID_ROLES.join(", ")}`);
  }
  return r;
}

export function renderTemplateText(templateStr, vars) {
  let output = String(templateStr ?? "");
  const map = {
    "{{name}}": vars.name ?? "",
    "{{email}}": vars.email ?? "",
    "{{role}}": vars.role ?? "",
    "{{collegeName}}": vars.collegeName ?? "",
    "{{loginDate}}": vars.loginDate ?? "",
    "{{loginTime}}": vars.loginTime ?? "",
  };
  for (const [token, val] of Object.entries(map)) {
    output = output.replaceAll(token, String(val));
  }
  return output;
}

export async function listEmailTemplates(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const orderBy = parseSort(
    query.sortBy,
    query.sortOrder,
    ["name", "subject", "status", "targetRole", "updatedAt", "createdAt"],
    "updatedAt"
  );

  const where = {};
  if (query.status) where.status = normalizeStatus(query.status);
  if (query.targetRole) where.targetRole = normalizeRole(query.targetRole);
  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { subject: { contains: q, mode: "insensitive" } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.emailTemplate.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        _count: { select: { logs: true } },
      },
    }),
    prisma.emailTemplate.count({ where }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getEmailTemplateById(id) {
  const tpl = await prisma.emailTemplate.findUnique({
    where: { id },
    include: { _count: { select: { logs: true } } },
  });
  if (!tpl) throw httpError(404, "Email template not found.");
  return tpl;
}

export async function createEmailTemplate(body) {
  const name = body.name?.trim();
  const subject = body.subject?.trim();
  const htmlContent = body.htmlContent?.trim();
  const status = normalizeStatus(body.status || "ACTIVE");
  const targetRole = normalizeRole(body.targetRole);
  const eventType = String(body.eventType || "LOGIN").trim().toUpperCase();

  if (!name || name.length < 2) throw httpError(400, "Template name is required (min 2 chars).");
  if (!subject || subject.length < 3) throw httpError(400, "Email subject is required (min 3 chars).");
  if (!htmlContent || htmlContent.length < 10) {
    throw httpError(400, "HTML content is required (min 10 chars).");
  }

  const dup = await prisma.emailTemplate.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });
  if (dup) throw httpError(409, `An email template named '${name}' already exists.`);

  return prisma.emailTemplate.create({
    data: {
      name,
      targetRole,
      eventType,
      subject,
      htmlContent,
      status,
    },
  });
}

export async function updateEmailTemplate(id, body) {
  const existing = await prisma.emailTemplate.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Email template not found.");

  const data = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (name.length < 2) throw httpError(400, "Template name must be at least 2 characters.");
    const dup = await prisma.emailTemplate.findFirst({
      where: { id: { not: id }, name: { equals: name, mode: "insensitive" } },
    });
    if (dup) throw httpError(409, `Another email template already uses '${name}'.`);
    data.name = name;
  }
  if (body.subject !== undefined) {
    const subject = body.subject.trim();
    if (subject.length < 3) throw httpError(400, "Subject must be at least 3 characters.");
    data.subject = subject;
  }
  if (body.htmlContent !== undefined) {
    const htmlContent = body.htmlContent.trim();
    if (htmlContent.length < 10) throw httpError(400, "HTML content must be at least 10 characters.");
    data.htmlContent = htmlContent;
  }
  if (body.status !== undefined) data.status = normalizeStatus(body.status);
  if (body.targetRole !== undefined) data.targetRole = normalizeRole(body.targetRole);
  if (body.eventType !== undefined) data.eventType = String(body.eventType).trim().toUpperCase();

  return prisma.emailTemplate.update({
    where: { id },
    data,
  });
}

export async function deleteEmailTemplate(id) {
  const existing = await prisma.emailTemplate.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Email template not found.");
  await prisma.emailTemplate.delete({ where: { id } });
  return { id, deleted: true };
}

export async function listEmailLogs(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};
  if (query.status) {
    const s = String(query.status).trim().toUpperCase();
    if (!["SENT", "FAILED"].includes(s)) throw httpError(400, "Status must be SENT or FAILED.");
    where.status = s;
  }
  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { recipientEmail: { contains: q, mode: "insensitive" } },
      { subject: { contains: q, mode: "insensitive" } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.emailLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { sentAt: "desc" },
      include: {
        template: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, role: true } },
      },
    }),
    prisma.emailLog.count({ where }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

function formatSenderAddress(from, smtpUser) {
  const rawFrom = String(from || "").trim();
  const cleanUser = String(smtpUser || "").trim();
  if (!rawFrom || rawFrom.includes(".local")) {
    return cleanUser.includes("@") ? `Unified LMS <${cleanUser}>` : rawFrom;
  }
  // Add friendly display name if SMTP_FROM is a bare email address
  if (!rawFrom.includes("<") && rawFrom.includes("@")) {
    return `Unified LMS <${rawFrom}>`;
  }
  return rawFrom;
}

function extractEmailAddress(headerVal) {
  const str = String(headerVal || "").trim();
  const match = str.match(/<([^>]+)>/);
  return (match ? match[1] : str).trim().toLowerCase();
}

function htmlToPlainText(html) {
  return String(html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, label) => {
      const cleanLabel = label.replace(/<[^>]+>/g, "").trim();
      return cleanLabel && cleanLabel !== href ? `${cleanLabel}: ${href}` : href;
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function createSmtpTransporter() {
  const { host, port, secure, user: smtpUser, pass, from } = env.smtp;
  const cleanPass = String(pass || "").trim();

  if (!host || !smtpUser || !cleanPass) {
    throw new Error(
      "SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured in server/.env."
    );
  }

  const effectiveFrom = formatSenderAddress(from, smtpUser);

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user: smtpUser, pass: cleanPass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  return { transporter, effectiveFrom, host, port, user: smtpUser };
}

export async function checkEmailDeliverability() {
  const { effectiveFrom, host, port, user } = createSmtpTransporter();
  const fromAddress = extractEmailAddress(effectiveFrom);
  const authAddress = extractEmailAddress(user);
  const domain = fromAddress.split("@")[1] || "";

  let mxRecords = [];
  let spfRecord = null;
  let dmarcRecord = null;
  const dkimSelectorsFound = [];

  if (domain) {
    const [mxRes, txtRes, dmarcRes] = await Promise.allSettled([
      dns.resolveMx(domain),
      dns.resolveTxt(domain),
      dns.resolveTxt(`_dmarc.${domain}`),
    ]);

    if (mxRes.status === "fulfilled") {
      mxRecords = mxRes.value.map((r) => r.exchange);
    }
    if (txtRes.status === "fulfilled") {
      const flatTxt = txtRes.value.map((chunks) => chunks.join(""));
      spfRecord = flatTxt.find((t) => t.toLowerCase().startsWith("v=spf1")) || null;
    }
    if (dmarcRes.status === "fulfilled") {
      const flatDmarc = dmarcRes.value.map((chunks) => chunks.join(""));
      dmarcRecord = flatDmarc.find((t) => t.toLowerCase().startsWith("v=dmarc1")) || null;
    }

    for (const selector of ["google", "20230601", "20221208", "default", "selector1"]) {
      try {
        const res = await dns.resolveTxt(`${selector}._domainkey.${domain}`);
        const joined = res.map((c) => c.join("")).join("");
        if (joined) dkimSelectorsFound.push(`${selector}._domainkey.${domain}`);
      } catch {
        // selector not published on this domain
      }
    }
  }

  return {
    domain,
    from: effectiveFrom,
    alignedSender: fromAddress === authAddress || fromAddress.endsWith(`@${authAddress.split("@")[1] || ""}`),
    smtpHost: host,
    smtpPort: port,
    mxCount: mxRecords.length,
    spfConfigured: Boolean(spfRecord),
    spfRecord,
    dmarcConfigured: Boolean(dmarcRecord),
    dmarcRecord,
    dkimSupported: dkimSelectorsFound.length > 0 || domain === "gmail.com",
    dkimSelectors: dkimSelectorsFound,
  };
}

export async function verifySmtpConnection() {
  const { transporter, effectiveFrom, host, port, user } = createSmtpTransporter();
  await transporter.verify();
  const deliverability = await checkEmailDeliverability().catch(() => null);
  return { ok: true, host, port, user, from: effectiveFrom, deliverability };
}

// Shared SMTP sender + EmailLog writer used by login notifications & workflows
export async function sendTransactionalEmail({
  to,
  subject,
  html,
  text,
  replyTo,
  userId = null,
  recipientRole = null,
  templateId = null,
}) {
  const recipientEmail = String(to || "").trim().toLowerCase();
  let status = "SENT";
  let errorMessage = null;
  let messageId = null;

  try {
    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      throw new Error("A valid recipient email address is required.");
    }
    const { transporter, effectiveFrom } = createSmtpTransporter();
    const plainText = text?.trim() || htmlToPlainText(html);
    const info = await transporter.sendMail({
      from: effectiveFrom,
      replyTo: replyTo || extractEmailAddress(effectiveFrom),
      to: recipientEmail,
      subject,
      text: plainText,
      html,
      headers: {
        "X-Auto-Response-Suppress": "OOF, AutoReply",
      },
    });

    if (!Array.isArray(info.accepted) || info.accepted.length === 0) {
      throw new Error(`SMTP server did not accept recipient address (${recipientEmail}).`);
    }
    messageId = info.messageId || null;
  } catch (err) {
    status = "FAILED";
    errorMessage = err.message || "Failed to send email.";
    console.warn("Email notification failed:", errorMessage);
  }

  const log = await prisma.emailLog.create({
    data: {
      templateId,
      userId,
      recipientEmail: recipientEmail || "",
      recipientRole,
      subject,
      status,
      errorMessage,
    },
  });

  return { ...log, messageId };
}

// Automatically triggered after a successful user login
export async function sendLoginNotificationEmail(user) {
  if (!user?.email) return { skipped: true };

  // Prefer role-specific active login template; fallback to default active login template (targetRole = null)
  let template = await prisma.emailTemplate.findFirst({
    where: {
      status: "ACTIVE",
      eventType: "LOGIN",
      targetRole: user.role,
    },
    orderBy: { updatedAt: "desc" },
  });

  if (!template) {
    template = await prisma.emailTemplate.findFirst({
      where: {
        status: "ACTIVE",
        eventType: "LOGIN",
        targetRole: null,
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  if (!template) {
    return { skipped: true, reason: "No active login email template configured." };
  }

  const now = new Date();
  const collegeName =
    user.institutionAdminProfile?.institution?.name ||
    user.teacherProfile?.institution?.name ||
    user.studentProfile?.institution?.name ||
    "Unified LMS";

  const vars = {
    name: user.name,
    email: user.email,
    role: ROLE_LABELS[user.role] || user.role,
    collegeName,
    loginDate: now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    loginTime: now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }),
  };

  return sendTransactionalEmail({
    to: user.email,
    subject: renderTemplateText(template.subject, vars),
    html: renderTemplateText(template.htmlContent, vars),
    userId: user.id,
    recipientRole: user.role,
    templateId: template.id,
  });
}
