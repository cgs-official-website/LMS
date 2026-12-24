import { prisma } from "../../config/database.js";

const httpError = (message, status = 400) =>
  Object.assign(new Error(message), { status });

// GET STUDENT ATTENDANCE
export async function getStudentAttendance(req, res, next) {
  try {
    const student = await prisma.studentProfile.findUnique({
      where: {
        userId: req.user.id,
      },
      select: {
        id: true,
        sectionId: true,
      },
      
    });

    if (!student) {
      throw httpError("Student profile not found", 404);
    }

    const records = await prisma.attendance.findMany({
      where: {
        studentId: student.id,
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
            teacher: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: [
        { date: "desc" },
      ],
    });

    const subjectMap = new Map();

    for (const record of records) {
      const teachingId = record.teachingId;

      if (!subjectMap.has(teachingId)) {
        subjectMap.set(teachingId, {
          teachingId,
          subject: record.teaching.subject.name,
          subjectCode: record.teaching.subject.code,
          className: record.teaching.section.classLevel.name,
          section: record.teaching.section.name,
          teacher: `${record.teaching.teacher.user.firstName} ${record.teaching.teacher.user.lastName}`,
          totalClasses: 0,
          presentCount: 0,
          absentCount: 0,
          percentage: 0,
          records: [],
        });
      }

      const subject = subjectMap.get(teachingId);

      subject.totalClasses += 1;

      if (record.present) {
        subject.presentCount += 1;
      } else {
        subject.absentCount += 1;
      }

      subject.records.push({
        id: record.id,
        date: record.date,
        status: record.present ? "PRESENT" : "ABSENT",
        catchUpSent: Boolean(record.catchUpSentAt),
      });
    }

    const subjects = Array.from(subjectMap.values()).map((subject) => ({
      ...subject,
      percentage:
        subject.totalClasses > 0
          ? Math.round(
              (subject.presentCount / subject.totalClasses) * 100
            )
          : 0,
    }));

    const totalClasses = subjects.reduce(
      (sum, subject) => sum + subject.totalClasses,
      0
    );

    const presentCount = subjects.reduce(
      (sum, subject) => sum + subject.presentCount,
      0
    );

    const absentCount = subjects.reduce(
      (sum, subject) => sum + subject.absentCount,
      0
    );

    const overallPercentage =
      totalClasses > 0
        ? Math.round((presentCount / totalClasses) * 100)
        : 0;

    res.json({
      summary: {
        totalClasses,
        presentCount,
        absentCount,
        overallPercentage,
      },
      subjects,
    });
  } catch (error) {
    next(error);
  }
}