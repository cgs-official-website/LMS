import { Router } from "express";
import multer from "multer";
import XLSX from "xlsx";
import bcrypt from "bcryptjs";
import { prisma } from "../../config/database.js";
import { getInstitutionId } from "./institutions.service.js";
import {
  assertStudentCreationWithinLimit,
  assertTeacherCreationWithinLimit,
} from "../superadmin/plans/subscriptionAccess.service.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const getAdmin = async (req) => {
  return getInstitutionId(req.user.id);
};

const clean = (value) => String(value ?? "").trim();

const emailSafe = (value) =>
  clean(value)
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, "");

function generateEmail(person, institution, type) {
  const domain =
    type === "students"
      ? institution.studentEmailDomain
      : institution.teacherEmailDomain;

  const format =
    type === "students"
      ? institution.studentEmailFormat
      : institution.teacherEmailFormat;

  if (!domain) {
    throw fail(`Configure the ${type} email domain first.`);
  }

  const local = format
    .replaceAll("{firstname}", emailSafe(person.firstName))
    .replaceAll("{lastname}", emailSafe(person.lastName))
    .replaceAll("{rollNumber}", emailSafe(person.rollNumber))
    .replaceAll("{employeeCode}", emailSafe(person.employeeCode));

  return `${local}@${domain.replace(/^@/, "").toLowerCase()}`;
}

function readSpreadsheet(buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  return XLSX.utils.sheet_to_json(sheet, {
    defval: "",
    raw: false,
  });
}

// --------------------------------------------------
// EMAIL CONFIGURATION
// --------------------------------------------------

router.get("/email-config", async (req, res, next) => {
  try {
    const institutionId = await getAdmin(req);

    const institution = await prisma.institution.findUnique({
      where: { id: institutionId },
      select: {
        name: true,
        code: true,
        teacherEmailDomain: true,
        studentEmailDomain: true,
        teacherEmailFormat: true,
        studentEmailFormat: true,
      },
    });

    res.json(institution);
  } catch (error) {
    next(error);
  }
});

router.put("/email-config", async (req, res, next) => {
  try {
    const institutionId = await getAdmin(req);

    const {
      teacherEmailDomain,
      studentEmailDomain,
      teacherEmailFormat,
      studentEmailFormat,
    } = req.body;

    const normalizeDomain = (value) =>
      clean(value).toLowerCase().replace(/^@/, "");

    const teacherDomain = normalizeDomain(teacherEmailDomain);
    const studentDomain = normalizeDomain(studentEmailDomain);

    const validDomain = (domain) =>
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain);

    if (!validDomain(teacherDomain) || !validDomain(studentDomain)) {
      throw fail("Enter valid email domains.");
    }

    if (
      !["{firstname}.{lastname}", "{employeeCode}"].includes(
        teacherEmailFormat
      )
    ) {
      throw fail("Invalid teacher email format.");
    }

    if (
      !["{rollNumber}", "{firstname}.{lastname}"].includes(
        studentEmailFormat
      )
    ) {
      throw fail("Invalid student email format.");
    }

    const updated = await prisma.institution.update({
      where: { id: institutionId },
      data: {
        teacherEmailDomain: teacherDomain,
        studentEmailDomain: studentDomain,
        teacherEmailFormat,
        studentEmailFormat,
      },
    });

    res.json({
      message: "Institutional email configuration saved.",
      teacherEmailDomain: updated.teacherEmailDomain,
      studentEmailDomain: updated.studentEmailDomain,
      teacherEmailFormat: updated.teacherEmailFormat,
      studentEmailFormat: updated.studentEmailFormat,
    });
  } catch (error) {
    next(error);
  }
});

// --------------------------------------------------
// BULK STUDENT IMPORT
// --------------------------------------------------

