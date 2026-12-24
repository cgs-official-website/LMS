import { prisma } from "../../config/database.js";

// =============================================
// COMMON HELPERS
// =============================================

function notFound(message) {
  return Object.assign(new Error(message), { status: 404 });
}

async function getTeacherRecord(userId) {
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      institution: {
        select: {
          id: true,
          name: true,
        },
      },
      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!profile) {
    throw notFound("Teacher profile not found");
  }

  return profile;
}

async function getAssignments(teacherId) {
  return prisma.teacherSubject.findMany({
    where: { teacherId },
    include: {
      subject: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      section: {
        include: {
          classLevel: {
            select: {
              name: true,
            },
          },
          _count: {
            select: {
              students: true,
            },
          },
        },
      },
    },
    orderBy: [
      {
        section: {
          classLevel: {
            name: "asc",
          },
        },
      },
      {
        subject: {
          name: "asc",
        },
      },
    ],
  });
}

// =============================================
// TEACHER DASHBOARD
// =============================================

export async function getDashboard(userId) {
  const profile = await getTeacherRecord(userId);
  const assignments = await getAssignments(profile.id);

  const teachingIds = assignments.map((item) => item.id);

  const sectionIds = [
    ...new Set(assignments.map((item) => item.sectionId)),
  ];

  const [
    studentCount,
    assignmentRecords,
    assessments,
    assessmentAttempts,
    attendanceRecords,
    remedialCount,
    lessonCount,
  ] = await Promise.all([
    // Total students assigned to this teacher's sections
    sectionIds.length > 0
      ? prisma.studentProfile.count({
          where: {
            institutionId: profile.institutionId,
            sectionId: {
              in: sectionIds,
            },
          },
        })
      : Promise.resolve(0),

    // Assignments and submissions
    prisma.assignment.findMany({
      where: {
        teachingId: {
          in: teachingIds,
        },
      },
      include: {
        teaching: {
          include: {
            subject: true,
            section: {
              include: {
                classLevel: true,
              },
            },
          },
        },
        submissions: {
          select: {
            id: true,
            marksAwarded: true,
            gradedAt: true,
            submittedAt: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    }),

    // Assessments
    prisma.assessment.findMany({
      where: {
        teachingId: {
          in: teachingIds,
        },
      },
      include: {
        teaching: {
          include: {
            subject: true,
            section: {
              include: {
                classLevel: true,
              },
            },
          },
        },
        _count: {
          select: {
            attempts: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    }),

    // Submitted and graded assessment attempts
    prisma.assessmentAttempt.findMany({
      where: {
        assessment: {
          teachingId: {
            in: teachingIds,
          },
        },
        status: {
          in: ["SUBMITTED", "GRADED"],
        },
      },
      select: {
        id: true,
        marksAwarded: true,
        totalMarks: true,
        status: true,
        submittedAt: true,
        assessment: {
          select: {
            title: true,
            totalMarks: true,
          },
        },
      },
    }),

    // Attendance records
    prisma.attendance.findMany({
      where: {
        teachingId: {
          in: teachingIds,
        },
      },
      select: {
        present: true,
      },
    }),

    // Incomplete remedial tasks
    prisma.remedialTask.count({
      where: {
        teachingId: {
          in: teachingIds,
        },
        completed: false,
      },
    }),

    // Total lessons
    prisma.lesson.count({
      where: {
        teachingId: {
          in: teachingIds,
        },
      },
    }),
  ]);

  // =============================================
  // ASSIGNMENT STATISTICS
  // =============================================

  const totalSubmissions = assignmentRecords.reduce(
    (sum, assignment) =>
      sum + assignment.submissions.length,
    0
  );

  const pendingEvaluations = assignmentRecords.reduce(
    (sum, assignment) =>
      sum +
      assignment.submissions.filter(
        (submission) => submission.gradedAt === null
      ).length,
    0
  );

  // Convert assignment marks into percentages
  const gradedSubmissions = assignmentRecords.flatMap(
    (assignment) =>
      assignment.submissions
        .filter(
          (submission) =>
            submission.marksAwarded !== null &&
            assignment.maxMarks > 0
        )
        .map((submission) => ({
          percentage:
            (submission.marksAwarded / assignment.maxMarks) * 100,
        }))
  );

  const assignmentAverage =
    gradedSubmissions.length > 0
      ? gradedSubmissions.reduce(
          (sum, item) => sum + item.percentage,
          0
        ) / gradedSubmissions.length
      : null;

  // =============================================
  // ASSESSMENT STATISTICS
  // =============================================

  const validAttempts = assessmentAttempts.filter(
    (attempt) => attempt.totalMarks > 0
  );

  const assessmentAverage =
    validAttempts.length > 0
      ? validAttempts.reduce(
          (sum, attempt) =>
            sum +
            (attempt.marksAwarded / attempt.totalMarks) * 100,
          0
        ) / validAttempts.length
      : null;

  // =============================================
  // OVERALL PERFORMANCE
  // =============================================

  let overallPerformance = null;

  if (
    assignmentAverage !== null &&
    assessmentAverage !== null
  ) {
    overallPerformance =
      (assignmentAverage + assessmentAverage) / 2;
  } else if (assignmentAverage !== null) {
    overallPerformance = assignmentAverage;
  } else if (assessmentAverage !== null) {
    overallPerformance = assessmentAverage;
  }

  // =============================================
  // ATTENDANCE STATISTICS
  // =============================================

  const presentCount = attendanceRecords.filter(
    (item) => item.present
  ).length;

  const attendancePercentage =
    attendanceRecords.length > 0
      ? Math.round(
          (presentCount / attendanceRecords.length) * 100
        )
      : null;

  // =============================================
  // UPCOMING ASSIGNMENTS
  // =============================================

  const now = new Date();

  const upcomingAssignments = assignmentRecords
    .filter(
      (item) =>
        item.dueDate &&
        new Date(item.dueDate) >= now
    )
    .sort(
      (a, b) =>
        new Date(a.dueDate) - new Date(b.dueDate)
    )
    .slice(0, 5)
    .map((item) => ({
      id: item.id,
      title: item.title,
      dueDate: item.dueDate,
      subject: item.teaching.subject.name,
      section: item.teaching.section.name,
      className: item.teaching.section.classLevel.name,
      submissionCount: item.submissions.length,
      pendingCount: item.submissions.filter(
        (submission) => submission.gradedAt === null
      ).length,
    }));

  // =============================================
  // ASSESSMENT OVERVIEW
  // =============================================

  const assessmentOverview = assessments
    .slice(0, 5)
    .map((item) => ({
      id: item.id,
      title: item.title,
      subject: item.teaching.subject.name,
      section: item.teaching.section.name,
      className: item.teaching.section.classLevel.name,
      status: item.status,
      attempts: item._count.attempts,
      totalMarks: item.totalMarks,
      dueDate: item.dueDate,
    }));

  // =============================================
  // RECENT ACTIVITIES
  // =============================================

  const recentActivities = [
    ...assignmentRecords.slice(0, 5).map((item) => ({
      id: item.id,
      type: "ASSIGNMENT",
      title: `Created assignment: ${item.title}`,
      date: item.createdAt,
    })),

    ...assessments.slice(0, 5).map((item) => ({
      id: item.id,
      type: "ASSESSMENT",
      title: `Created assessment: ${item.title}`,
      date: item.createdAt,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.date) - new Date(a.date)
    )
    .slice(0, 6);

  // =============================================
  // FINAL DASHBOARD RESPONSE
  // =============================================

  return {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    employeeCode: profile.employeeCode,
    institution: profile.institution.name,
    department: profile.department?.name ?? null,

    studentCount,

    sectionCount: sectionIds.length,

    subjectCount: new Set(
      assignments.map((item) => item.subjectId)
    ).size,

    lessonCount,

    assignmentCount: assignmentRecords.length,

    assessmentCount: assessments.length,

    totalSubmissions,

    pendingEvaluations,

    remedialCount,

    attendancePercentage,

    assignmentAverage:
      assignmentAverage === null
        ? null
        : Number(assignmentAverage.toFixed(1)),

    assessmentAverage:
      assessmentAverage === null
        ? null
        : Number(assessmentAverage.toFixed(1)),

    overallPerformance:
      overallPerformance === null
        ? null
        : Number(overallPerformance.toFixed(1)),

    completedAssessments: validAttempts.length,

    upcomingAssignments,

    assessmentOverview,

    recentActivities,
  };
}

// =============================================
// TEACHER CLASSES
// =============================================

export async function getClasses(userId) {
  const profile = await getTeacherRecord(userId);
  const assignments = await getAssignments(profile.id);

  return assignments.map((item) => ({
  id: item.id,
  teachingId: item.id,
  assignmentId: item.id,

    subjectId: item.subject.id,
    subject: item.subject.name,
    subjectCode: item.subject.code,

    sectionId: item.section.id,
    section: item.section.name,

    className: item.section.classLevel.name,

    studentCount: item.section._count.students,
  }));
}

// =============================================
// TEACHER STUDENTS
// =============================================

export async function getStudents(userId) {
  const profile = await getTeacherRecord(userId);
  const assignments = await getAssignments(profile.id);

  const teachingIds = assignments.map((item) => item.id);

  const sectionIds = [
    ...new Set(assignments.map((item) => item.sectionId)),
  ];

  if (sectionIds.length === 0) {
    return [];
  }

  const students = await prisma.studentProfile.findMany({
    where: {
      institutionId: profile.institutionId,
      sectionId: {
        in: sectionIds,
      },
    },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          isActive: true,
          createdAt: true,
        },
      },

      section: {
        select: {
          id: true,
          name: true,
          classLevel: {
            select: {
              name: true,
            },
          },
        },
      },

      submissions: {
        where: {
          assignment: {
            teachingId: {
              in: teachingIds,
            },
          },
        },
        include: {
          assignment: {
            include: {
              teaching: {
                include: {
                  subject: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: {
          submittedAt: "desc",
        },
      },

      assessmentAttempts: {
        where: {
          assessment: {
            teachingId: {
              in: teachingIds,
            },
          },
        },
        include: {
          assessment: {
            include: {
              teaching: {
                include: {
                  subject: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: {
          startedAt: "desc",
        },
      },

      attendance: {
        where: {
          teachingId: {
            in: teachingIds,
          },
        },
      },

      remedialTasks: {
        where: {
          teachingId: {
            in: teachingIds,
          },
        },
        include: {
          teaching: {
            include: {
              subject: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },

    orderBy: {
      rollNumber: "asc",
    },
  });

  return students.map((student) => {
    // Assignment performance
    const gradedSubmissions = student.submissions.filter(
      (submission) =>
        submission.marksAwarded !== null &&
        submission.assignment.maxMarks > 0
    );

    const assignmentAverage =
      gradedSubmissions.length > 0
        ? gradedSubmissions.reduce(
            (sum, submission) =>
              sum +
              (submission.marksAwarded /
                submission.assignment.maxMarks) *
                100,
            0
          ) / gradedSubmissions.length
        : null;

    // Assessment performance
    const gradedAttempts = student.assessmentAttempts.filter(
      (attempt) =>
        attempt.status === "GRADED" &&
        attempt.totalMarks > 0
    );

    const assessmentAverage =
      gradedAttempts.length > 0
        ? gradedAttempts.reduce(
            (sum, attempt) =>
              sum +
              (attempt.marksAwarded / attempt.totalMarks) * 100,
            0
          ) / gradedAttempts.length
        : null;

    // Overall performance
    let overallAverage = null;

    if (
      assignmentAverage !== null &&
      assessmentAverage !== null
    ) {
      overallAverage =
        (assignmentAverage + assessmentAverage) / 2;
    } else if (assignmentAverage !== null) {
      overallAverage = assignmentAverage;
    } else if (assessmentAverage !== null) {
      overallAverage = assessmentAverage;
    }

    // Attendance
    const presentCount = student.attendance.filter(
      (record) => record.present
    ).length;

    const attendancePercentage =
      student.attendance.length > 0
        ? Math.round(
            (presentCount / student.attendance.length) * 100
          )
        : null;

    // Remedial tasks
    const pendingRemedial = student.remedialTasks.filter(
      (task) => !task.completed
    ).length;

    // Learning status
    let learningStatus = "NOT_ASSESSED";

    if (overallAverage !== null) {
      if (overallAverage >= 75) {
        learningStatus = "GOOD";
      } else if (overallAverage >= 50) {
        learningStatus = "AVERAGE";
      } else {
        learningStatus = "NEEDS_SUPPORT";
      }
    }

    return {
      studentId: student.id,
      userId: student.user.id,

      name: `${student.user.firstName} ${student.user.lastName}`,
      firstName: student.user.firstName,
      lastName: student.user.lastName,

      email: student.user.email,
      isActive: student.user.isActive,

      rollNumber: student.rollNumber,
      admissionDate: student.admissionDate,

      className: student.section?.classLevel?.name ?? "N/A",
      section: student.section?.name ?? "N/A",
      sectionId: student.section?.id ?? null,

      assignmentAverage:
        assignmentAverage === null
          ? null
          : Number(assignmentAverage.toFixed(1)),

      assessmentAverage:
        assessmentAverage === null
          ? null
          : Number(assessmentAverage.toFixed(1)),

      overallAverage:
        overallAverage === null
          ? null
          : Number(overallAverage.toFixed(1)),

      attendancePercentage,

      totalAssignments: student.submissions.length,
      gradedAssignments: gradedSubmissions.length,

      totalAssessments: student.assessmentAttempts.filter(
        (attempt) => attempt.status !== "IN_PROGRESS"
      ).length,

      remedialCount: student.remedialTasks.length,
      pendingRemedial,

      learningStatus,

      // Assignment history
      assignments: student.submissions.map((submission) => ({
        id: submission.id,
        title: submission.assignment.title,
        subject:
          submission.assignment.teaching.subject.name,
        dueDate: submission.assignment.dueDate,
        submittedAt: submission.submittedAt,
        marksAwarded: submission.marksAwarded,
        maxMarks: submission.assignment.maxMarks,
        graded: submission.gradedAt !== null,
      })),

      // Assessment history
      assessments: student.assessmentAttempts.map((attempt) => ({
        id: attempt.id,
        title: attempt.assessment.title,
        subject:
          attempt.assessment.teaching.subject.name,
        totalMarks: attempt.totalMarks,
        marksAwarded: attempt.marksAwarded,
        status: attempt.status,
        submittedAt: attempt.submittedAt,
      })),

      // Attendance history
      attendance: student.attendance,

      // Remedial task history
      remedialTasks: student.remedialTasks.map((task) => ({
        id: task.id,
        task: task.task,
        completed: task.completed,
        createdAt: task.createdAt,
        subject: task.teaching.subject.name,
      })),
    };
  });
}

// =============================================
// TEACHER PROFILE
// =============================================

export async function getProfile(userId) {
  const profile = await getTeacherRecord(userId);

  return {
    firstName: profile.user.firstName,
    lastName: profile.user.lastName,
    email: profile.user.email,

    employeeCode: profile.employeeCode,

    institution: profile.institution.name,

    department: profile.department?.name ?? null,
  };
}

// =============================================
// UPDATE TEACHER PROFILE
// =============================================

export async function updateProfile(
  userId,
  { firstName, lastName }
) {
  const profile = await getTeacherRecord(userId);

  await prisma.user.update({
    where: {
      id: profile.user.id,
    },
    data: {
      firstName,
      lastName,
      name: `${firstName} ${lastName}`,
    },
  });

  return getProfile(userId);
}

// =============================================
// TODAY'S TEACHER SCHEDULE
// =============================================

export async function getTodaySchedule(userId) {
  const profile = await getTeacherRecord(userId);

  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Asia/Kolkata",
  })
    .format(new Date())
    .toUpperCase();

  const schedule = await prisma.timetableEntry.findMany({
    where: {
      dayOfWeek: weekday,
      teaching: {
        teacherId: profile.id,
      },
    },
    include: {
      teaching: {
        include: {
          subject: {
            select: {
              name: true,
              code: true,
            },
          },
          section: {
            include: {
              classLevel: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      startTime: "asc",
    },
  });

  return schedule.map((entry) => ({
    id: entry.id,

    subject: entry.teaching.subject.name,
    subjectCode: entry.teaching.subject.code,

    section: entry.teaching.section.name,
    className: entry.teaching.section.classLevel.name,

    startTime: entry.startTime,
    endTime: entry.endTime,

    room: entry.room,
  }));
}