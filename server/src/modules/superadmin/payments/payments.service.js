import { prisma } from "../../../config/database.js";
import { httpError, parseDateRange, parsePagination, parseSort } from "../superadmin.utils.js";

const PAYMENT_TYPES = [
  "INSTITUTION_SUBSCRIPTION",
  "INSTRUCTOR_SUBSCRIPTION",
  "COURSE_PURCHASE",
  "INSTRUCTOR_PAYOUT",
];
const PAYMENT_STATUSES = ["PENDING", "SUCCESSFUL", "FAILED", "REFUNDED"];

function normalizeType(type) {
  const t = String(type || "").trim().toUpperCase();
  if (!PAYMENT_TYPES.includes(t)) throw httpError(400, `Invalid payment type. Allowed: ${PAYMENT_TYPES.join(", ")}`);
  return t;
}

function normalizeStatus(status) {
  const s = String(status || "").trim().toUpperCase();
  if (!PAYMENT_STATUSES.includes(s)) throw httpError(400, `Invalid payment status. Allowed: ${PAYMENT_STATUSES.join(", ")}`);
  return s;
}

export async function getPaymentSummary(query) {
  const createdAt = parseDateRange(query.from, query.to, "date");
  const baseWhere = createdAt ? { createdAt } : {};

  const [subRevenue, courseRevenue, payouts, pendingAgg, successfulCount, failedCount, totalCount] =
    await Promise.all([
      prisma.paymentTransaction.aggregate({
        _sum: { amount: true },
        where: {
          ...baseWhere,
          type: { in: ["INSTITUTION_SUBSCRIPTION", "INSTRUCTOR_SUBSCRIPTION"] },
          status: "SUCCESSFUL",
        },
      }),
      prisma.paymentTransaction.aggregate({
        _sum: { amount: true },
        where: { ...baseWhere, type: "COURSE_PURCHASE", status: "SUCCESSFUL" },
      }),
      prisma.paymentTransaction.aggregate({
        _sum: { amount: true },
        where: { ...baseWhere, type: "INSTRUCTOR_PAYOUT", status: "SUCCESSFUL" },
      }),
      prisma.paymentTransaction.aggregate({
        _sum: { amount: true },
        where: { ...baseWhere, status: "PENDING" },
      }),
      prisma.paymentTransaction.count({ where: { ...baseWhere, status: "SUCCESSFUL" } }),
      prisma.paymentTransaction.count({ where: { ...baseWhere, status: "FAILED" } }),
      prisma.paymentTransaction.count({ where: baseWhere }),
    ]);

  const subscriptionRevenue = subRevenue._sum.amount || 0;
  const coursePurchaseRevenue = courseRevenue._sum.amount || 0;

  return {
    totalRevenue: subscriptionRevenue + coursePurchaseRevenue,
    subscriptionRevenue,
    coursePurchaseRevenue,
    instructorPayouts: payouts._sum.amount || 0,
    pendingAmount: pendingAgg._sum.amount || 0,
    successfulCount,
    failedCount,
    totalCount,
  };
}

export async function listPayments(query) {
  const { page, limit, skip } = parsePagination(query);
  const createdAt = parseDateRange(query.from, query.to, "date");
  const orderBy = parseSort(query.sortBy, query.sortOrder, ["amount", "status", "type", "paidAt", "createdAt"]);

  const where = {};
  if (query.type) where.type = normalizeType(query.type);
  if (query.status) where.status = normalizeStatus(query.status);
  if (query.method?.trim()) where.method = { equals: query.method.trim(), mode: "insensitive" };
  if (query.institutionId) where.institutionId = String(query.institutionId);
  if (query.userId) where.userId = String(query.userId);
  if (createdAt) where.createdAt = createdAt;

  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { transactionCode: { contains: q, mode: "insensitive" } },
      { gatewayRef: { contains: q, mode: "insensitive" } },
      { remarks: { contains: q, mode: "insensitive" } },
      { user: { name: { contains: q, mode: "insensitive" } } },
      { institution: { name: { contains: q, mode: "insensitive" } } },
      { course: { title: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.paymentTransaction.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        institution: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, title: true } },
        subscription: { select: { id: true, status: true, expiryDate: true } },
      },
    }),
    prisma.paymentTransaction.count({ where }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getPaymentById(id) {
  const txn = await prisma.paymentTransaction.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, userCode: true, name: true, email: true, role: true } },
      institution: { select: { id: true, name: true, code: true, email: true } },
      course: { select: { id: true, title: true, type: true, price: true } },
      subscription: { include: { plan: true } },
    },
  });
  if (!txn) throw httpError(404, "Payment transaction not found.");
  return txn;
}

