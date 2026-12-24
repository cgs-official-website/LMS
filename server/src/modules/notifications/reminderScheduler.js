import cron from "node-cron";
import { prisma } from "../../config/database.js";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

let schedulerRunning = false;
let schedulerStarted = false;

function getReminderWindow(offset) {
  const now = new Date();
  const target = now.getTime() + offset;

  return {
    gte: new Date(target - 90 * 1000),
    lte: new Date(target + 90 * 1000),
  };
}

async function createStudentNotifications(
  students,
  {
    title,
    message,
    type = "GENERAL",
    actionUrl,
    dedupePrefix,
  }
) {
  if (!students?.length) return;

  const notifications = students.map((student) => ({
    recipientId: student.userId,
    title,
    message,
    type,
    actionUrl,
    dedupeKey: `${dedupePrefix}:${student.id}`,
  }));

  await prisma.notification.createMany({
    data: notifications,
    skipDuplicates: true,
  });
}

// --------------------------------------------------
// LIVE CLASS REMINDERS
// --------------------------------------------------

async function processLiveClassReminders(offset, label) {
  const classes = await prisma.liveClass.findMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: getReminderWindow(offset),
    },
    include: {
      teaching: {
        include: {
          subject: true,
          section: {
            include: {
              students: {
                select: {
                  id: true,
                  userId: true,
                },
              },
            },
          },
        },
      },
    },
  });

  for (const liveClass of classes) {
    await createStudentNotifications(
      liveClass.teaching.section.students,
      {
        title: "Upcoming live class",
        message:
          `"${liveClass.title}" for ` +
          `${liveClass.teaching.subject.name} starts ${label}.`,
        type: "CLASS_REMINDER",
        actionUrl: "/student/live-classes",
        dedupePrefix: `live-class:${liveClass.id}:${label}`,
      }
    );
  }
}

// --------------------------------------------------
// ASSIGNMENT DEADLINE REMINDERS
// --------------------------------------------------

async function processAssignmentReminders(offset, label) {
  const assignments = await prisma.assignment.findMany({
    where: {
      dueDate: getReminderWindow(offset),
    },
    include: {
      teaching: {
        include: {
          subject: true,
          section: {
            include: {
              students: {
                select: {
                  id: true,
                  userId: true,
                },
              },
            },
          },
        },
      },
      submissions: {
        select: {
          studentId: true,
        },
      },
    },
  });

  for (const assignment of assignments) {
    const submittedIds = new Set(
      assignment.submissions.map((item) => item.studentId)
    );

    const pendingStudents =
      assignment.teaching.section.students.filter(
        (student) => !submittedIds.has(student.id)
      );

    await createStudentNotifications(pendingStudents, {
      title: "Assignment deadline reminder",
      message:
        `"${assignment.title}" for ` +
        `${assignment.teaching.subject.name} is due ${label}. ` +
        "Submit your work before the deadline.",
      type: "ASSIGNMENT_DEADLINE",
      actionUrl: "/student/assignments",
      dedupePrefix: `assignment:${assignment.id}:${label}`,
    });
  }
}

// --------------------------------------------------
// ASSESSMENT DEADLINE REMINDERS
// --------------------------------------------------

async function processAssessmentReminders(offset, label) {
  const assessments = await prisma.assessment.findMany({
    where: {
      status: "PUBLISHED",
      dueDate: getReminderWindow(offset),
    },
    include: {
      teaching: {
        include: {
          subject: true,
          section: {
            include: {
              students: {
                select: {
                  id: true,
                  userId: true,
                },
              },
            },
          },
        },
      },
      attempts: {
        where: {
          submittedAt: {
            not: null,
          },
        },
        select: {
          studentId: true,
        },
      },
    },
  });

  for (const assessment of assessments) {
    const submittedIds = new Set(
      assessment.attempts.map((attempt) => attempt.studentId)
    );

    const pendingStudents =
      assessment.teaching.section.students.filter(
        (student) => !submittedIds.has(student.id)
      );

    await createStudentNotifications(pendingStudents, {
      title: "Assessment reminder",
      message:
        `"${assessment.title}" for ` +
        `${assessment.teaching.subject.name} is due ${label}.`,
      type: "GENERAL",
      actionUrl: "/student/assessments",
      dedupePrefix: `assessment:${assessment.id}:${label}`,
    });
  }
}

// --------------------------------------------------
// MISSED ASSIGNMENTS
// --------------------------------------------------

