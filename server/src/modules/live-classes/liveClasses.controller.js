import crypto from "crypto";
import { prisma } from "../../config/database.js";

function getUserId(req) {
  return req.user?.userId || req.user?.id || req.user?.sub;
}

function getErrorMessage(error) {
  console.error("Live Classes Error:", error);
  return error.message || "Something went wrong.";
}

async function getTeacherProfile(req) {
  const userId = getUserId(req);

  if (!userId) {
    throw new Error("Invalid authentication token.");
  }

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
  });

  if (!teacher) {
    throw new Error("Teacher profile not found.");
  }

  return teacher;
}

async function getStudentProfile(req) {
  const userId = getUserId(req);

  if (!userId) {
    throw new Error("Invalid authentication token.");
  }

  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    include: {
      user: true,
    },
  });

  if (!student) {
    throw new Error("Student profile not found.");
  }

  return student;
}

function getTeachingDetails(teaching) {
  return {
    teachingId: teaching.id,
    subject: teaching.subject?.name,
    subjectCode: teaching.subject?.code,
    section: teaching.section?.name,
    sectionId: teaching.sectionId,
    className: teaching.section?.classLevel?.name,
  };
}

// --------------------------------------------------
// TEACHER: LIST LIVE CLASSES
// --------------------------------------------------

export async function teacherListLiveClasses(req, res) {
  try {
    const teacher = await getTeacherProfile(req);

    const classes = await prisma.liveClass.findMany({
      where: {
        teaching: {
          teacherId: teacher.id,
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
            participants: true,
          },
        },
      },
      orderBy: {
        scheduledAt: "desc",
      },
    });

    res.json(
      classes.map((item) => ({
        ...item,
        ...getTeachingDetails(item.teaching),
        participantCount: item._count.participants,
      }))
    );
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// TEACHER: CREATE LIVE CLASS
// --------------------------------------------------

export async function teacherCreateLiveClass(req, res) {
  try {
    const teacher = await getTeacherProfile(req);

    const {
      title,
      description,
      scheduledAt,
      durationMinutes,
      teachingId,
    } = req.body;

    if (!title?.trim() || !scheduledAt || !teachingId) {
      return res.status(400).json({
        message: "Title, schedule and assigned class are required.",
      });
    }

    const date = new Date(scheduledAt);
    const duration = Number(durationMinutes || 60);

    if (Number.isNaN(date.getTime()) || date <= new Date()) {
      return res.status(400).json({
        message: "Please select a valid future date and time.",
      });
    }

    if (!Number.isInteger(duration) || duration < 10 || duration > 240) {
      return res.status(400).json({
        message: "Duration must be between 10 and 240 minutes.",
      });
    }

    const teaching = await prisma.teacherSubject.findFirst({
      where: {
        id: teachingId,
        teacherId: teacher.id,
      },
    });

    if (!teaching) {
      return res.status(403).json({
        message: "You cannot schedule a class for this assignment.",
      });
    }

    const liveClass = await prisma.liveClass.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        scheduledAt: date,
        durationMinutes: duration,
        teachingId,
        roomName: `unified-${crypto.randomUUID().replaceAll("-", "")}`,
      },
    });

    res.status(201).json({
      message: "Live class scheduled successfully.",
      liveClass,
    });
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// TEACHER: START LIVE CLASS
// --------------------------------------------------

