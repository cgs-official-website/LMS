import { prisma } from "../../config/database.js";

function notFound(message) {
  return Object.assign(new Error(message), { status: 404 });
}

async function getStudentRecord(userId) {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, email: true } },
      institution: { select: { id: true, name: true } },
      section: { include: { classLevel: true } },
    },
  });

  if (!profile) throw notFound("Student profile not found");
  return profile;
}

export async function getDashboard(userId) {
  const profile = await getStudentRecord(userId);

  const subjectCount = profile.sectionId
    ? await prisma.teacherSubject.count({ where: { sectionId: profile.sectionId } })
    : 0;

  return {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    rollNumber: profile.rollNumber,
    institution: profile.institution.name,
    section: profile.section
      ? { name: profile.section.name, className: profile.section.classLevel.name }
      : null,
    subjectCount,
  };
}

export async function getCourses(userId) {
  const profile = await getStudentRecord(userId);
  if (!profile.sectionId) return [];

  const assignments = await prisma.teacherSubject.findMany({
    where: { sectionId: profile.sectionId },
    include: {
      subject: { select: { id: true, name: true, code: true } },
      teacher: {
        include: { user: { select: { firstName: true, lastName: true } } },
      },
    },
    orderBy: { subject: { name: "asc" } },
  });

  return assignments.map((a) => ({
    subjectId: a.subject.id,
    name: a.subject.name,
    code: a.subject.code,
    teacher: `${a.teacher.user.firstName} ${a.teacher.user.lastName}`,
  }));
}

export async function getProfile(userId) {
  const profile = await getStudentRecord(userId);

  return {
    firstName: profile.user.firstName,
    lastName: profile.user.lastName,
    email: profile.user.email,
    rollNumber: profile.rollNumber,
    institution: profile.institution.name,
    section: profile.section
      ? { name: profile.section.name, className: profile.section.classLevel.name }
      : null,
  };
}

export async function updateProfile(userId, { firstName, lastName }) {
  const profile = await getStudentRecord(userId);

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