router.post(
  "/students/import",
  upload.single("file"),
  async (req, res, next) => {
    try {
      const institutionId = await getAdmin(req);

      if (!req.file) throw fail("Upload an Excel or CSV file.");

      const institution = await prisma.institution.findUnique({
        where: { id: institutionId },
      });

      if (!institution.studentEmailDomain) {
        throw fail("Configure the student email domain first.");
      }

      const rows = readSpreadsheet(req.file.buffer);

      if (!rows.length) throw fail("The uploaded file is empty.");

      if (rows.length > 1000) {
        throw fail("Maximum 1000 records per import.");
      }

      await assertStudentCreationWithinLimit({ institutionId, additionalCount: 1 });

      const results = [];

      for (const row of rows) {
        try {
          await assertStudentCreationWithinLimit({ institutionId, additionalCount: 1 });
          const firstName = clean(row.firstName || row.FirstName);
          const lastName = clean(row.lastName || row.LastName);
          const rollNumber = clean(row.rollNumber || row.RollNumber);
          const sectionLabel = clean(row.section || row.Section);
          const password = clean(row.password || row.Password);

          if (!firstName || !lastName || !rollNumber) {
            throw new Error("First name, last name and roll number are required.");
          }

          let sectionId = null;

          if (sectionLabel) {
            const section = await prisma.section.findFirst({
              where: {
                name: sectionLabel,
                classLevel: { institutionId },
              },
            });

            if (!section) {
              throw new Error(`Section ${sectionLabel} not found.`);
            }

            sectionId = section.id;
          }

          const email = generateEmail(
            { firstName, lastName, rollNumber },
            institution,
            "students"
          );

          const passwordHash = await bcrypt.hash(
            password || `${rollNumber}@LmsTemp`,
            10
          );

          await prisma.user.create({
            data: {
              email,
              firstName,
              lastName,
              name: `${firstName} ${lastName}`,
              passwordHash,
              role: "STUDENT",
              studentProfile: {
                create: {
                  rollNumber,
                  institutionId,
                  sectionId,
                },
              },
            },
          });

          results.push({
            rollNumber,
            email,
            status: "SUCCESS",
          });
        } catch (error) {
          results.push({
            rollNumber: clean(row.rollNumber || row.RollNumber),
            status: "FAILED",
            reason:
              error.code === "P2002"
                ? "Duplicate email or roll number."
                : error.message,
          });
        }
      }

      const successCount = results.filter(
        (r) => r.status === "SUCCESS"
      ).length;

      const failedCount = results.length - successCount;

      await prisma.peopleImportHistory.create({
        data: {
          institutionId,
          importType: "STUDENT",
          fileName: req.file.originalname,
          totalRecords: results.length,
          successCount,
          failedCount,
          errorReport: results,
        },
      });

      res.json({
        message: "Student import completed.",
        totalRecords: results.length,
        successCount,
        failedCount,
        results,
      });
    } catch (error) {
      next(error);
    }
  }
);

// --------------------------------------------------
// BULK TEACHER IMPORT
// --------------------------------------------------

router.post(
  "/teachers/import",
  upload.single("file"),
  async (req, res, next) => {
    try {
      const institutionId = await getAdmin(req);

      if (!req.file) throw fail("Upload an Excel or CSV file.");

      const institution = await prisma.institution.findUnique({
        where: { id: institutionId },
      });

      if (!institution.teacherEmailDomain) {
        throw fail("Configure the teacher email domain first.");
      }

      const rows = readSpreadsheet(req.file.buffer);

      if (!rows.length) throw fail("The uploaded file is empty.");

      if (rows.length > 1000) {
        throw fail("Maximum 1000 records per import.");
      }

      await assertTeacherCreationWithinLimit({ institutionId, additionalCount: 1 });

      const results = [];

      for (const row of rows) {
        try {
          await assertTeacherCreationWithinLimit({ institutionId, additionalCount: 1 });
          const firstName = clean(row.firstName || row.FirstName);
          const lastName = clean(row.lastName || row.LastName);
          const employeeCode = clean(
            row.employeeCode || row.EmployeeCode
          );
          const password = clean(row.password || row.Password);

          if (!firstName || !lastName || !employeeCode) {
            throw new Error(
              "First name, last name and employee code are required."
            );
          }

          const email = generateEmail(
            { firstName, lastName, employeeCode },
            institution,
            "teachers"
          );

          const passwordHash = await bcrypt.hash(
            password || `${employeeCode}@LmsTemp`,
            10
          );

          await prisma.user.create({
            data: {
              email,
              firstName,
              lastName,
              name: `${firstName} ${lastName}`,
              passwordHash,
              role: "TEACHER",
              teacherProfile: {
                create: {
                  employeeCode,
                  institutionId,
                },
              },
            },
          });

          results.push({
            employeeCode,
            email,
            status: "SUCCESS",
          });
        } catch (error) {
          results.push({
            employeeCode: clean(
              row.employeeCode || row.EmployeeCode
            ),
            status: "FAILED",
            reason:
              error.code === "P2002"
                ? "Duplicate email or employee code."
                : error.message,
          });
        }
      }

      const successCount = results.filter(
        (r) => r.status === "SUCCESS"
      ).length;

      const failedCount = results.length - successCount;

      await prisma.peopleImportHistory.create({
        data: {
          institutionId,
          importType: "TEACHER",
          fileName: req.file.originalname,
          totalRecords: results.length,
          successCount,
          failedCount,
          errorReport: results,
        },
      });

      res.json({
        message: "Teacher import completed.",
        totalRecords: results.length,
        successCount,
        failedCount,
        results,
      });
    } catch (error) {
      next(error);
    }
  }
);

