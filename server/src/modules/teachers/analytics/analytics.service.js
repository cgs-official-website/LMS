import { prisma } from "../../../config/database.js";

export async function getTeacherAnalytics(userId) {
  // Find logged-in teacher
  const teacher = await prisma.teacherProfile.findUnique({
    where: {
      userId,
    },
    include: {
      assignments: {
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
              students: {
                select: {
                  id: true,
                },
              },
            },
          },
          assignments: {
            include: {
              submissions: {
                select: {
                  studentId: true,
                  marksAwarded: true,
                },
              },
            },
          },
          assessments: {
            include: {
              attempts: {
                select: {
                  studentId: true,
                  marksAwarded: true,
                  totalMarks: true,
                  status: true,
                },
              },
            },
          },
          attendance: {
            select: {
              studentId: true,
              present: true,
              date: true,
            },
          },
          lessons: {
            include: {
              progress: {
                select: {
                  studentId: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!teacher) {
    throw Object.assign(
      new Error("Teacher profile not found."),
      { status: 404 }
    );
  }

  const teachingAssignments = teacher.assignments;

  // Unique students across assigned sections
  const studentMap = new Map();

  teachingAssignments.forEach((teaching) => {
    teaching.section.students.forEach((student) => {
      studentMap.set(student.id, student);
    });
  });

  const totalStudents = studentMap.size;

  const totalSubjects = new Set(
    teachingAssignments.map((item) => item.subjectId)
  ).size;

  const totalSections = new Set(
    teachingAssignments.map((item) => item.sectionId)
  ).size;

  const allAssignments = teachingAssignments.flatMap(
    (item) => item.assignments
  );

  const allAssessments = teachingAssignments.flatMap(
    (item) => item.assessments
  );

  const allLessons = teachingAssignments.flatMap(
    (item) => item.lessons
  );

  const allSubmissions = allAssignments.flatMap(
    (item) => item.submissions
  );

  const allAttempts = allAssessments.flatMap(
    (item) => item.attempts
  );

  // Assignment performance
  const gradedSubmissions = allSubmissions.filter(
    (item) => item.marksAwarded !== null
  );

  const assignmentAverage =
    gradedSubmissions.length > 0
      ? gradedSubmissions.reduce(
          (total, item) => total + item.marksAwarded,
          0
        ) / gradedSubmissions.length
      : 0;

  // Assessment performance
  const submittedAttempts = allAttempts.filter(
    (item) =>
      item.totalMarks > 0 &&
      item.status !== "IN_PROGRESS"
  );

  const assessmentAverage =
    submittedAttempts.length > 0
      ? submittedAttempts.reduce(
          (total, item) =>
            total + (item.marksAwarded / item.totalMarks) * 100,
          0
        ) / submittedAttempts.length
      : 0;

  // Attendance
  const allAttendance = teachingAssignments.flatMap(
    (item) => item.attendance
  );

  const presentCount = allAttendance.filter(
    (item) => item.present
  ).length;

  const attendancePercentage =
    allAttendance.length > 0
      ? (presentCount / allAttendance.length) * 100
      : 0;

  // Lesson completion
  const lessonProgress = allLessons.flatMap(
    (lesson) => lesson.progress
  );

  const totalLessonCompletions = lessonProgress.length;

  const totalLessons = allLessons.length;

  // Subject-wise analytics
  const subjectMap = new Map();

  teachingAssignments.forEach((teaching) => {
    const subjectId = teaching.subjectId;

    if (!subjectMap.has(subjectId)) {
      subjectMap.set(subjectId, {
        subjectId,
        subjectName: teaching.subject.name,
        subjectCode: teaching.subject.code,
        students: new Set(),
        assignments: [],
        assessments: [],
        attendance: [],
        lessons: [],
      });
    }

    const subject = subjectMap.get(subjectId);

    teaching.section.students.forEach((student) => {
      subject.students.add(student.id);
    });

    subject.assignments.push(...teaching.assignments);
    subject.assessments.push(...teaching.assessments);
    subject.attendance.push(...teaching.attendance);
    subject.lessons.push(...teaching.lessons);
  });

  const subjectPerformance = Array.from(
    subjectMap.values()
  ).map((subject) => {
    const submissions = subject.assignments.flatMap(
      (assignment) => assignment.submissions
    );

    const graded = submissions.filter(
      (submission) => submission.marksAwarded !== null
    );

    const assignmentAvg =
      graded.length > 0
        ? graded.reduce(
            (sum, item) => sum + item.marksAwarded,
            0
          ) / graded.length
        : null;

    const attempts = subject.assessments
      .flatMap((assessment) => assessment.attempts)
      .filter(
        (attempt) =>
          attempt.totalMarks > 0 &&
          attempt.status !== "IN_PROGRESS"
      );

    const assessmentAvg =
      attempts.length > 0
        ? attempts.reduce(
            (sum, item) =>
              sum +
              (item.marksAwarded / item.totalMarks) * 100,
            0
          ) / attempts.length
        : null;

    const attendanceCount = subject.attendance.length;

    const subjectPresent = subject.attendance.filter(
      (item) => item.present
    ).length;

    const subjectAttendance =
      attendanceCount > 0
        ? (subjectPresent / attendanceCount) * 100
        : 0;

    const availableAverages = [
      assignmentAvg !== null ? assignmentAvg : null,
      assessmentAvg !== null ? assessmentAvg : null,
    ].filter((value) => value !== null);

    const averagePerformance =
      availableAverages.length > 0
        ? availableAverages.reduce(
            (sum, value) => sum + value,
            0
          ) / availableAverages.length
        : 0;

    return {
      subjectId: subject.subjectId,
      subjectName: subject.subjectName,
      subjectCode: subject.subjectCode,
      totalStudents: subject.students.size,
      totalAssignments: subject.assignments.length,
      totalAssessments: subject.assessments.length,
      assignmentAverage:
        assignmentAvg === null
          ? 0
          : Number(assignmentAvg.toFixed(1)),
      assessmentAverage:
        assessmentAvg === null
          ? 0
          : Number(assessmentAvg.toFixed(1)),
      averagePerformance: Number(
        averagePerformance.toFixed(1)
      ),
      attendancePercentage: Number(
        subjectAttendance.toFixed(1)
      ),
    };
  });

  const averagePerformance =
    [assignmentAverage, assessmentAverage].filter(
      (value) => value > 0
    );

  const overallPerformance =
    averagePerformance.length > 0
      ? averagePerformance.reduce(
          (sum, value) => sum + value,
          0
        ) / averagePerformance.length
      : 0;

  return {
    overview: {
      totalStudents,
      totalSubjects,
      totalSections,
      totalAssignments: allAssignments.length,
      totalAssessments: allAssessments.length,
      totalLessons,
      totalSubmissions: allSubmissions.length,
      totalAssessmentAttempts: allAttempts.length,
    },

    performance: {
      assignmentAverage: Number(
        assignmentAverage.toFixed(1)
      ),
      assessmentAverage: Number(
        assessmentAverage.toFixed(1)
      ),
      overallPerformance: Number(
        overallPerformance.toFixed(1)
      ),
    },

    attendance: {
      totalRecords: allAttendance.length,
      presentCount,
      absentCount: allAttendance.length - presentCount,
      percentage: Number(
        attendancePercentage.toFixed(1)
      ),
    },

    lessons: {
      totalLessons,
      completedProgressRecords: totalLessonCompletions,
    },

    subjectPerformance,
  };
}