export async function teacherStartLiveClass(req, res) {
  try {
    const teacher = await getTeacherProfile(req);

    const liveClass = await prisma.liveClass.findFirst({
      where: {
        id: req.params.id,
        teaching: {
          teacherId: teacher.id,
        },
      },
    });

    if (!liveClass) {
      return res.status(404).json({
        message: "Live class not found.",
      });
    }

    if (liveClass.status !== "SCHEDULED") {
      return res.status(400).json({
        message: "This class cannot be started.",
      });
    }

    const updated = await prisma.liveClass.update({
      where: { id: liveClass.id },
      data: {
        status: "LIVE",
        startedAt: new Date(),
      },
    });

    res.json({
      message: "Live class started.",
      liveClass: updated,
    });
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// TEACHER: END LIVE CLASS
// --------------------------------------------------

export async function teacherEndLiveClass(req, res) {
  try {
    const teacher = await getTeacherProfile(req);
    const now = new Date();

    const liveClass = await prisma.liveClass.findFirst({
      where: {
        id: req.params.id,
        teaching: {
          teacherId: teacher.id,
        },
      },
    });

    if (!liveClass) {
      return res.status(404).json({
        message: "Live class not found.",
      });
    }

    if (liveClass.status !== "LIVE") {
      return res.status(400).json({
        message: "This class is not currently live.",
      });
    }

    await prisma.$transaction(async (tx) => {
      const participants = await tx.liveClassParticipant.findMany({
        where: {
          liveClassId: liveClass.id,
          currentlyJoined: true,
        },
      });

      for (const participant of participants) {
        const seconds = Math.max(
          0,
          Math.floor(
            (now.getTime() - participant.lastJoinedAt.getTime()) / 1000
          )
        );

        await tx.liveClassParticipant.update({
          where: { id: participant.id },
          data: {
            totalDurationSeconds:
              participant.totalDurationSeconds + seconds,
            lastLeftAt: now,
            currentlyJoined: false,
          },
        });
      }

      await tx.liveClass.update({
        where: { id: liveClass.id },
        data: {
          status: "COMPLETED",
          endedAt: now,
        },
      });
    });

    res.json({
      message: "Live class ended successfully.",
    });
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// TEACHER: GET CLASSROOM DETAILS
// --------------------------------------------------

export async function teacherGetLiveRoom(req, res) {
  try {
    const teacher = await getTeacherProfile(req);

    const liveClass = await prisma.liveClass.findFirst({
      where: {
        id: req.params.id,
        teaching: {
          teacherId: teacher.id,
        },
        status: "LIVE",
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
      },
    });

    if (!liveClass) {
      return res.status(404).json({
        message: "Live classroom is not available.",
      });
    }

    res.json({
      id: liveClass.id,
      title: liveClass.title,
      roomName: liveClass.roomName,
      displayName: teacher ? req.user.name || "Teacher" : "Teacher",
      role: "TEACHER",
      ...getTeachingDetails(liveClass.teaching),
    });
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// TEACHER: PARTICIPATION REPORT
// --------------------------------------------------

export async function teacherGetParticipants(req, res) {
  try {
    const teacher = await getTeacherProfile(req);

    const liveClass = await prisma.liveClass.findFirst({
      where: {
        id: req.params.id,
        teaching: {
          teacherId: teacher.id,
        },
      },
    });

    if (!liveClass) {
      return res.status(404).json({
        message: "Live class not found.",
      });
    }

    const participants = await prisma.liveClassParticipant.findMany({
      where: {
        liveClassId: liveClass.id,
      },
      include: {
        student: {
          include: {
            user: true,
          },
        },
      },
      orderBy: {
        firstJoinedAt: "asc",
      },
    });

    const now = new Date();

    res.json({
      liveClass,
      participants: participants.map((item) => {
        const currentSeconds = item.currentlyJoined
          ? Math.max(
              0,
              Math.floor(
                (now.getTime() - item.lastJoinedAt.getTime()) / 1000
              )
            )
          : 0;

        return {
          id: item.id,
          name: item.student.user.name ||
            `${item.student.user.firstName} ${item.student.user.lastName}`,
          rollNumber: item.student.rollNumber,
          email: item.student.user.email,
          firstJoinedAt: item.firstJoinedAt,
          lastJoinedAt: item.lastJoinedAt,
          lastLeftAt: item.lastLeftAt,
          currentlyJoined: item.currentlyJoined,
          totalDurationSeconds:
            item.totalDurationSeconds + currentSeconds,
        };
      }),
    });
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// STUDENT: LIST SECTION LIVE CLASSES
// --------------------------------------------------

export async function studentListLiveClasses(req, res) {
  try {
    const student = await getStudentProfile(req);

    if (!student.sectionId) {
      return res.json([]);
    }

    const classes = await prisma.liveClass.findMany({
      where: {
        teaching: {
          sectionId: student.sectionId,
          teacher: {
            institutionId: student.institutionId,
          },
        },
        status: {
          in: ["SCHEDULED", "LIVE", "COMPLETED"],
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
            teacher: {
              include: {
                user: true,
              },
            },
          },
        },
      },
      orderBy: {
        scheduledAt: "desc",
      },
    });

    res.json(
      classes.map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        scheduledAt: item.scheduledAt,
        durationMinutes: item.durationMinutes,
        status: item.status,
        startedAt: item.startedAt,
        endedAt: item.endedAt,
        subject: item.teaching.subject.name,
        section: item.teaching.section.name,
        className: item.teaching.section.classLevel.name,
        teacher:
          item.teaching.teacher.user.name ||
          `${item.teaching.teacher.user.firstName} ${item.teaching.teacher.user.lastName}`,
      }))
    );
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// STUDENT: GET CLASSROOM DETAILS
// --------------------------------------------------

export async function studentGetLiveRoom(req, res) {
  try {
    const student = await getStudentProfile(req);

    const liveClass = await prisma.liveClass.findFirst({
      where: {
        id: req.params.id,
        status: "LIVE",
        teaching: {
          sectionId: student.sectionId || "",
          teacher: {
            institutionId: student.institutionId,
          },
        },
      },
      include: {
        teaching: {
          include: {
            subject: true,
            teacher: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });

    if (!liveClass) {
      return res.status(404).json({
        message: "This live classroom is not available for your section.",
      });
    }

    res.json({
      id: liveClass.id,
      title: liveClass.title,
      roomName: liveClass.roomName,
      displayName:
        student.user.name ||
        `${student.user.firstName} ${student.user.lastName}`,
      subject: liveClass.teaching.subject.name,
      role: "STUDENT",
    });
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// STUDENT: JOIN LIVE CLASS
// --------------------------------------------------

export async function studentJoinLiveClass(req, res) {
  try {
    const student = await getStudentProfile(req);

    const liveClass = await prisma.liveClass.findFirst({
      where: {
        id: req.params.id,
        status: "LIVE",
        teaching: {
          sectionId: student.sectionId || "",
          teacher: {
            institutionId: student.institutionId,
          },
        },
      },
    });

    if (!liveClass) {
      return res.status(403).json({
        message: "You cannot join this live class.",
      });
    }

    const now = new Date();

    const existing = await prisma.liveClassParticipant.findUnique({
      where: {
        liveClassId_studentId: {
          liveClassId: liveClass.id,
          studentId: student.id,
        },
      },
    });

    if (existing?.currentlyJoined) {
      return res.json({
        message: "You are already marked as joined.",
      });
    }

    if (existing) {
      await prisma.liveClassParticipant.update({
        where: { id: existing.id },
        data: {
          lastJoinedAt: now,
          currentlyJoined: true,
        },
      });
    } else {
      await prisma.liveClassParticipant.create({
        data: {
          liveClassId: liveClass.id,
          studentId: student.id,
          firstJoinedAt: now,
          lastJoinedAt: now,
          currentlyJoined: true,
        },
      });
    }

    res.json({
      message: "You joined the live class.",
    });
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}

// --------------------------------------------------
// STUDENT: LEAVE LIVE CLASS
// --------------------------------------------------

export async function studentLeaveLiveClass(req, res) {
  try {
    const student = await getStudentProfile(req);

    const participant = await prisma.liveClassParticipant.findUnique({
      where: {
        liveClassId_studentId: {
          liveClassId: req.params.id,
          studentId: student.id,
        },
      },
    });

    if (!participant || !participant.currentlyJoined) {
      return res.json({
        message: "Participation already closed.",
      });
    }

    const now = new Date();

    const seconds = Math.max(
      0,
      Math.floor(
        (now.getTime() - participant.lastJoinedAt.getTime()) / 1000
      )
    );

    await prisma.liveClassParticipant.update({
      where: { id: participant.id },
      data: {
        totalDurationSeconds:
          participant.totalDurationSeconds + seconds,
        lastLeftAt: now,
        currentlyJoined: false,
      },
    });

    res.json({
      message: "You left the live class.",
    });
  } catch (error) {
    res.status(400).json({
      message: getErrorMessage(error),
    });
  }
}