// Records verified payment gateway results rather than simulating success.
export async function recordGatewayTransaction(body) {
  const transactionCode = body.transactionCode?.trim();
  const type = normalizeType(body.type);
  const status = normalizeStatus(body.status || "PENDING");
  const amount = Number(body.amount);
  const method = body.method?.trim();
  const gatewayName = body.gatewayName?.trim() || null;
  const gatewayRef = body.gatewayRef?.trim() || null;

  if (!transactionCode) throw httpError(400, "transactionCode is required.");
  if (!(amount > 0) || Number.isNaN(amount)) throw httpError(400, "Amount must be greater than 0.");
  if (!method) throw httpError(400, "Payment method is required.");
  if (status === "SUCCESSFUL" && (!gatewayName || !gatewayRef)) {
    throw httpError(
      400,
      "Verified gatewayName and gatewayRef are required for SUCCESSFUL payment records."
    );
  }

  const dup = await prisma.paymentTransaction.findUnique({ where: { transactionCode } });
  if (dup) throw httpError(409, `Transaction '${transactionCode}' already exists.`);

  return prisma.paymentTransaction.create({
    data: {
      transactionCode,
      type,
      status,
      amount,
      currency: body.currency?.trim() || "INR",
      method,
      gatewayName,
      gatewayRef,
      gatewayPayload: body.gatewayPayload ?? null,
      remarks: body.remarks?.trim() || null,
      userId: body.userId || null,
      institutionId: body.institutionId || null,
      courseId: body.courseId || null,
      subscriptionId: body.subscriptionId || null,
      paidAt: status === "SUCCESSFUL" ? (body.paidAt ? new Date(body.paidAt) : new Date()) : null,
    },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      institution: { select: { id: true, name: true, code: true } },
      course: { select: { id: true, title: true } },
    },
  });
}

export async function updatePaymentTransaction(id, body) {
  const existing = await prisma.paymentTransaction.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Payment transaction not found.");

  const data = {};
  if (body.type !== undefined) data.type = normalizeType(body.type);
  if (body.status !== undefined) data.status = normalizeStatus(body.status);
  if (body.amount !== undefined) {
    const amount = Number(body.amount);
    if (!(amount > 0) || Number.isNaN(amount)) throw httpError(400, "Amount must be greater than 0.");
    data.amount = amount;
  }
  if (body.method !== undefined) {
    if (!body.method.trim()) throw httpError(400, "Payment method is required.");
    data.method = body.method.trim();
  }
  if (body.gatewayName !== undefined) data.gatewayName = body.gatewayName?.trim() || null;
  if (body.gatewayRef !== undefined) data.gatewayRef = body.gatewayRef?.trim() || null;
  if (body.remarks !== undefined) data.remarks = body.remarks?.trim() || null;

  const finalStatus = data.status ?? existing.status;
  const finalGatewayName = data.gatewayName !== undefined ? data.gatewayName : existing.gatewayName;
  const finalGatewayRef = data.gatewayRef !== undefined ? data.gatewayRef : existing.gatewayRef;
  if (finalStatus === "SUCCESSFUL" && (!finalGatewayName || !finalGatewayRef)) {
    throw httpError(
      400,
      "Verified gatewayName and gatewayRef are required for SUCCESSFUL payment records."
    );
  }
  if (data.status === "SUCCESSFUL" && !existing.paidAt) {
    data.paidAt = new Date();
  }

  return prisma.paymentTransaction.update({
    where: { id },
    data,
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      institution: { select: { id: true, name: true, code: true } },
      course: { select: { id: true, title: true } },
    },
  });
}
