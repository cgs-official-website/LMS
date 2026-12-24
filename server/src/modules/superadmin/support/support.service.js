import crypto from "node:crypto";
import { prisma } from "../../../config/database.js";
import { httpError, parseDateRange, parsePagination, parseSort } from "../superadmin.utils.js";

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
  const val = String(p || "").trim().toUpperCase();
  if (!PRIORITIES.includes(val)) throw httpError(400, `Invalid priority. Allowed: ${PRIORITIES.join(", ")}`);
  return val;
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

// Reusable interface for future Institution Admin backend integration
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
  if (!subject?.trim() || subject.trim().length < 5) throw httpError(400, "Subject must be at least 5 characters.");
  if (!description?.trim() || description.trim().length < 15) {
    throw httpError(400, "Description must be at least 15 characters.");
  }
  if (!category?.trim()) throw httpError(400, "Category is required.");

  const reportCode = `REP-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  return prisma.supportReport.create({
    data: {
      reportCode,
      institutionId,
      submittedById,
      category: category.trim(),
      priority: normalizePriority(priority),
      subject: subject.trim(),
      description: description.trim(),
      status: "OPEN",
      attachments: attachments.length
        ? {
            create: attachments.map((a) => ({
              fileName: String(a.fileName || a.name || "attachment"),
              mimeType: String(a.mimeType || a.type || "application/octet-stream"),
              sizeBytes: Number(a.sizeBytes ?? a.size ?? 0),
              fileUrl: String(a.fileUrl || a.url || ""),
            })),
          }
        : undefined,
    },
    include: reportInclude(),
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
      { category: { contains: q, mode: "insensitive" } },
      { institution: { name: { contains: q, mode: "insensitive" } } },
      { submittedBy: { is: { name: { contains: q, mode: "insensitive" } } } },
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
  const actionUrl =
    report.submittedBy?.role === "INSTITUTION_ADMIN"
      ? "/institution-admin/support"
      : report.submittedBy?.role === "INSTRUCTOR"
      ? "/instructor/dashboard"
      : "/teacher/dashboard";

  return prisma.$transaction(async (tx) => {
    await tx.supportReply.create({
      data: {
        reportId: id,
        authorId,
        message: text,
      },
    });

    const updated = await tx.supportReport.update({
      where: { id },
      data: { status: nextStatus },
      include: reportInclude(),
    });

    // Notify the Institution Admin or Instructor who submitted the report
    await tx.notification.create({
      data: {
        recipientId: report.submittedById,
        title: `Super Admin replied to ${report.reportCode}`,
        message: text.slice(0, 180),
        type: "SYSTEM",
        actionUrl,
      },
    });

    return updated;
  });
}

export async function updateReportStatus(id, status) {
  const report = await prisma.supportReport.findUnique({
    where: { id },
    include: { submittedBy: { select: { role: true } } },
  });
  assertAllowedSubmitter(report);

  const nextStatus = normalizeStatus(status);
  return prisma.supportReport.update({
    where: { id },
    data: { status: nextStatus },
    include: reportInclude(),
  });
}