async function processMissedAssignments() {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * HOUR);

  const assignments = await prisma.assignment.findMany({
    where: {
      dueDate: {
        gte: yesterday,
        lt: now,
      },
    },
    include: {
      teaching: {
        include: {
          subject: true,
          section: {
            include: {
              students: {
                select: {
                  id: true,
                  userId: true,
                },
              },
            },
          },
        },
      },
      submissions: {
        select: {
          studentId: true,
        },
      },
    },
  });

  for (const assignment of assignments) {
    const submittedIds = new Set(
      assignment.submissions.map((item) => item.studentId)
    );

    const missedStudents =
      assignment.teaching.section.students.filter(
        (student) => !submittedIds.has(student.id)
      );

    await createStudentNotifications(missedStudents, {
      title: "Assignment deadline missed",
      message:
        `The deadline for "${assignment.title}" has passed. ` +
        "Please check the assignment details.",
      type: "GENERAL",
      actionUrl: "/student/assignments",
      dedupePrefix: `assignment-missed:${assignment.id}`,
    });
  }
}

// --------------------------------------------------
// MISSED ASSESSMENTS
// --------------------------------------------------

async function processMissedAssessments() {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * HOUR);

  const assessments = await prisma.assessment.findMany({
    where: {
      status: "PUBLISHED",
      dueDate: {
        gte: yesterday,
        lt: now,
      },
    },
    include: {
      teaching: {
        include: {
          subject: true,
          section: {
            include: {
              students: {
                select: {
                  id: true,
                  userId: true,
                },
              },
            },
          },
        },
      },
      attempts: {
        where: {
          submittedAt: {
            not: null,
          },
        },
        select: {
          studentId: true,
        },
      },
    },
  });

  for (const assessment of assessments) {
    const submittedIds = new Set(
      assessment.attempts.map((attempt) => attempt.studentId)
    );

    const missedStudents =
      assessment.teaching.section.students.filter(
        (student) => !submittedIds.has(student.id)
      );

    await createStudentNotifications(missedStudents, {
      title: "Assessment deadline missed",
      message:
        `The deadline for "${assessment.title}" has passed. ` +
        "Check your assessment page for details.",
      type: "GENERAL",
      actionUrl: "/student/assessments",
      dedupePrefix: `assessment-missed:${assessment.id}`,
    });
  }
}

// --------------------------------------------------
// AUTOMATIC REVISION REMINDERS
// --------------------------------------------------

async function processRevisionReminders() {
  const tasks = await prisma.revisionTask.findMany({
    where: {
      status: "PENDING",
      dueAt: {
        lte: new Date(),
      },
      notifiedAt: null,
    },
    include: {
      student: {
        select: {
          userId: true,
        },
      },
      lesson: {
        select: {
          title: true,
        },
      },
    },
  });

  if (!tasks.length) return;

  await prisma.notification.createMany({
    data: tasks.map((task) => ({
      recipientId: task.student.userId,
      title: "Revision reminder",
      message:
        `It's time to revise "${task.lesson.title}". ` +
        "Complete your short revision quiz.",
      type: "REVISION_REMINDER",
      actionUrl: "/student/revisions",
      dedupeKey: `revision:${task.id}`,
    })),
    skipDuplicates: true,
  });

  await prisma.revisionTask.updateMany({
    where: {
      id: {
        in: tasks.map((task) => task.id),
      },
    },
    data: {
      notifiedAt: new Date(),
    },
  });
}

// --------------------------------------------------
// MAIN SCHEDULER
// --------------------------------------------------

export async function runReminderChecks() {
  if (schedulerRunning) return;

  schedulerRunning = true;

  try {
    // Live class reminders
    await processLiveClassReminders(24 * HOUR, "in 24 hours");
    await processLiveClassReminders(HOUR, "in 1 hour");

    // Assignment reminders
    await processAssignmentReminders(24 * HOUR, "in 24 hours");
    await processAssignmentReminders(HOUR, "in 1 hour");

    // Assessment reminders
    await processAssessmentReminders(24 * HOUR, "in 24 hours");
    await processAssessmentReminders(HOUR, "in 1 hour");

    // Missed activities
    await processMissedAssignments();
    await processMissedAssessments();

    // Revision tasks
    await processRevisionReminders();

  } catch (error) {
    console.error(
      "Smart notification scheduler error:",
      error
    );
  } finally {
    schedulerRunning = false;
  }
}

export function startReminderScheduler() {
  if (schedulerStarted) return;

  schedulerStarted = true;

  console.log("Smart notification scheduler started.");

  // Run once when the server starts.
  runReminderChecks();

  // Then check every minute.
  cron.schedule("* * * * *", () => {
    runReminderChecks();
  });
}