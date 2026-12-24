import { Router } from "express";
import { prisma } from "../../config/database.js";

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

    // Fetch sponsored course purchase requests
    const requests = await prisma.sponsorshipRequest.findMany({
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
    });

    const transactions = requests.map((request) => ({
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

    // Subscription backend has not been implemented yet.
    const subscription = null;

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

export default router;