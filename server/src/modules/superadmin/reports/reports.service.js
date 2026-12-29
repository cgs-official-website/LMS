import { prisma } from "../../../config/database.js";
import { parseDateRange, toCsv } from "../superadmin.utils.js";

const monthKey = (d) => {
  const dt = new Date(d);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
};

export async function getInstitutionReports(query = {}) {
  const createdAt = parseDateRange(query.from, query.to, "date");
  const where = query.institutionId ? { id: String(query.institutionId) } : {};

  const institutions = await prisma.institution.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { students: true, teachers: true, courses: true, admins: true },
      },
      subscriptions: {
        take: 1,
        orderBy: { expiryDate: "desc" },
        include: { plan: { select: { name: true, price: true } } },
      },
      payments: {
        where: {
          status: "SUCCESSFUL",
          type: { in: ["INSTITUTION_SUBSCRIPTION", "COURSE_PURCHASE"] },
          ...(createdAt ? { createdAt } : {}),
        },
        select: { amount: true },
      },
    },
  });

  return institutions.map((inst) => ({
    id: inst.id,
    name: inst.name,
    code: inst.code,
    type: inst.type,
    status: inst.status,
    students: inst._count.students,
    teachers: inst._count.teachers,
    courses: inst._count.courses,
    admins: inst._count.admins,
    currentPlan: inst.subscriptions[0]?.plan?.name || null,
    subscriptionStatus: inst.subscriptions[0]?.status || null,
    revenue: inst.payments.reduce((sum, p) => sum + p.amount, 0),
    createdAt: inst.createdAt,
  }));
}

export async function getUserRegistrationReports(query = {}) {
  const createdAt = parseDateRange(query.from, query.to, "date");
  const where = {
    ...(createdAt ? { createdAt } : {}),
    ...(query.institutionId
      ? {
          OR: [
            { institutionAdminProfile: { institutionId: String(query.institutionId) } },
            { teacherProfile: { institutionId: String(query.institutionId) } },
            { studentProfile: { institutionId: String(query.institutionId) } },
          ],
        }
      : {}),
  };

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "asc" },
    select: { id: true, role: true, createdAt: true, status: true },
  });

  const byMonth = new Map();
  const byRole = {};

  for (const u of users) {
    byRole[u.role] = (byRole[u.role] || 0) + 1;
    const m = monthKey(u.createdAt);
    const cur = byMonth.get(m) || { month: m, total: 0, students: 0, instructors: 0 };
    cur.total += 1;
    if (u.role === "STUDENT" || u.role === "INDIVIDUAL_LEARNER") cur.students += 1;
    if (u.role === "TEACHER" || u.role === "INSTRUCTOR") cur.instructors += 1;
    byMonth.set(m, cur);
  }

  return {
    totalRegistrations: users.length,
    byRole,
    monthlyTrend: [...byMonth.values()],
  };
}

export async function getCourseReports(query = {}) {
  const createdAt = parseDateRange(query.from, query.to, "date");
  const where = {
    ...(createdAt ? { createdAt } : {}),
    ...(query.institutionId ? { institutionId: String(query.institutionId) } : {}),
  };

  const courses = await prisma.course.findMany({
    where,
    include: {
      category: { select: { name: true } },
      _count: { select: { enrollments: true } },
    },
  });

  const byType = { FREE: 0, PAID: 0 };
  const byStatus = {};
  const categoryMap = new Map();

  for (const c of courses) {
    byType[c.type] = (byType[c.type] || 0) + 1;
    byStatus[c.status] = (byStatus[c.status] || 0) + 1;
    const cat = c.category?.name || "Uncategorized";
    const cur = categoryMap.get(cat) || { category: cat, courses: 0, paid: 0, free: 0, enrollments: 0 };
    cur.courses += 1;
    if (c.type === "PAID") cur.paid += 1;
    else cur.free += 1;
    cur.enrollments += c._count.enrollments;
    categoryMap.set(cat, cur);
  }

  return {
    totalCourses: courses.length,
    totalEnrollments: courses.reduce((s, c) => s + c._count.enrollments, 0),
    byType,
    byStatus,
    byCategory: [...categoryMap.values()],
  };
}

