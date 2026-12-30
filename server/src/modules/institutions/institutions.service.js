
import bcrypt from "bcryptjs";
import { prisma } from "../../config/database.js";
import {
  assertStudentCreationWithinLimit,
  assertTeacherCreationWithinLimit,
} from "../superadmin/plans/subscriptionAccess.service.js";

function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

// Every query in this module is limited to the admin's own institution
export async function getInstitutionId(userId) {
  const admin = await prisma.institutionAdminProfile.findUnique({
    where: { userId },
    select: { institutionId: true },
  });

  if (!admin) {
    throw httpError("Institution admin profile not found", 404);
  }

  return admin.institutionId;
}

export async function getDashboard(userId) {
  const institutionId = await getInstitutionId(userId);

  const [
    institution,
    teacherCount,
    studentCount,
    sectionCount,
    subjectCount,
  ] = await Promise.all([
    prisma.institution.findUnique({
      where: { id: institutionId },
      select: { name: true, code: true },
    }),

    prisma.teacherProfile.count({
      where: { institutionId, isRemoved: false },
    }),

    prisma.studentProfile.count({
      where: { institutionId, isRemoved: false },
    }),

    prisma.section.count({
      where: { classLevel: { institutionId } },
    }),

    prisma.subject.count({
      where: { institutionId },
    }),
  ]);

  return {
    institution: institution.name,
    code: institution.code,
    teacherCount,
    studentCount,
    sectionCount,
    subjectCount,
  };
}

// --------------------------------------------------
// ACTIVE TEACHERS
// --------------------------------------------------

export async function listTeachers(userId) {
  const institutionId = await getInstitutionId(userId);

  const teachers = await prisma.teacherProfile.findMany({
    where: {
      institutionId,
      isRemoved: false,
    },
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
          isActive: true,
        },
      },
    },
    orderBy: {
      employeeCode: "asc",
    },
  });

  return teachers.map((t) => ({
    teacherId: t.id,
    employeeCode: t.employeeCode,
    name: `${t.user.firstName} ${t.user.lastName}`,
    email: t.user.email,
    isActive: t.user.isActive,
  }));
}

// --------------------------------------------------
// CREATE TEACHER
// --------------------------------------------------

export async function createTeacher(userId, data) {
  const institutionId = await getInstitutionId(userId);
  await assertTeacherCreationWithinLimit({ institutionId, additionalCount: 1 });
  const passwordHash = await bcrypt.hash(data.password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        name: `${data.firstName} ${data.lastName}`,
        passwordHash,
        role: "TEACHER",
        teacherProfile: {
          create: {
            employeeCode: data.employeeCode,
            institutionId,
          },
        },
      },
      include: {
        teacherProfile: true,
      },
    });

    return {
      teacherId: user.teacherProfile.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      employeeCode: user.teacherProfile.employeeCode,
    };
  } catch (err) {
    throw mapUniqueError(err);
  }
}

// --------------------------------------------------
// ACTIVE STUDENTS
// --------------------------------------------------

export async function listStudents(userId) {
  const institutionId = await getInstitutionId(userId);

  const students = await prisma.studentProfile.findMany({
    where: {
      institutionId,
      isRemoved: false,
    },
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
          isActive: true,
        },
      },
      section: {
        select: {
          name: true,
          classLevel: {
            select: { name: true },
          },
        },
      },
    },
    orderBy: {
      rollNumber: "asc",
    },
  });

  return students.map((s) => ({
    studentId: s.id,
    rollNumber: s.rollNumber,
    name: `${s.user.firstName} ${s.user.lastName}`,
    email: s.user.email,
    isActive: s.user.isActive,
    section: s.section ? s.section.name : null,
    className: s.section ? s.section.classLevel.name : null,
  }));
}

// --------------------------------------------------
// CREATE STUDENT
// --------------------------------------------------

export async function createStudent(userId, data) {
  const institutionId = await getInstitutionId(userId);
  await assertStudentCreationWithinLimit({ institutionId, additionalCount: 1 });
  const passwordHash = await bcrypt.hash(data.password, 10);

  if (data.sectionId) {
    const section = await prisma.section.findFirst({
      where: {
        id: data.sectionId,
        classLevel: { institutionId },
      },
    });

    if (!section) {
      throw httpError("Section not found in your institution", 400);
    }
  }

  try {
    const user = await prisma.user.create({
      data: {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        name: `${data.firstName} ${data.lastName}`,
        passwordHash,
        role: "STUDENT",
        studentProfile: {
          create: {
            rollNumber: data.rollNumber,
            institutionId,
            sectionId: data.sectionId || null,
          },
        },
      },
      include: {
        studentProfile: true,
      },
    });

    return {
      studentId: user.studentProfile.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      rollNumber: user.studentProfile.rollNumber,
    };
  } catch (err) {
    throw mapUniqueError(err);
  }
}

// --------------------------------------------------
// PRISMA ERROR HANDLING
// --------------------------------------------------

function mapUniqueError(err) {
  if (err.code === "P2002") {
    const fields = err.meta?.target?.join(", ") || "a field";
    return httpError(`Duplicate value for ${fields}`, 409);
  }

  return err;
}
