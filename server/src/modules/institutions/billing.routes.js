import { Router } from "express";
import { prisma } from "../../config/database.js";
import { getInstitutionSubscriptionContext } from "../superadmin/plans/subscriptionAccess.service.js";
import {
  confirmOrganizationPayment,
  initiateOrganizationPayment,
} from "../superadmin/organizations/organizations.service.js";

const router = Router();

router.get("/billing/summary", async (req, res, next) => {
  try {
    const admin = await prisma.institutionAdminProfile.findUnique({
      where: {
        userId: req.user.id,
      },
    });

    if (!admin) {
      return res.status(404).json({
        message: "Institution admin profile not found",
      });
    }

    const institutionId = admin.institutionId;

    // Fetch sponsored course purchase requests and institution subscription payments
    const [requests, subPayments, subscriptionCtx] = await Promise.all([
      prisma.sponsorshipRequest.findMany({
        where: {
          institutionId,
        },
        include: {
          courses: {
            include: {
              course: {
                select: {
                  id: true,
                  title: true,
                  category: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.paymentTransaction.findMany({
        where: {
          institutionId,
          type: "INSTITUTION_SUBSCRIPTION",
        },
        include: {
          subscription: {
            select: {
              id: true,
              billingDuration: true,
              plan: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      getInstitutionSubscriptionContext(institutionId),
    ]);

    const sponsoredTransactions = requests.map((request) => ({
      id: request.id,
      transactionId: `COURSE-${request.id.slice(0, 8).toUpperCase()}`,
      type: "PUBLIC_COURSE",
      description: request.courses
        .map((item) => item.course.title)
        .join(", "),
      courses: request.courses.map((item) => item.course),
      seats: request.seats,
      amount: request.amount || 0,
      status: request.status,
      createdAt: request.createdAt,
      paidAt: request.paidAt,
    }));

    const subscriptionTransactions = subPayments.map((payment) => ({
      id: payment.id,
      transactionId: payment.transactionCode,
      type: "INSTITUTION_SUBSCRIPTION",
      description: payment.subscription?.plan?.name
        ? `${payment.subscription.plan.name} (${payment.subscription.billingDuration || "MONTHLY"})`
        : payment.remarks || "Institution Subscription Plan",
      courses: [],
      seats: null,
      method: payment.method,
      amount: payment.amount || 0,
      status:
        payment.status === "SUCCESSFUL"
          ? "PAID"
          : payment.status === "FAILED"
          ? "REJECTED"
          : "PENDING",
      rawStatus: payment.status,
      createdAt: payment.createdAt,
      paidAt: payment.paidAt,
    }));

    const transactions = [...subscriptionTransactions, ...sponsoredTransactions].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    const paidTransactions = transactions.filter(
      (item) => item.status === "PAID"
    );

    const pendingTransactions = transactions.filter(
      (item) => !["PAID", "REJECTED"].includes(item.status)
    );

    const totalPaid = paidTransactions.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    const pendingAmount = pendingTransactions.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    const subscription =
      subscriptionCtx && subscriptionCtx.status !== "NONE"
        ? {
            id: subscriptionCtx.subscriptionId,
            planId: subscriptionCtx.planId,
            planName: subscriptionCtx.planName,
            status: subscriptionCtx.status,
            hasActiveSubscription: subscriptionCtx.hasActiveSubscription,
            billingDuration: subscriptionCtx.billingDuration,
            price: subscriptionCtx.price,
            startDate: subscriptionCtx.startDate,
            expiryDate: subscriptionCtx.expiryDate,
            daysRemaining: subscriptionCtx.daysRemaining,
            enabledModules: subscriptionCtx.enabledModules || [],
            configuredModules: subscriptionCtx.configuredModules || [],
            limits: subscriptionCtx.limits,
            usage: subscriptionCtx.usage,
            remaining: subscriptionCtx.remaining,
            latestPayment: subscriptionCtx.latestPayment,
          }
        : null;

    res.json({
      overview: {
        totalPaid,
        pendingAmount,
        totalTransactions: transactions.length,
        paidCount: paidTransactions.length,
        pendingCount: pendingTransactions.length,
      },

      subscription,

      transactions,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/subscription/plans", async (req, res, next) => {
  try {
    const admin = await prisma.institutionAdminProfile.findUnique({
      where: { userId: req.user.id },
      select: { institutionId: true },
    });
    if (!admin) {
      return res.status(404).json({ message: "Institution admin profile not found" });
    }
    const [plans, subscription] = await Promise.all([
      prisma.subscriptionPlan.findMany({
        where: { planType: "INSTITUTION", isActive: true },
        orderBy: { price: "asc" },
      }),
      getInstitutionSubscriptionContext(admin.institutionId),
    ]);
    res.setHeader("Cache-Control", "no-store");
    return res.json({ success: true, plans, subscription });
  } catch (error) {
    return next(error);
  }
});

router.post("/subscription/checkout", async (req, res, next) => {
  try {
    const admin = await prisma.institutionAdminProfile.findUnique({
      where: { userId: req.user.id },
      select: { institutionId: true },
    });
    if (!admin) {
      return res.status(404).json({ message: "Institution admin profile not found" });
    }
    const data = await initiateOrganizationPayment(admin.institutionId, req.body || {});
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
});

router.post("/subscription/confirm", async (req, res, next) => {
  try {
    const admin = await prisma.institutionAdminProfile.findUnique({
      where: { userId: req.user.id },
      select: { institutionId: true },
    });
    if (!admin) {
      return res.status(404).json({ message: "Institution admin profile not found" });
    }
    const data = await confirmOrganizationPayment(admin.institutionId, req.body || {});
    return res.json({
      success: true,
      message: data.activated
        ? "Subscription renewed/activated and plan modules unlocked."
        : `Payment recorded as ${data.outcome}.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;