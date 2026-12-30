import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/config/database.js";

const DEFAULT_LOGIN_TEMPLATES = [
  {
    name: "Super Admin Login Notification",
    targetRole: "SUPER_ADMIN",
    eventType: "LOGIN",
    subject: "Super Admin Login Alert – {{loginDate}} at {{loginTime}}",
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f3;border-radius:12px;">
  <h2 style="color:#0b1d3a;margin-top:0;">Unified LMS Security Alert</h2>
  <p>Hello <strong>{{name}}</strong>,</p>
  <p>Your <strong>{{role}}</strong> account (<code>{{email}}</code>) signed in successfully.</p>
  <ul>
    <li><strong>Platform / College:</strong> {{collegeName}}</li>
    <li><strong>Login Date:</strong> {{loginDate}}</li>
    <li><strong>Login Time:</strong> {{loginTime}}</li>
  </ul>
  <p style="color:#64748b;font-size:13px;">If this was not you, please reset your password immediately.</p>
</div>`,
    status: "ACTIVE",
  },
  {
    name: "Institution Admin Login Notification",
    targetRole: "INSTITUTION_ADMIN",
    eventType: "LOGIN",
    subject: "Welcome back {{name}} – {{collegeName}} Portal Login",
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f3;border-radius:12px;">
  <h2 style="color:#0b1d3a;margin-top:0;">Institution Admin Sign-In</h2>
  <p>Hello <strong>{{name}}</strong>,</p>
  <p>You logged into <strong>{{collegeName}}</strong> as <strong>{{role}}</strong> ({{email}}).</p>
  <p><strong>Date:</strong> {{loginDate}} &nbsp;|&nbsp; <strong>Time:</strong> {{loginTime}}</p>
</div>`,
    status: "ACTIVE",
  },
  {
    name: "Instructor Login Notification",
    targetRole: "INSTRUCTOR",
    eventType: "LOGIN",
    subject: "Instructor Sign-In Confirmation – {{loginDate}}",
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f3;border-radius:12px;">
  <h2 style="color:#0b1d3a;margin-top:0;">Instructor Portal Login</h2>
  <p>Hello <strong>{{name}}</strong>,</p>
  <p>Your <strong>{{role}}</strong> account ({{email}}) logged in on {{loginDate}} at {{loginTime}}.</p>
  <p>Organization: {{collegeName}}</p>
</div>`,
    status: "ACTIVE",
  },
  {
    name: "Student Login Notification",
    targetRole: "STUDENT",
    eventType: "LOGIN",
    subject: "Student Portal Login – {{collegeName}}",
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f3;border-radius:12px;">
  <h2 style="color:#0b1d3a;margin-top:0;">Welcome to Unified LMS</h2>
  <p>Hi <strong>{{name}}</strong>,</p>
  <p>You signed in as <strong>{{role}}</strong> ({{email}}) for <strong>{{collegeName}}</strong> on {{loginDate}} at {{loginTime}}.</p>
</div>`,
    status: "ACTIVE",
  },
  {
    name: "Default Login Notification",
    targetRole: null,
    eventType: "LOGIN",
    subject: "Unified LMS Login Notification – {{loginDate}}",
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f3;border-radius:12px;">
  <h2 style="color:#0b1d3a;margin-top:0;">Unified LMS Login Alert</h2>
  <p>Hello <strong>{{name}}</strong>,</p>
  <p>Your account ({{email}}) with role <strong>{{role}}</strong> signed in on {{loginDate}} at {{loginTime}} ({{collegeName}}).</p>
</div>`,
    status: "ACTIVE",
  },
];

const DEFAULT_PLANS = [
  {
    name: "School Starter",
    description: "Essential LMS tools for schools with student, teacher and attendance management.",
    planType: "INSTITUTION",
    price: 4999,
    billingDuration: "MONTHLY",
    durationDays: 30,
    studentLimit: 500,
    teacherLimit: 40,
    modules: [
      "Academic Structure",
      "Student Management",
      "Teacher Management",
      "Attendance Management",
      "Assignments & Submissions",
    ],
  },
  {
    name: "College Pro",
    description: "Complete department, course, exam and grading platform for colleges and universities.",
    planType: "INSTITUTION",
    price: 11999,
    billingDuration: "MONTHLY",
    durationDays: 30,
    studentLimit: 2500,
    teacherLimit: 150,
    modules: [
      "Academic Structure",
      "Department Management",
      "Course Management",
      "Exams & Marks",
      "Results Management",
      "Live Classes",
      "Reports & Analytics",
    ],
  },
  {
    name: "Institution Enterprise",
    description: "Unlimited multi-campus scale with dedicated support, backups and API integrations.",
    planType: "INSTITUTION",
    price: 24999,
    billingDuration: "MONTHLY",
    durationDays: 30,
    studentLimit: 10000,
    teacherLimit: 600,
    modules: [
      "Academic Structure",
      "Admission Management",
      "Student Management",
      "Teacher Management",
      "Department Management",
      "Course Management",
      "Exams & Marks",
      "Fees & Financials",
      "Reports & Analytics",
      "API Integrations",
    ],
  },
  {
    name: "Instructor Starter",
    description: "Launch your first online courses with video hosting, quizzes and learner analytics.",
    planType: "INSTRUCTOR",
    price: 999,
    billingDuration: "MONTHLY",
    durationDays: 30,
    studentLimit: 250,
    teacherLimit: 1,
    modules: ["Course Management", "Learning Materials", "Assignments & Submissions", "Notifications"],
  },
  {
    name: "Instructor Pro",
    description: "Scale with live classes, unlimited courses, assessments and revenue analytics.",
    planType: "INSTRUCTOR",
    price: 2499,
    billingDuration: "MONTHLY",
    durationDays: 30,
    studentLimit: 2000,
    teacherLimit: 1,
    modules: [
      "Course Management",
      "Learning Materials",
      "Live Classes",
      "Exams & Marks",
      "Reports & Analytics",
    ],
  },
  {
    name: "Instructor Annual Studio",
    description: "Full-year creator studio with priority publishing review and dedicated support.",
    planType: "INSTRUCTOR",
    price: 19999,
    billingDuration: "ANNUAL",
    durationDays: 365,
    studentLimit: 10000,
    teacherLimit: 1,
    modules: [
      "Course Management",
      "Learning Materials",
      "Live Classes",
      "Exams & Marks",
      "Results Management",
      "Reports & Analytics",
    ],
  },
];

const DEFAULT_TESTIMONIALS = [
  {
    name: "Ananya Sharma",
    designation: "Final Year Computer Science Student",
    review:
      "Unified LMS keeps live classes, recorded lectures, assignments, and exam scores organized in one workspace across laptop and mobile.",
    rating: 5,
  },
  {
    name: "Rahul Deshmukh",
    designation: "B.Tech Engineering Learner",
    review:
      "Structured course modules and instant assessment feedback helped me identify weak topics well ahead of semester exams.",
    rating: 5,
  },
  {
    name: "Priya Nair",
    designation: "Independent Data Science Learner",
    review:
      "Every published course shows clear syllabus modules, duration, and verified instructor credentials upfront before enrollment.",
    rating: 5,
  },
];

async function seedSuperAdminAndPlatform() {
  const email = (process.env.SEED_SUPERADMIN_EMAIL || "superadmin@gmail.com").trim().toLowerCase();
  const password = process.env.SEED_SUPERADMIN_PASSWORD || "12345678";
  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
    },
    create: {
      email,
      passwordHash,
      firstName: "Super",
      lastName: "Admin",
      name: "Super Admin",
      role: "SUPER_ADMIN",
      isActive: true,
    },
  });

  for (const tpl of DEFAULT_LOGIN_TEMPLATES) {
    await prisma.emailTemplate.upsert({
      where: { name: tpl.name },
      update: {},
      create: tpl,
    });
  }

  for (const plan of DEFAULT_PLANS) {
    await prisma.subscriptionPlan.upsert({
      where: { name: plan.name },
      update: { planType: plan.planType },
      create: plan,
    });
  }

  for (const t of DEFAULT_TESTIMONIALS) {
    await prisma.testimonial.upsert({
      where: { name: t.name },
      update: {},
      create: t,
    });
  }

  console.log(`Seeded Super Admin account: ${admin.email} (${admin.role})`);
  console.log(`Ensured ${DEFAULT_LOGIN_TEMPLATES.length} default login email templates exist.`);
  console.log(`Ensured ${DEFAULT_PLANS.length} subscription plans exist.`);
  console.log(`Ensured ${DEFAULT_TESTIMONIALS.length} testimonials exist.`);

  await seedDemoInstitutionAcademicData();
}

async function seedDemoInstitutionAcademicData() {
  const demoPassword = process.env.SEED_DEMO_PASSWORD || "password123";
  const demoPasswordHash = await bcrypt.hash(demoPassword, 10);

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
      passwordHash: demoPasswordHash,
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
      passwordHash: demoPasswordHash,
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
      passwordHash: demoPasswordHash,
      role: "STUDENT",
      studentProfile: {
        create: { rollNumber: "S001", institutionId: institution.id },
      },
    },
  });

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

  if (teacherProfile) {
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
  }

  await prisma.studentProfile.updateMany({
    where: { institutionId: institution.id, rollNumber: "S001" },
    data: { sectionId: section.id },
  });

  console.log("Ensured Demo School academic structure and demo users exist.");
}

async function seedDemoInstitution() {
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

  console.log("Seeded demo institution (DEMO) with admin/teacher/student. Password for demo users: password123");
}

async function main() {
  await seedSuperAdminAndPlatform();
  await seedDemoInstitution();
  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
