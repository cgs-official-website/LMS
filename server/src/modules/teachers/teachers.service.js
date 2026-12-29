import { prisma } from "../../config/database.js";

function notFound(message) {
  return Object.assign(new Error(message), { status: 404 });
}

async function getTeacherRecord(userId) {
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, email: true } },
      institution: { select: { id: true, name: true } },
      department: { select: { id: true, name: true } },
    },
  });

  if (!profile) throw notFound("Teacher profile not found");
  return profile;
}

async function getAssignments(teacherId) {
  return prisma.teacherSubject.findMany({
    where: { teacherId },
    include: {
      subject: { select: { id: true, name: true, code: true } },
      section: {
        include: {
          classLevel: { select: { name: true } },
          _count: { select: { students: true } },
        },
      },
    },
    orderBy: [{ section: { classLevel: { name: "asc" } } }, { subject: { name: "asc" } }],
  });
}

export async function getDashboard(userId) {
  const profile = await getTeacherRecord(userId);
  const assignments = await getAssignments(profile.id);

  const sectionIds = new Set(assignments.map((a) => a.sectionId));
  const studentCount = assignments
    .map((a) => a.section)
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i)
    .reduce((sum, s) => sum + s._count.students, 0);

  return {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    employeeCode: profile.employeeCode,
    institution: profile.institution.name,
    department: profile.department?.name ?? null,
    sectionCount: sectionIds.size,
    subjectCount: new Set(assignments.map((a) => a.subjectId)).size,
    studentCount,
  };
}

export async function getClasses(userId) {
  const profile = await getTeacherRecord(userId);
  const assignments = await getAssignments(profile.id);

  return assignments.map((a) => ({
    assignmentId: a.id,
    subjectId: a.subject.id,
    subject: a.subject.name,
    subjectCode: a.subject.code,
    sectionId: a.section.id,
    section: a.section.name,
    className: a.section.classLevel.name,
    studentCount: a.section._count.students,
  }));
}

export async function getStudents(userId) {
  const profile = await getTeacherRecord(userId);
  const assignments = await getAssignments(profile.id);
  const sectionIds = [...new Set(assignments.map((a) => a.sectionId))];

  if (sectionIds.length === 0) return [];

  const students = await prisma.studentProfile.findMany({
    where: { sectionId: { in: sectionIds } },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      section: { select: { id: true, name: true, classLevel: { select: { name: true } } } },
    },
    orderBy: [{ rollNumber: "asc" }],
  });

  return students.map((s) => ({
    studentId: s.id,
    rollNumber: s.rollNumber,
    name: `${s.user.firstName} ${s.user.lastName}`,
    email: s.user.email,
    section: s.section.name,
    className: s.section.classLevel.name,
  }));
}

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

export async function updateProfile(userId, { firstName, lastName }) {
  const profile = await getTeacherRecord(userId);

  await prisma.user.update({
    where: { id: profile.user.id },
    data: {
      firstName,
      lastName,
      name: `${firstName} ${lastName}`,
    },
  });

  return getProfile(userId);
}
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
            select: { name: true, code: true },
          },
          section: {
            include: {
              classLevel: {
                select: { name: true },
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