import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../../../config/database.js";
import { notifySuperAdmins, notifyUser } from "../notifications/notifications.service.js";
import { httpError, parseDateRange, parsePagination, parseSort } from "../superadmin.utils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SUPPORT_UPLOAD_DIR = path.resolve(__dirname, "../../../../uploads/support");

const ALLOWED_SUPPORT_EXTS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".pdf",
  ".doc",
  ".docx",
  ".txt",
  ".log",
  ".csv",
  ".json",
  ".zip",
  ".mp4",
  ".webm",
]);

const SUPPORT_MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
  ".log": "text/plain",
  ".csv": "text/csv",
  ".json": "application/json",
  ".zip": "application/zip",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

const MAX_SUPPORT_ATTACHMENT_BYTES = 25 * 1024 * 1024;

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const REPORT_STATUSES = ["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"];
const ALLOWED_SUBMITTER_ROLES = ["INSTITUTION_ADMIN", "INSTRUCTOR", "TEACHER"];
const ALLOWED_SUBMITTER_FILTER = {
  submittedBy: {
    is: {
      role: { in: ALLOWED_SUBMITTER_ROLES },
    },
  },
};

function assertAllowedSubmitter(report) {
  if (!report || !ALLOWED_SUBMITTER_ROLES.includes(report.submittedBy?.role)) {
    throw httpError(404, "Support report not found.");
  }
}

function normalizePriority(p) {
  let val = String(p || "").trim().toUpperCase();
  if (val === "URGENT") val = "CRITICAL";
  if (!PRIORITIES.includes(val)) throw httpError(400, `Invalid priority. Allowed: ${PRIORITIES.join(", ")}`);
  return val;
}

function resolveSubmitterActionUrl(role) {
  if (role === "INSTITUTION_ADMIN") return "/institution/support";
  if (role === "INSTRUCTOR") return "/instructor/support";
  if (role === "TEACHER") return "/teacher/help";
  return "/";
}

export async function saveSupportAttachmentUpload({ fileName, mimeType, buffer }) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw httpError(400, "Uploaded file is empty.");
  }
  if (buffer.length > MAX_SUPPORT_ATTACHMENT_BYTES) {
    throw httpError(400, "Attachment must be 25 MB or smaller.");
  }

  const originalName = path.basename(String(fileName || "attachment").trim()) || "attachment";
  const ext = path.extname(originalName).toLowerCase();
  const normalizedMime = String(mimeType || "").split(";")[0].trim().toLowerCase();

  const resolvedExt = ALLOWED_SUPPORT_EXTS.has(ext)
    ? ext
    : Object.entries(SUPPORT_MIME_BY_EXT).find(([, mime]) => mime === normalizedMime)?.[0] || "";

  if (!resolvedExt) {
    throw httpError(
      400,
      "Unsupported file type. Upload screenshots (PNG/JPG/WEBP), PDF, DOC/DOCX, TXT, LOG, CSV, JSON, ZIP, or MP4/WEBM."
    );
  }

  await fs.mkdir(SUPPORT_UPLOAD_DIR, { recursive: true });
  const storedName = `${crypto.randomUUID()}${resolvedExt}`;
  await fs.writeFile(path.join(SUPPORT_UPLOAD_DIR, storedName), buffer);

  return {
    fileName: originalName,
    storedName,
    mimeType:
      normalizedMime && normalizedMime !== "application/octet-stream"
        ? normalizedMime
        : SUPPORT_MIME_BY_EXT[resolvedExt] || "application/octet-stream",
    sizeBytes: buffer.length,
    fileUrl: `/api/public/support-files/${storedName}`,
  };
}

function normalizeStatus(s) {
  const val = String(s || "").trim().toUpperCase().replace(/\s+/g, "_");
  if (!REPORT_STATUSES.includes(val)) throw httpError(400, `Invalid status. Allowed: ${REPORT_STATUSES.join(", ")}`);
  return val;
}