export async function getRevenueAndTransactionReports(query = {}) {
  const createdAt = parseDateRange(query.from, query.to, "date");
  const where = {
    ...(createdAt ? { createdAt } : {}),
    ...(query.institutionId ? { institutionId: String(query.institutionId) } : {}),
  };

  const transactions = await prisma.paymentTransaction.findMany({
    where,
    orderBy: { createdAt: "asc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      institution: { select: { id: true, name: true } },
      course: { select: { id: true, title: true } },
    },
  });

  const monthlyMap = new Map();
  const byStatus = {};
  const byType = {};
  let totalRevenue = 0;

  for (const t of transactions) {
    byStatus[t.status] = byStatus[t.status] || { count: 0, amount: 0 };
    byStatus[t.status].count += 1;
    byStatus[t.status].amount += t.amount;

    byType[t.type] = byType[t.type] || { count: 0, amount: 0 };
    byType[t.type].count += 1;
    byType[t.type].amount += t.amount;

    if (t.status === "SUCCESSFUL" && t.type !== "INSTRUCTOR_PAYOUT") {
      totalRevenue += t.amount;
      const m = monthKey(t.createdAt);
      const cur = monthlyMap.get(m) || { month: m, revenue: 0, transactions: 0 };
      cur.revenue += t.amount;
      cur.transactions += 1;
      monthlyMap.set(m, cur);
    }
  }

  return {
    totalRevenue,
    totalTransactions: transactions.length,
    byStatus,
    byType,
    monthlyRevenue: [...monthlyMap.values()],
    recentTransactions: transactions.slice(-20).reverse(),
  };
}

export async function getSubscriptionReports(query = {}) {
  const createdAt = parseDateRange(query.from, query.to, "date");
  const where = {
    ...(createdAt ? { createdAt } : {}),
    ...(query.institutionId ? { institutionId: String(query.institutionId) } : {}),
  };

  const subs = await prisma.institutionSubscription.findMany({
    where,
    include: {
      plan: { select: { name: true, price: true } },
      institution: { select: { id: true, name: true, code: true } },
    },
  });

  const byStatus = {};
  const byPlan = {};

  for (const s of subs) {
    byStatus[s.status] = (byStatus[s.status] || 0) + 1;
    const planName = s.plan?.name || "Unknown";
    byPlan[planName] = (byPlan[planName] || 0) + 1;
  }

  return {
    totalSubscriptions: subs.length,
    byStatus,
    byPlan,
    subscriptions: subs,
  };
}

export async function getOverviewReport(query = {}) {
  const enrolledAt = parseDateRange(query.from, query.to, "date");
  const enrollmentWhere = {
    ...(enrolledAt ? { enrolledAt } : {}),
    ...(query.institutionId ? { course: { institutionId: String(query.institutionId) } } : {}),
  };

  const [institutions, users, courses, revenue, subscriptions, recentEnrollments] = await Promise.all([
    getInstitutionReports(query),
    getUserRegistrationReports(query),
    getCourseReports(query),
    getRevenueAndTransactionReports(query),
    getSubscriptionReports(query),
    prisma.courseEnrollment.findMany({
      where: enrollmentWhere,
      take: 15,
      orderBy: { enrolledAt: "desc" },
      include: {
        student: { select: { id: true, name: true, email: true } },
        course: {
          select: {
            id: true,
            title: true,
            type: true,
            price: true,
            institution: { select: { id: true, name: true } },
          },
        },
      },
    }),
  ]);

  return {
    summary: {
      totalUsers: users.totalRegistrations,
      totalInstitutions: institutions.length,
      totalCourses: courses.totalCourses,
      totalEnrollments: courses.totalEnrollments,
      totalRevenue: revenue.totalRevenue,
      activeSubscriptions: subscriptions.byStatus.ACTIVE || 0,
    },
    institutions,
    users,
    courses,
    revenue,
    subscriptions,
    recentEnrollments,
  };
}

export async function exportReportCsv(query = {}) {
  const institutions = await getInstitutionReports(query);
  return toCsv(
    ["Institution", "Code", "Type", "Status", "Students", "Teachers", "Courses", "Plan", "Revenue (INR)"],
    institutions.map((i) => [
      i.name,
      i.code,
      i.type,
      i.status,
      i.students,
      i.teachers,
      i.courses,
      i.currentPlan || "None",
      i.revenue,
    ])
  );
}
