import { prisma } from "../../config/database.js";

const httpError = (message, status = 400) =>
  Object.assign(new Error(message), { status });

async function getClass(userId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: {
      id: teachingId,
      teacher: { userId },
    },
    select: {
      id: true,
      sectionId: true,
    },
  });

  if (!teaching) {
    throw httpError("Class not found", 404);
  }

  return teaching;
}

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    throw httpError("Choose a valid date");
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw httpError("Invalid calendar date");
  }

  return date;
}

// GET ATTENDANCE
export async function getAttendance(req, res, next) {
  try {
    const { teachingId } = req.params;
    const teaching = await getClass(req.user.id, teachingId);
    const date = parseDate(req.query.date);

    const students = await prisma.studentProfile.findMany({
      where: {
        sectionId: teaching.sectionId,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        attendance: {
          where: {
            teachingId,
          },
        },
      },
      orderBy: {
        rollNumber: "asc",
      },
    });

    const result = students.map((student) => {
      const today = student.attendance.find(
        (record) => record.date.getTime() === date.getTime()
      );

      const presentCount = student.attendance.filter(
        (record) => record.present
      ).length;

      const percentage =
        student.attendance.length > 0
          ? Math.round(
              (presentCount / student.attendance.length) * 100
            )
          : null;

      return {
        studentId: student.id,
        rollNumber: student.rollNumber,
        name: `${student.user.firstName} ${student.user.lastName}`,
        present: today ? today.present : null,
        marked: Boolean(today),
        percentage,
        totalClasses: student.attendance.length,
        presentCount,
        absentCount: student.attendance.length - presentCount,
      };
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
}

// SAVE / UPDATE ATTENDANCE
export async function saveAttendance(req, res, next) {
  try {
    const { teachingId } = req.params;
    const teaching = await getClass(req.user.id, teachingId);

    const date = parseDate(req.body.date);

    const today = new Date();
    const todayDate = new Date(
      Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      )
    );

    if (date > todayDate) {
      throw httpError("You cannot mark attendance for a future date");
    }

    const records = req.body.records;

    if (!Array.isArray(records) || records.length === 0) {
      throw httpError("No attendance records provided");
    }

    const students = await prisma.studentProfile.findMany({
      where: {
        sectionId: teaching.sectionId,
      },
      select: {
        id: true,
      },
    });

    const allowedIds = new Set(students.map((student) => student.id));

    const submittedIds = records.map((record) => record.studentId);

    if (
      records.some(
        (record) =>
          !record.studentId ||
          !allowedIds.has(record.studentId) ||
          typeof record.present !== "boolean"
      )
    ) {
      throw httpError("Invalid attendance records");
    }

    if (new Set(submittedIds).size !== submittedIds.length) {
      throw httpError("Duplicate student attendance records found");
    }

    if (
      records.length !== students.length ||
      students.some((student) => !submittedIds.includes(student.id))
    ) {
      throw httpError("Please mark attendance for every student");
    }

    await prisma.$transaction(
      records.map(({ studentId, present }) =>
        prisma.attendance.upsert({
          where: {
            studentId_teachingId_date: {
              studentId,
              teachingId,
              date,
            },
          },
          update: {
            present,
          },
          create: {
            studentId,
            teachingId,
            date,
            present,
          },
        })
      )
    );

    res.json({
      success: true,
      saved: records.length,
      message: "Attendance saved successfully",
    });
  } catch (error) {
    next(error);
  }
}