function reportInclude() {
  return {
    institution: { select: { id: true, name: true, code: true, email: true } },
    submittedBy: { select: { id: true, name: true, email: true, role: true } },
    attachments: true,
    replies: {
      orderBy: { createdAt: "asc" },
      include: {
        author: { select: { id: true, name: true, email: true, role: true } },
      },
    },
  };
}

export async function createSupportReport({
  institutionId = null,
  submittedById,
  category,
  priority = "MEDIUM",
  subject,
  description,
  attachments = [],
}) {
  if (!submittedById) throw httpError(400, "submittedById is required.");
  if (!subject?.trim() || subject.trim().length < 5) throw httpError(400, "Subject must be at least 5 characters.");
  if (!description?.trim() || description.trim().length < 15) {
    throw httpError(400, "Description must be at least 15 characters.");
  }
  if (!category?.trim()) throw httpError(400, "Category is required.");

  const submitter = await prisma.user.findUnique({
    where: { id: submittedById },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!submitter || !ALLOWED_SUBMITTER_ROLES.includes(submitter.role)) {
    throw httpError(403, "Only Institution Admins or Instructors can submit Super Admin support reports.");
  }

  const reportCode = `REP-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  const safeAttachments = Array.isArray(attachments)
    ? attachments
        .filter((a) => a && (a.fileUrl || a.url || a.dataUrl))
        .map((a) => ({
          fileName: String(a.fileName || a.name || "attachment").slice(0, 255),
          mimeType: String(a.mimeType || a.type || "application/octet-stream").slice(0, 180),
          sizeBytes: Math.max(0, Math.trunc(Number(a.sizeBytes ?? a.size ?? 0) || 0)),
          fileUrl: String(a.fileUrl || a.url || a.dataUrl || ""),
        }))
    : [];

  const created = await prisma.supportReport.create({
    data: {
      reportCode,
      institutionId: institutionId || null,
      submittedById,
      category: category.trim(),
      priority: normalizePriority(priority),
      subject: subject.trim(),
      description: description.trim(),
      status: "OPEN",
      attachments: safeAttachments.length
        ? {
            create: safeAttachments,
          }
        : undefined,
    },
    include: reportInclude(),
  });

  const roleLabel = submitter.role === "INSTITUTION_ADMIN" ? "Institution Admin" : "Instructor";
  try {
    await notifySuperAdmins({
      title: `New ${roleLabel} Support Report (${created.reportCode})`,
      message: `${submitter.name} submitted "${created.subject}" [${created.category} · ${created.priority}]`,
      type: "SYSTEM",
      eventKey: "SUPPORT_REPORT_SUBMITTED",
      actorName: submitter.name,
      actorEmail: submitter.email,
      actorRole: submitter.role,
      requestStatus: "PENDING",
      actionUrl: "/superadmin/support",
    });
  } catch (notifyErr) {
    console.error("Failed to notify Super Admins for support report:", notifyErr?.message || notifyErr);
  }

  return created;
}

// Reusable interface for Institution Admin support report creation
export async function createSupportReportForInstitution({
  institutionId,
  submittedById,
  category,
  priority = "MEDIUM",
  subject,
  description,
  attachments = [],
}) {
  if (!institutionId || !submittedById) throw httpError(400, "institutionId and submittedById are required.");
  return createSupportReport({
    institutionId,
    submittedById,
    category,
    priority,
    subject,
    description,
    attachments,
  });
}

export async function getInstitutionSupportReports(institutionId) {
  return prisma.supportReport.findMany({
    where: { institutionId },
    orderBy: { createdAt: "desc" },
    include: reportInclude(),
  });
}

// ----- Super Admin Support APIs -----

export async function getSupportSummary() {
  const [total, open, inReview, resolved, closed] = await Promise.all([
    prisma.supportReport.count({ where: ALLOWED_SUBMITTER_FILTER }),
    prisma.supportReport.count({ where: { ...ALLOWED_SUBMITTER_FILTER, status: "OPEN" } }),
    prisma.supportReport.count({ where: { ...ALLOWED_SUBMITTER_FILTER, status: "IN_REVIEW" } }),
    prisma.supportReport.count({ where: { ...ALLOWED_SUBMITTER_FILTER, status: "RESOLVED" } }),
    prisma.supportReport.count({ where: { ...ALLOWED_SUBMITTER_FILTER, status: "CLOSED" } }),
  ]);

  return { total, open, inReview, resolved, closed };
}

export async function listReceivedReports(query) {
  const { page, limit, skip } = parsePagination(query);
  const createdAt = parseDateRange(query.from, query.to, "date");
  const orderBy = parseSort(query.sortBy, query.sortOrder, ["reportCode", "priority", "status", "createdAt"]);

  const where = { ...ALLOWED_SUBMITTER_FILTER };
  if (query.role) {
    const roleFilter = String(query.role).trim().toUpperCase();
    if (roleFilter === "INSTITUTION_ADMIN") {
      where.submittedBy = { is: { role: "INSTITUTION_ADMIN" } };
    } else if (roleFilter === "INSTRUCTOR") {
      where.submittedBy = { is: { role: { in: ["INSTRUCTOR", "TEACHER"] } } };
    }
  }
  if (query.status) where.status = normalizeStatus(query.status);
  if (query.priority) where.priority = normalizePriority(query.priority);
  if (query.category?.trim()) where.category = { equals: query.category.trim(), mode: "insensitive" };
  if (query.institutionId) where.institutionId = String(query.institutionId);
  if (createdAt) where.createdAt = createdAt;

  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { reportCode: { contains: q, mode: "insensitive" } },
      { subject: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { institution: { is: { name: { contains: q, mode: "insensitive" } } } },
      { submittedBy: { is: { name: { contains: q, mode: "insensitive" } } } },
      { submittedBy: { is: { email: { contains: q, mode: "insensitive" } } } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.supportReport.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        institution: { select: { id: true, name: true, code: true } },
        submittedBy: { select: { id: true, name: true, email: true, role: true } },
        _count: { select: { attachments: true, replies: true } },
      },
    }),
    prisma.supportReport.count({ where }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getReportDetails(id) {
  const report = await prisma.supportReport.findUnique({
    where: { id },
    include: reportInclude(),
  });
  assertAllowedSubmitter(report);
  return report;
}

export async function replyToReport(id, authorId, { message, status }) {
  const text = String(message || "").trim();
  if (!text) throw httpError(400, "Reply message is required.");

  const report = await prisma.supportReport.findUnique({
    where: { id },
    include: { submittedBy: { select: { role: true } } },
  });
  assertAllowedSubmitter(report);

  const nextStatus = status ? normalizeStatus(status) : report.status === "OPEN" ? "IN_REVIEW" : report.status;
  const actionUrl = resolveSubmitterActionUrl(report.submittedBy?.role);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.supportReply.create({
      data: {
        reportId: id,
        authorId,
        message: text,
      },
    });

    return tx.supportReport.update({
      where: { id },
      data: { status: nextStatus },
      include: reportInclude(),
    });
  });

  await notifyUser({
    recipientId: report.submittedById,
    title: `Super Admin replied to ${report.reportCode}`,
    message: text.slice(0, 180),
    type: "SYSTEM",
    eventKey: "SUPPORT_REPORT_REPLIED",
    requestStatus: nextStatus,
    actionUrl,
  });

  return updated;
}

export async function updateReportStatus(id, status) {
  const report = await prisma.supportReport.findUnique({
    where: { id },
    include: { submittedBy: { select: { role: true } } },
  });
  assertAllowedSubmitter(report);

  const nextStatus = normalizeStatus(status);
  const updated = await prisma.supportReport.update({
    where: { id },
    data: { status: nextStatus },
    include: reportInclude(),
  });

  await notifyUser({
    recipientId: report.submittedById,
    title: `Support report ${report.reportCode} updated`,
    message: `Status changed to ${nextStatus.replace(/_/g, " ")}.`,
    type: "SYSTEM",
    eventKey: "SUPPORT_REPORT_STATUS",
    requestStatus: nextStatus,
    actionUrl: resolveSubmitterActionUrl(report.submittedBy?.role),
  });

  return updated;
}
