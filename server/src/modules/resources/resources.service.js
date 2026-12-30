import fs from "fs/promises";
import path from "path";

import { prisma } from "../../config/database.js";

import { extractResourceText } from "./resourceExtraction.service.js";

import { indexResourceText } from "../ai/ai.service.js";

function fail(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function getTeacher(userId) {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!teacher) {
    throw fail("Teacher profile not found.", 404);
  }

  return teacher;
}

async function verifyTeaching(teacherId, teachingId) {
  const teaching = await prisma.teacherSubject.findFirst({
    where: {
      id: teachingId,
      teacherId,
    },
    select: { id: true },
  });

  if (!teaching) {
    throw fail("You are not assigned to this class and subject.", 403);
  }
}

function getSafeFilePath(filePath) {
  const root = path.resolve("uploads/resources");
  const resolved = path.resolve(filePath);

  if (!resolved.startsWith(root + path.sep)) {
    throw fail("Invalid resource file path.", 400);
  }

  return resolved;
}

export async function uploadTeacherResource(userId, data, file) {
  if (!file) {
    throw fail("Please select a file to upload.");
  }

  const teacher = await getTeacher(userId);

  const {
    teachingId,
    title,
    description = "",
  } = data;

  if (!teachingId || !title?.trim()) {
    throw fail("Select a class and enter a resource title.");
  }

  await verifyTeaching(teacher.id, teachingId);

  const relativePath = path.relative(
    process.cwd(),
    file.path
  );

  let document;

  try {
    document = await prisma.resourceDocument.create({
      data: {
        title: title.trim(),
        description: description.trim() || null,

        teacherId: teacher.id,
        teachingId,

        originalName: file.originalname,
        storedName: file.filename,
        filePath: relativePath,
        mimeType: file.mimetype,
        fileSize: file.size,
      },
    });

    // Extract and index text without exposing technical details
    // to the teacher-facing interface.
    try {
      const extractedText = await extractResourceText(file.path);

      if (extractedText.trim()) {
        await indexResourceText({
          documentId: document.id,
          text: extractedText,
        });
      }
    } catch (error) {
      console.error(
        "Resource text extraction/indexing failed:",
        error.message
      );
    }

    return {
      message: "Resource uploaded successfully.",
      resource: {
        id: document.id,
        title: document.title,
        description: document.description,
        originalName: document.originalName,
        mimeType: document.mimeType,
        fileSize: document.fileSize,
        createdAt: document.createdAt,
      },
    };
  } catch (error) {
    if (!document) {
      await fs.unlink(file.path).catch(() => {});
    }

    throw error;
  }
}

export async function listTeacherResources(userId) {
  const teacher = await getTeacher(userId);

  const documents = await prisma.resourceDocument.findMany({
    where: {
      teacherId: teacher.id,
      filePath: { not: null },
    },
    include: {
      teaching: {
        include: {
          subject: {
            select: { name: true },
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
      createdAt: "desc",
    },
  });

  return documents.map((doc) => ({
    id: doc.id,
    title: doc.title,
    description: doc.description,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    createdAt: doc.createdAt,
    teachingId: doc.teachingId,
    subject: doc.teaching.subject.name,
    className: doc.teaching.section.classLevel.name,
    section: doc.teaching.section.name,
  }));
}

export async function deleteTeacherResource(userId, resourceId) {
  const teacher = await getTeacher(userId);

  const document = await prisma.resourceDocument.findFirst({
    where: {
      id: resourceId,
      teacherId: teacher.id,
    },
  });

  if (!document) {
    throw fail("Resource not found.", 404);
  }

  if (document.filePath) {
    const filePath = getSafeFilePath(document.filePath);

    await fs.unlink(filePath).catch(() => {});
  }

  await prisma.resourceDocument.delete({
    where: { id: document.id },
  });

  return {
    message: "Resource deleted successfully.",
  };
}

export async function getTeacherDownload(userId, resourceId) {
  const teacher = await getTeacher(userId);

  const document = await prisma.resourceDocument.findFirst({
    where: {
      id: resourceId,
      teacherId: teacher.id,
    },
  });

  if (!document?.filePath) {
    throw fail("Resource file not found.", 404);
  }

  const filePath = getSafeFilePath(document.filePath);

  return {
    filePath,
    originalName: document.originalName,
    mimeType: document.mimeType,
  };
}

// STUDENT RESOURCE ACCESS

async function getStudent(userId) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      sectionId: true,
    },
  });

  if (!student) {
    throw fail("Student profile not found.", 404);
  }

  if (!student.sectionId) {
    throw fail("Your class section has not been assigned.", 403);
  }

  return student;
}

export async function listStudentResources(userId) {
  const student = await getStudent(userId);

  const documents = await prisma.resourceDocument.findMany({
    where: {
      filePath: { not: null },
      teaching: {
        sectionId: student.sectionId,
      },
    },
    include: {
      teaching: {
        include: {
          subject: {
            select: { name: true },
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
    orderBy: {
      createdAt: "desc",
    },
  });

  return documents.map((doc) => ({
    id: doc.id,
    title: doc.title,
    description: doc.description,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    createdAt: doc.createdAt,
    subject: doc.teaching.subject.name,
    teacher:
      `${doc.teaching.teacher.user.firstName} ${doc.teaching.teacher.user.lastName}`,
  }));
}

export async function getStudentDownload(userId, resourceId) {
  const student = await getStudent(userId);

  const document = await prisma.resourceDocument.findFirst({
    where: {
      id: resourceId,
      filePath: { not: null },
      teaching: {
        sectionId: student.sectionId,
      },
    },
  });

  if (!document?.filePath) {
    throw fail("Resource not found or you do not have access.", 404);
  }

  return {
    filePath: getSafeFilePath(document.filePath),
    originalName: document.originalName,
    mimeType: document.mimeType,
  };
}