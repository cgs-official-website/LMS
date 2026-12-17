import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const institution = await prisma.institution.upsert({
    where: { code: "DEMO" },
    update: {},
    create: { name: "Demo School", code: "DEMO" },
  });

  await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {},
    create: {
      email: "admin@demo.com",
      firstName: "Demo",
      lastName: "Admin",
      name: "Demo Admin",
      passwordHash,
      role: "INSTITUTION_ADMIN",
      institutionAdminProfile: {
        create: { institutionId: institution.id },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: "teacher@demo.com" },
    update: {},
    create: {
      email: "teacher@demo.com",
      firstName: "Demo",
      lastName: "Teacher",
      name: "Demo Teacher",
      passwordHash,
      role: "TEACHER",
      teacherProfile: {
        create: { employeeCode: "T001", institutionId: institution.id },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: "student@demo.com" },
    update: {},
    create: {
      email: "student@demo.com",
      firstName: "Demo",
      lastName: "Student",
      name: "Demo Student",
      passwordHash,
      role: "STUDENT",
      studentProfile: {
        create: { rollNumber: "S001", institutionId: institution.id },
      },
    },
  });

  // Academic structure
  const classLevel = await prisma.classLevel.upsert({
    where: { institutionId_name: { institutionId: institution.id, name: "Grade 10" } },
    update: {},
    create: { name: "Grade 10", institutionId: institution.id },
  });

  const section = await prisma.section.upsert({
    where: { classLevelId_name: { classLevelId: classLevel.id, name: "A" } },
    update: {},
    create: { name: "A", classLevelId: classLevel.id },
  });

  const subject = await prisma.subject.upsert({
    where: { institutionId_code: { institutionId: institution.id, code: "MATH10" } },
    update: {},
    create: { name: "Mathematics", code: "MATH10", institutionId: institution.id },
  });

  const teacherProfile = await prisma.teacherProfile.findUnique({
    where: { institutionId_employeeCode: { institutionId: institution.id, employeeCode: "T001" } },
  });

  await prisma.teacherSubject.upsert({
    where: {
      teacherId_subjectId_sectionId: {
        teacherId: teacherProfile.id,
        subjectId: subject.id,
        sectionId: section.id,
      },
    },
    update: {},
    create: {
      teacherId: teacherProfile.id,
      subjectId: subject.id,
      sectionId: section.id,
    },
  });

  // Put the demo student into the section
  await prisma.studentProfile.updateMany({
    where: { institutionId: institution.id, rollNumber: "S001" },
    data: { sectionId: section.id },
  });

  console.log("Seed complete. Password for all test users: password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());