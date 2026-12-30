import { prisma } from "../../../config/database.js";

export async function getDashboardOverview() {
  const now = new Date();

  const [
    totalInstitutions,
    totalStudents,
    totalIndividualLearners,
    totalInstitutionalTeachers,
    totalPublicInstructors,
    totalCourses,
    publishedCourses,
    pendingCourses,
    activeSubscriptions,
    revenueAgg,
    recentUsers,
    recentInstitutions,
    pendingInstitutions,
    recentTransactions,
  ] = await Promise.all([
    prisma.institution.count(),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "INDIVIDUAL_LEARNER" } }),
    prisma.user.count({ where: { role: "TEACHER" } }),
    prisma.user.count({
      where: {
        role: "INSTRUCTOR",
        OR: [{ teacherProfile: { is: null } }, { teacherProfile: { is: { institutionId: null } } }],
      },
    }),
    prisma.course.count(),
    prisma.course.count({ where: { status: "PUBLISHED" } }),
    prisma.course.count({ where: { status: "PENDING" } }),
    prisma.institutionSubscription.count({
      where: { status: "ACTIVE", expiryDate: { gte: now } },
    }),
    prisma.paymentTransaction.aggregate({
      _sum: { amount: true },
      where: {
        status: "SUCCESSFUL",
        type: { in: ["INSTITUTION_SUBSCRIPTION", "INSTRUCTOR_SUBSCRIPTION", "COURSE_PURCHASE"] },
      },
    }),
    prisma.user.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        userCode: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isActive: true,
        createdAt: true,
      },
    }),
    prisma.institution.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        code: true,
        type: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.institution.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      include: {
        admins: {
          take: 1,
          include: {
            user: {
              select: { id: true, name: true, email: true, status: true, isActive: true },
            },
          },
        },
        subscriptions: {
          take: 1,
          orderBy: { createdAt: "desc" },
          include: { plan: { select: { id: true, name: true } } },
        },
      },
    }),
    prisma.paymentTransaction.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        institution: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, title: true } },
      },
    }),
  ]);

  return {
    summary: {
      totalInstitutions,
      totalStudents: totalStudents + totalIndividualLearners,
      institutionalStudents: totalStudents,
      individualLearners: totalIndividualLearners,
      totalInstructors: totalInstitutionalTeachers + totalPublicInstructors,
      institutionalTeachers: totalInstitutionalTeachers,
      publicInstructors: totalPublicInstructors,
      totalCourses,
      publishedCourses,
      pendingCourses,
      totalRevenue: revenueAgg._sum.amount || 0,
      activeSubscriptions,
    },
    recentRegistrations: {
      users: recentUsers,
      institutions: recentInstitutions,
    },
    pendingInstitutions,
    recentTransactions,
  };
}
