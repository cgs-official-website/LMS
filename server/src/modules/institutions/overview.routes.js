import { Router } from "express";
import { prisma } from "../../config/database.js";
import { getInstitutionSubscriptionContext } from "../superadmin/plans/subscriptionAccess.service.js";

const router = Router();

router.get("/overview", async (req, res, next) => {
  try {
    const admin = await prisma.institutionAdminProfile.findUnique({
      where: { userId: req.user.id },
      select: { institutionId: true },
    });

    if (!admin) {
      return res.status(404).json({
        message: "Institution admin profile not found",
      });
    }

    const institutionId = admin.institutionId;
    const now = new Date();

    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    start.setMonth(start.getMonth() - 5);

    const months = Array.from({ length: 6 }, (_, i) => {
      const date = new Date(start);
      date.setMonth(start.getMonth() + i);

      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleString("en", { month: "short" }),
      };
    });

    const bucket = (dates) => {
      const counts = Object.fromEntries(
        months.map((month) => [month.key, 0])
      );

      dates.forEach((date) => {
        const key = `${date.getFullYear()}-${date.getMonth()}`;

        if (key in counts) {
          counts[key] += 1;
        }
      });

      return months.map((month) => counts[month.key]);
    };

    const schoolTeaching = {
      teaching: {
        section: {
          classLevel: { institutionId },
        },
      },
    };

    const [
      institution,
      user,
      students,
      teachers,
      departments,
      classes,
      sections,
      subjects,
      lessons,
      assignments,
      assessments,
      academicCourses,
      liveClassCount,
      lessonCompletions,
      lessonProgress,
      attendanceTotal,
      attendancePresent,
      sponsoredEnrollments,
      certificates,
      enrollmentDates,
      assessmentAttempts,
      recentStudents,
      recentLessons,
      recentAssignments,
      upcomingAssignments,
      upcomingLiveClasses,
      requests,
      used,
    ] = await Promise.all([
      prisma.institution.findUnique({
        where: { id: institutionId },
        include: { settings: true },
      }),

      prisma.user.findUnique({
        where: { id: req.user.id },
        select: { name: true },
      }),

      prisma.studentProfile.findMany({
        where: { institutionId },
        select: {
          id: true,
          userId: true,
          sectionId: true,
          admissionDate: true,
          user: {
            select: { isActive: true },
          },
        },
      }),

      prisma.teacherProfile.findMany({
        where: { institutionId },
        select: {
          id: true,
          user: {
            select: { isActive: true },
          },
        },
      }),

      prisma.department.count({
        where: { institutionId },
      }),

      prisma.classLevel.count({
        where: { institutionId },
      }),

      prisma.section.findMany({
        where: {
          classLevel: { institutionId },
        },
        select: {
          id: true,
          classTeacherId: true,
        },
      }),

      prisma.subject.count({
        where: { institutionId },
      }),

      prisma.lesson.count({
        where: schoolTeaching,
      }),

      prisma.assignment.count({
        where: schoolTeaching,
      }),

      prisma.assessment.count({
        where: schoolTeaching,
      }),

      prisma.teacherCourse.count({
        where: {
          teaching: {
            section: {
              classLevel: { institutionId },
            },
          },
        },
      }),

      prisma.liveClass.count({
        where: {
          teaching: {
            section: {
              classLevel: { institutionId },
            },
          },
        },
      }),

      prisma.lessonProgress.findMany({
        where: {
          student: { institutionId },
          completedAt: { gte: start },
        },
        select: { completedAt: true },
      }),

      prisma.lessonProgress.groupBy({
        by: ["studentId"],
        where: {
          student: { institutionId },
        },
        _count: true,
      }),

      prisma.attendance.count({
        where: {
          teaching: {
            section: {
              classLevel: { institutionId },
            },
          },
        },
      }),

      prisma.attendance.count({
        where: {
          present: true,
          teaching: {
            section: {
              classLevel: { institutionId },
            },
          },
        },
      }),

      prisma.publicCourseEnrollment.findMany({
        where: {
          sponsorship: { institutionId },
        },
        select: { enrolledAt: true },
      }),

      prisma.publicCourseCertificate.count({
        where: {
          user: {
            studentProfile: { institutionId },
          },
        },
      }),

      prisma.studentProfile.findMany({
        where: {
          institutionId,
          admissionDate: { gte: start },
        },
        select: { admissionDate: true },
      }),

      prisma.assessmentAttempt.findMany({
        where: {
          student: { institutionId },
          submittedAt: { gte: start },
        },
        select: { submittedAt: true },
      }),

      prisma.studentProfile.findMany({
        where: { institutionId },
        orderBy: { admissionDate: "desc" },
        take: 4,
        include: {
          user: {
            select: { firstName: true, lastName: true },
          },
        },
      }),

      prisma.lesson.findMany({
        where: schoolTeaching,
        orderBy: { createdAt: "desc" },
        take: 4,
        select: { title: true, createdAt: true },
      }),

      prisma.assignment.findMany({
        where: schoolTeaching,
        orderBy: { createdAt: "desc" },
        take: 4,
        select: { title: true, createdAt: true },
      }),

      prisma.assignment.findMany({
        where: {
          ...schoolTeaching,
          dueDate: { gte: now },
        },
        orderBy: { dueDate: "asc" },
        take: 5,
        select: {
          id: true,
          title: true,
          dueDate: true,
          teaching: {
            select: {
              subject: { select: { name: true } },
              section: {
                select: {
                  name: true,
                  classLevel: { select: { name: true } },
                },
              },
            },
          },
        },
      }),

      prisma.liveClass.findMany({
        where: {
          ...schoolTeaching,
          scheduledAt: { gte: now },
          status: "SCHEDULED",
        },
        orderBy: { scheduledAt: "asc" },
        take: 5,
        select: {
          id: true,
          title: true,
          scheduledAt: true,
          teaching: {
            select: {
              subject: { select: { name: true } },
              section: {
                select: {
                  name: true,
                  classLevel: { select: { name: true } },
                },
              },
            },
          },
        },
      }),

      prisma.sponsorshipRequest.findMany({
        where: { institutionId },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),

      prisma.publicCourseEnrollment.groupBy({
        by: ["sponsorshipId"],
        where: {
          sponsorship: { institutionId },
        },
        _count: true,
      }),
    ]);

    // Lesson progress calculation
    const lessonsBySection = {};

    // Count published lessons for each section
    const sectionLessons = await prisma.lesson.findMany({
      where: {
        isPublished: true,
        ...schoolTeaching,
      },
      select: {
        teaching: {
          select: { sectionId: true },
        },
      },
    });

    sectionLessons.forEach((lesson) => {
      const sectionId = lesson.teaching.sectionId;

      lessonsBySection[sectionId] =
        (lessonsBySection[sectionId] || 0) + 1;
    });

    const completedByStudent = Object.fromEntries(
      lessonProgress.map((item) => [
        item.studentId,
        item._count,
      ])
    );

    const split = {
      completed: 0,
      inProgress: 0,
      notStarted: 0,
    };

    students.forEach((student) => {
      const totalLessons =
        lessonsBySection[student.sectionId] || 0;

      if (!totalLessons) return;

      const completed =
        completedByStudent[student.id] || 0;

      if (completed >= totalLessons) {
        split.completed++;
      } else if (completed > 0) {
        split.inProgress++;
      } else {
        split.notStarted++;
      }
    });

    // Institution attention items
    const usedBy = Object.fromEntries(
      used.map((item) => [
        item.sponsorshipId,
        item._count,
      ])
    );

    const insights = [];

    const sectionsWithoutTeacher = sections.filter(
      (section) => !section.classTeacherId
    ).length;

    const studentsWithoutClass = students.filter(
      (student) => !student.sectionId
    ).length;

    const paidRequestsWithoutEnrollment = requests.filter(
      (request) =>
        request.status === "PAID" &&
        !usedBy[request.id]
    ).length;

    const quotedRequests = requests.filter(
      (request) => request.status === "QUOTED"
    ).length;

    if (sectionsWithoutTeacher) {
      insights.push({
        text: `${sectionsWithoutTeacher} section(s) need a class teacher`,
        to: "/institution/setup",
      });
    }

    if (studentsWithoutClass) {
      insights.push({
        text: `${studentsWithoutClass} student(s) are not assigned to a section`,
        to: "/institution/people",
      });
    }

    if (paidRequestsWithoutEnrollment) {
      insights.push({
        text: `${paidRequestsWithoutEnrollment} paid course request(s) have no enrolments yet`,
        to: "/institution/sponsored",
      });
    }

    if (quotedRequests) {
      insights.push({
        text: `${quotedRequests} course request(s) are awaiting payment`,
        to: "/institution/billing",
      });
    }

    // Recent activities
    const activity = [
      ...recentStudents.map((student) => ({
        text: `${student.user.firstName} ${student.user.lastName} joined the institution`,
        at: student.admissionDate,
        type: "student",
      })),

      ...recentLessons.map((lesson) => ({
        text: `Lesson "${lesson.title}" was added`,
        at: lesson.createdAt,
        type: "lesson",
      })),

      ...recentAssignments.map((assignment) => ({
        text: `Assignment "${assignment.title}" was created`,
        at: assignment.createdAt,
        type: "assignment",
      })),

      ...requests.slice(0, 4).map((request) => ({
        text: `Sponsored course request is ${request.status.toLowerCase()}`,
        at: request.createdAt,
        type: "course",
      })),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 7);

    const totalAttendance = attendanceTotal || 0;
    const subscription = await getInstitutionSubscriptionContext(institutionId);

    res.json({
      subscription,
      institution: {
        name: institution?.name || "Institution",
        code: institution?.code || "",
        address: institution?.address || "",
        contactEmail: institution?.contactEmail || "",
        phone: institution?.phone || "",
        logoUrl: institution?.logoUrl || "",
        academicYear:
          institution?.settings?.academicYear || "Not configured",
      },

      adminName: user?.name || "Admin",

      stats: {
        students: students.length,
        activeStudents: students.filter(
          (student) => student.user.isActive
        ).length,
        teachers: teachers.length,
        activeTeachers: teachers.filter(
          (teacher) => teacher.user.isActive
        ).length,
        departments,
        classes,
        sections: sections.length,
        subjects,
        lessons,
        assignments,
        assessments,
        academicCourses,
        liveClasses: liveClassCount,
        sponsoredEnrollments: sponsoredEnrollments.length,
        certificates,
      },

      attendance: {
        total: totalAttendance,
        present: attendancePresent,
        percentage: totalAttendance
          ? Math.round(
              (attendancePresent / totalAttendance) * 100
            )
          : 0,
      },

      chart: {
        labels: months.map((month) => month.label),
        series: [
          {
            name: "New students",
            color: "#86396E",
            values: bucket(
              enrollmentDates.map((item) => item.admissionDate)
            ),
          },
          {
            name: "Lessons completed",
            color: "#1D356D",
            values: bucket(
              lessonCompletions.map((item) => item.completedAt)
            ),
          },
          {
            name: "Assessments submitted",
            color: "#C23E73",
            values: bucket(
              assessmentAttempts.map((item) => item.submittedAt)
            ),
          },
        ],
      },

      split,
      insights,
      activity,

      upcoming: {
        assignments: upcomingAssignments,
        liveClasses: upcomingLiveClasses,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;