// --------------------------------------------------
// BULK CLASS ASSIGNMENT
// --------------------------------------------------

router.post("/students/bulk-assign", async (req, res, next) => {
  try {
    const institutionId = await getAdmin(req);

    const { studentIds, sectionId } = req.body;

    if (!Array.isArray(studentIds) || !studentIds.length) {
      throw fail("Select at least one student.");
    }

    const section = await prisma.section.findFirst({
      where: {
        id: sectionId,
        classLevel: { institutionId },
      },
    });

    if (!section) throw fail("Invalid section.");

    const students = await prisma.studentProfile.findMany({
      where: {
        id: { in: studentIds },
        institutionId,
      },
      select: { id: true },
    });

    if (students.length !== studentIds.length) {
      throw fail("Some selected students do not belong to this institution.");
    }

    const result = await prisma.studentProfile.updateMany({
      where: {
        id: { in: studentIds },
        institutionId,
      },
      data: { sectionId },
    });

    res.json({
      message: "Students assigned successfully.",
      updatedCount: result.count,
    });
  } catch (error) {
    next(error);
  }
});

// --------------------------------------------------
// STUDENT PROMOTION
// --------------------------------------------------

router.post("/students/promote", async (req, res, next) => {
  try {
    const institutionId = await getAdmin(req);

    const {
      studentIds,
      targetSectionId,
      fromYear,
      toYear,
    } = req.body;

    if (
      !Array.isArray(studentIds) ||
      !studentIds.length ||
      !targetSectionId ||
      !toYear
    ) {
      throw fail("Students, target section and academic year are required.");
    }

    const targetSection = await prisma.section.findFirst({
      where: {
        id: targetSectionId,
        classLevel: { institutionId },
      },
    });

    if (!targetSection) throw fail("Invalid target section.");

    const students = await prisma.studentProfile.findMany({
      where: {
        id: { in: studentIds },
        institutionId,
      },
    });

    if (students.length !== studentIds.length) {
      throw fail("Some students do not belong to your institution.");
    }

    await prisma.$transaction(async (tx) => {
      for (const student of students) {
        await tx.studentPromotionHistory.create({
          data: {
            institutionId,
            studentId: student.id,
            fromSectionId: student.sectionId,
            toSectionId: targetSectionId,
            fromYear: fromYear || student.academicYear,
            toYear,
          },
        });
      }

      await tx.studentProfile.updateMany({
        where: {
          id: { in: studentIds },
          institutionId,
        },
        data: {
          sectionId: targetSectionId,
          academicYear: toYear,
        },
      });
    });

    res.json({
      message: "Student promotion completed.",
      promotedCount: students.length,
    });
  } catch (error) {
    next(error);
  }
});

// --------------------------------------------------
// IMPORT HISTORY
// --------------------------------------------------

router.get("/import-history", async (req, res, next) => {
  try {
    const institutionId = await getAdmin(req);

    const history = await prisma.peopleImportHistory.findMany({
      where: { institutionId },
      orderBy: { createdAt: "desc" },
    });

    res.json(history);
  } catch (error) {
    next(error);
  }
});

export default router;