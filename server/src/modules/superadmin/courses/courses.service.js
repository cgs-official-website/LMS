
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { prisma } from "../../../config/database.js";
import { httpError, parseDateRange, parsePagination, parseSort } from "../superadmin.utils.js";
import { assertCourseCreationWithinLimit } from "../plans/subscriptionAccess.service.js";
import {
  emitToRecipient,
  syncSuperAdminCourseNotification,
} from "../notifications/notifications.service.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const COURSE_UPLOAD_DIR = path.resolve(__dirname, "../../../../uploads/courses");

const UPLOAD_RULES = {
  image: {
    exts: new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]),
    mimes: new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]),
    maxBytes: 5 * 1024 * 1024,
    label: "Course images must be PNG, JPG, WEBP, or GIF up to 5 MB.",
  },
  video: {
    exts: new Set([".mp4", ".webm", ".mov", ".m4v", ".ogg"]),
    mimes: new Set(["video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "video/ogg"]),
    maxBytes: 150 * 1024 * 1024,
    label: "Course videos must be MP4, WEBM, MOV, M4V, or OGG up to 150 MB.",
  },
  document: {
    exts: new Set([".pdf", ".doc", ".docx", ".ppt", ".pptx", ".txt", ".csv", ".xls", ".xlsx"]),
    mimes: new Set([
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/plain",
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ]),
    maxBytes: 25 * 1024 * 1024,
    label: "Documents must be PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, CSV, or TXT up to 25 MB.",
  },
};

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
  ".ogg": "video/ogg",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

const QUESTION_TYPES = ["MCQ", "TRUE_FALSE", "DESCRIPTIVE"];
const COURSE_STATUSES = ["DRAFT", "PENDING", "PUBLISHED", "UNPUBLISHED", "REJECTED", "CHANGES_REQUESTED"];
const COURSE_TYPES = ["FREE", "PAID"];

const slugify = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function courseInclude() {
  return {
    category: { select: { id: true, name: true, slug: true } },
    institution: { select: { id: true, name: true, code: true } },
    instructor: {
      select: {
        id: true,
        userCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        teacherProfile: {
          select: {
            qualification: true,
            specialization: true,
            experienceYears: true,
            bio: true,
            institution: { select: { id: true, name: true, code: true } },
          },
        },
      },
    },
    _count: {
      select: { modules: true, materials: true, quizzes: true, assignments: true, enrollments: true },
    },
  };
}

// ----- Public Course Synchronisation -----

function getPublicCourseStatus(courseStatus) {
  if (courseStatus === "PUBLISHED") return "PUBLISHED";
  if (courseStatus === "REJECTED") return "REJECTED";
  return "DRAFT";
}

/**
 * Synchronises a published Course with the PublicCourse catalogue.
 *
 * sourceCourseId connects the original Course to its PublicCourse record.
 * Existing chapters and lessons are updated rather than deleted so that
 * existing student progress and sponsorship references are preserved.
 */
async function syncCourseToPublicCourse(tx, courseId) {
  const course = await tx.course.findUnique({
    where: { id: courseId },
    include: {
      category: { select: { name: true } },
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          lessons: {
            orderBy: { sortOrder: "asc" },
          },
        },
      },
    },
  });

  if (!course) {
    throw httpError(404, "Course not found while synchronising public catalogue.");
  }

  if (course.status !== "PUBLISHED") {
    return null;
  }

  const publicCourseData = {
    title: course.title,
    description: course.description,
    thumbnail: course.thumbnailUrl,
    category: course.category?.name || null,
    level: course.level || null,
    language: course.language || "English",
    price: course.price || 0,
    isFree: course.type === "FREE",
    status: "PUBLISHED",
    instructorId: course.instructorId,
  };

  const publicCourse = await tx.publicCourse.upsert({
    where: {
      sourceCourseId: course.id,
    },
    update: publicCourseData,
    create: {
      ...publicCourseData,
      sourceCourseId: course.id,
    },
  });

  // Synchronise modules as public course chapters.
  for (let moduleIndex = 0; moduleIndex < course.modules.length; moduleIndex += 1) {
    const module = course.modules[moduleIndex];
    const chapterPosition = moduleIndex + 1;

    let chapter = await tx.publicCourseChapter.findFirst({
      where: {
        courseId: publicCourse.id,
        position: chapterPosition,
      },
    });

    if (chapter) {
      chapter = await tx.publicCourseChapter.update({
        where: { id: chapter.id },
        data: {
          title: module.title,
          position: chapterPosition,
        },
      });
    } else {
      chapter = await tx.publicCourseChapter.create({
        data: {
          courseId: publicCourse.id,
          title: module.title,
          position: chapterPosition,
        },
      });
    }

    // Synchronise lessons without deleting existing progress records.
    for (let lessonIndex = 0; lessonIndex < module.lessons.length; lessonIndex += 1) {
      const lesson = module.lessons[lessonIndex];
      const lessonPosition = lessonIndex + 1;

      const lessonData = {
        title: lesson.title,
        description: null,
        content: lesson.content || null,
        videoUrl: lesson.videoUrl || null,
        position: lessonPosition,
      };

      const existingLesson = await tx.publicCourseLesson.findFirst({
        where: {
          chapterId: chapter.id,
          position: lessonPosition,
        },
      });

      if (existingLesson) {
        await tx.publicCourseLesson.update({
          where: { id: existingLesson.id },
          data: lessonData,
        });
      } else {
        await tx.publicCourseLesson.create({
          data: {
            ...lessonData,
            chapterId: chapter.id,
          },
        });
      }
    }
  }

  return publicCourse;
}

/**
 * Updates an already-linked public course when its original Course
 * is moved to another status.
 */
async function syncLinkedPublicCourseStatus(tx, courseId, courseStatus) {
  const publicCourse = await tx.publicCourse.findUnique({
    where: {
      sourceCourseId: courseId,
    },
  });

  if (!publicCourse) return null;

  return tx.publicCourse.update({
    where: {
      id: publicCourse.id,
    },
    data: {
      status: getPublicCourseStatus(courseStatus),
    },
  });
}

// ----- Categories -----

export async function listCategories() {
  return prisma.courseCategory.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { courses: true } } },
  });
}

export async function createCategory(body) {
  const name = body.name?.trim();
  if (!name || name.length < 2) throw httpError(400, "Category name is required (min 2 chars).");
  const slug = slugify(name);

  const dup = await prisma.courseCategory.findFirst({
    where: { OR: [{ name: { equals: name, mode: "insensitive" } }, { slug }] },
  });
  if (dup) throw httpError(409, "A category with this name already exists.");

  return prisma.courseCategory.create({
    data: {
      name,
      slug,
      description: body.description?.trim() || null,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    },
  });
}

export async function updateCategory(id, body) {
  const existing = await prisma.courseCategory.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Category not found.");

  const data = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (name.length < 2) throw httpError(400, "Category name must be at least 2 characters.");
    const slug = slugify(name);
    const dup = await prisma.courseCategory.findFirst({
      where: { id: { not: id }, OR: [{ name: { equals: name, mode: "insensitive" } }, { slug }] },
    });
    if (dup) throw httpError(409, "Another category already uses this name.");
    data.name = name;
    data.slug = slug;
  }
  if (body.description !== undefined) data.description = body.description?.trim() || null;
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);

  return prisma.courseCategory.update({ where: { id }, data });
}

export async function deleteCategory(id) {
  const existing = await prisma.courseCategory.findUnique({
    where: { id },
    include: { _count: { select: { courses: true } } },
  });
  if (!existing) throw httpError(404, "Category not found.");
  if (existing._count.courses > 0) {
    throw httpError(409, "Category is assigned to existing courses. Reassign or deactivate it instead.");
  }
  await prisma.courseCategory.delete({ where: { id } });
  return { id, deleted: true };
}

// ----- Courses -----

export async function listCourses(query) {
  const { page, limit, skip } = parsePagination(query);
  const createdAt = parseDateRange(query.from, query.to, "createdAt");
  const orderBy = parseSort(query.sortBy, query.sortOrder, ["title", "price", "status", "createdAt"]);

  const where = {};
  if (query.status) {
    const s = String(query.status).trim().toUpperCase();
    if (!COURSE_STATUSES.includes(s)) throw httpError(400, `Invalid status. Allowed: ${COURSE_STATUSES.join(", ")}`);
    where.status = s;
  }
  if (query.type) {
    const t = String(query.type).trim().toUpperCase();
    if (!COURSE_TYPES.includes(t)) throw httpError(400, "Invalid course type.");
    where.type = t;
  }
  if (query.categoryId) where.categoryId = String(query.categoryId);
  if (query.instructorId) where.instructorId = String(query.instructorId);
  if (query.instructorOnly) {
    where.instructor = { is: { role: { in: ["INSTRUCTOR", "TEACHER"] } } };
  }
  if (query.institutionId) where.institutionId = String(query.institutionId);
  if (query.scope === "institution") where.institutionId = { not: null };
  if (query.scope === "public") where.institutionId = null;
  if (createdAt) where.createdAt = createdAt;

  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { instructor: { name: { contains: q, mode: "insensitive" } } },
      { institution: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.course.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: courseInclude(),
    }),
    prisma.course.count({ where }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function listPendingCourses(query) {
  return listCourses({
    ...query,
    limit: query?.limit || 100,
    status: "PENDING",
    instructorOnly: true,
  });
}

export async function listEligibleInstructors(institutionId = null) {
  const cleanInstId = institutionId ? String(institutionId).trim() : null;

  if (!cleanInstId) {
    return prisma.user.findMany({
      where: {
        role: "INSTRUCTOR",
        status: "ACTIVE",
        isActive: true,
        OR: [
          { teacherProfile: { is: null } },
          { teacherProfile: { is: { institutionId: null, applicationStatus: "APPROVED" } } },
        ],
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        teacherProfile: {
          select: { specialization: true, institutionId: true, applicationStatus: true },
        },
      },
    });
  }

  const inst = await prisma.institution.findUnique({
    where: { id: cleanInstId },
    select: { id: true, name: true },
  });
  if (!inst) throw httpError(404, "Selected institution not found.");

  return prisma.user.findMany({
    where: {
      role: "TEACHER",
      status: "ACTIVE",
      isActive: true,
      teacherProfile: { is: { institutionId: cleanInstId } },
    },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      teacherProfile: {
        select: { specialization: true, institutionId: true, applicationStatus: true },
      },
    },
  });
}

async function assertEligibleCourseInstructor(instructorId, institutionId = null) {
  const cleanInstId = institutionId ? String(institutionId).trim() : null;

  if (cleanInstId) {
    const inst = await prisma.institution.findUnique({
      where: { id: cleanInstId },
      select: { id: true },
    });
    if (!inst) throw httpError(404, "Institution not found.");
  }

  const instructor = await prisma.user.findUnique({
    where: { id: instructorId },
    select: {
      id: true,
      name: true,
      role: true,
      status: true,
      isActive: true,
      teacherProfile: {
        select: { institutionId: true, applicationStatus: true },
      },
    },
  });

  if (!instructor) {
    throw httpError(404, "Assigned instructor not found.");
  }

  if (!cleanInstId) {
    if (instructor.role !== "INSTRUCTOR" || instructor.teacherProfile?.institutionId) {
      throw httpError(
        400,
        "Public courses can only be assigned to approved public instructors (not institution teachers)."
      );
    }
    if (
      !instructor.isActive ||
      instructor.status !== "ACTIVE" ||
      (instructor.teacherProfile && instructor.teacherProfile.applicationStatus !== "APPROVED")
    ) {
      throw httpError(400, "Assigned public instructor account must be active and approved.");
    }
  } else {
    if (instructor.role !== "TEACHER" || instructor.teacherProfile?.institutionId !== cleanInstId) {
      throw httpError(
        400,
        "Institution courses can only be assigned to teachers belonging to the selected institution."
      );
    }
    if (!instructor.isActive || instructor.status !== "ACTIVE") {
      throw httpError(400, "Assigned institution teacher account must be active.");
    }
  }

  return instructor;
}

export async function saveCourseUpload({ fileName, mimeType, kind = "document", buffer }) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw httpError(400, "Uploaded file is empty.");
  }

  const originalName = path.basename(String(fileName || "file").trim()) || "file";
  const ext = path.extname(originalName).toLowerCase();
  const normalizedMime = String(mimeType || "").split(";")[0].trim().toLowerCase();

  let resolvedKind = String(kind || "document").trim().toLowerCase();
  if (!UPLOAD_RULES[resolvedKind]) {
    if (UPLOAD_RULES.image.exts.has(ext) || UPLOAD_RULES.image.mimes.has(normalizedMime)) resolvedKind = "image";
    else if (UPLOAD_RULES.video.exts.has(ext) || UPLOAD_RULES.video.mimes.has(normalizedMime)) resolvedKind = "video";
    else resolvedKind = "document";
  }

  const rule = UPLOAD_RULES[resolvedKind];
  const extValid = ext && rule.exts.has(ext);
  const mimeValid = normalizedMime && rule.mimes.has(normalizedMime);
  if (!extValid && !mimeValid) {
    throw httpError(400, rule.label);
  }
  if (buffer.length > rule.maxBytes) {
    throw httpError(400, rule.label);
  }

  const finalExt = extValid
    ? ext
    : Object.entries(MIME_BY_EXT).find(([, m]) => m === normalizedMime)?.[0] || "";
  if (!finalExt) {
    throw httpError(400, rule.label);
  }

  await fs.mkdir(COURSE_UPLOAD_DIR, { recursive: true });
  const storedName = `${crypto.randomUUID()}${finalExt}`;
  await fs.writeFile(path.join(COURSE_UPLOAD_DIR, storedName), buffer);

  return {
    fileName: originalName,
    storedName,
    mimeType: normalizedMime || MIME_BY_EXT[finalExt] || "application/octet-stream",
    sizeBytes: buffer.length,
    kind: resolvedKind,
    fileUrl: `/api/public/course-files/${storedName}`,
  };
}

export async function getCourseById(id) {
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      ...courseInclude(),
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          lessons: { orderBy: { sortOrder: "asc" } },
        },
      },
      materials: { orderBy: { createdAt: "asc" } },
      quizzes: {
        orderBy: { createdAt: "asc" },
        include: {
          questions: { orderBy: { sortOrder: "asc" } },
        },
      },
      assignments: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!course) throw httpError(404, "Course not found.");
  return course;
}

export async function createCourse(body, actorId, options = {}) {
  const title = body.title?.trim();
  const description = body.description?.trim();
  const type = String(body.type || "PAID").trim().toUpperCase();
  const price = type === "FREE" ? 0 : Number(body.price);
  const durationHours = Number(body.durationHours ?? body.hours ?? 0);
  const language = body.language?.trim() || "English";
  const thumbnailUrl = body.thumbnailUrl?.trim() || null;
  const instructorId = body.instructorId;

  const requestedStatus = body.status ? String(body.status).trim().toUpperCase() : null;
  const initialStatus = options.forcePending
    ? "PENDING"
    : requestedStatus && COURSE_STATUSES.includes(requestedStatus)
    ? requestedStatus
    : options.defaultStatus || "PUBLISHED";

  if (!title || title.length < 3) throw httpError(400, "Course title must be at least 3 characters.");
  if (!description || description.length < 15) throw httpError(400, "Course description must be at least 15 characters.");
  if (!COURSE_TYPES.includes(type)) throw httpError(400, "Course type must be FREE or PAID.");
  if (type === "PAID" && (!(price > 0) || Number.isNaN(price))) throw httpError(400, "Paid courses require price > 0.");
  if (!(durationHours > 0) || Number.isNaN(durationHours)) throw httpError(400, "Duration in hours must be > 0.");
  if (!instructorId) throw httpError(400, "An instructor must be assigned to the course.");

  const targetInstitutionId = body.institutionId ? String(body.institutionId).trim() : null;
  await assertEligibleCourseInstructor(instructorId, targetInstitutionId);

  await assertCourseCreationWithinLimit({
    instructorId,
    institutionId: targetInstitutionId,
  });

  return prisma.$transaction(async (tx) => {
    let categoryId = body.categoryId || null;
    if (!categoryId && body.category?.trim()) {
      const catName = body.category.trim();
      const slug = slugify(catName);
      const cat = await tx.courseCategory.upsert({
        where: { slug },
        update: {},
        create: { name: catName, slug },
      });
      categoryId = cat.id;
    }

    const modulesInput = Array.isArray(body.modules) ? body.modules : [];
    const materialsInput = Array.isArray(body.materials) ? body.materials : [];
    const assignmentsInput = Array.isArray(body.assignments) ? body.assignments : [];
    const quizzesInput = Array.isArray(body.quizzes) ? body.quizzes : [];

    const created = await tx.course.create({
      data: {
        title,
        description,
        categoryId,
        type,
        price,
        durationHours,
        language,
        thumbnailUrl,
        status: initialStatus,
        learnOutcomes: Array.isArray(body.learnOutcomes) ? body.learnOutcomes : [],
        institutionId: body.institutionId || null,
        instructorId,
        createdById: actorId,
        modules: modulesInput.length
          ? {
              create: modulesInput.map((m, idx) => ({
                title: String(m.title || `Module ${idx + 1}`).trim(),
                description: m.description ? String(m.description).trim() : null,
                sortOrder: idx + 1,
                lessons: Array.isArray(m.lessons) && m.lessons.length
                  ? {
                      create: m.lessons.map((l, lIdx) => ({
                        title: typeof l === "string" ? l.trim() : String(l.title || `Lesson ${lIdx + 1}`).trim(),
                        type: typeof l === "object" && l.type ? String(l.type).trim().toUpperCase() : "VIDEO",
                        content: typeof l === "object" ? l.content?.trim() || null : null,
                        videoUrl: typeof l === "object" ? l.videoUrl?.trim() || null : null,
                        resourceUrl: typeof l === "object" ? l.resourceUrl?.trim() || null : null,
                        durationMinutes: typeof l === "object" ? Math.max(0, Number(l.durationMinutes || 0)) : 0,
                        sortOrder: lIdx + 1,
                      })),
                    }
                  : undefined,
              })),
            }
          : undefined,
      },
      include: {
        modules: { orderBy: { sortOrder: "asc" } },
      },
    });

    const resolveModuleId = (item) => {
      if (item.moduleId) return String(item.moduleId);
      if (item.moduleIndex !== undefined && item.moduleIndex !== null && item.moduleIndex !== "") {
        const mod = created.modules[Number(item.moduleIndex)];
        if (mod) return mod.id;
      }
      return null;
    };

    const validMaterials = materialsInput.filter((mat) => mat && (mat.name?.trim() || mat.fileUrl?.trim()));
    if (validMaterials.length) {
      await tx.courseMaterial.createMany({
        data: validMaterials.map((mat) => ({
          courseId: created.id,
          moduleId: resolveModuleId(mat),
          name: String(mat.name || "Learning Material").trim(),
          fileType: String(mat.fileType || mat.type || "DOCUMENT").trim(),
          fileUrl: mat.fileUrl ? String(mat.fileUrl).trim() : null,
        })),
      });
    }

    const validAssignments = assignmentsInput.filter((a) => a && a.title?.trim());
    if (validAssignments.length) {
      await tx.courseAssignment.createMany({
        data: validAssignments.map((a) => ({
          courseId: created.id,
          moduleId: resolveModuleId(a),
          title: a.title.trim(),
          description: a.description?.trim() || null,
          dueDate: a.dueDate ? new Date(a.dueDate) : null,
          points: Number(a.points ?? a.maxMarks) > 0 ? Number(a.points ?? a.maxMarks) : 20,
          attachmentUrl: a.attachmentUrl?.trim() || null,
          questions: Array.isArray(a.questions)
            ? a.questions
                .filter((q) => q && String(q.question || q.prompt || "").trim())
                .map((q, idx) => ({
                  id: q.id || `q-${idx + 1}`,
                  question: String(q.question || q.prompt || "").trim(),
                  instructions: q.instructions ? String(q.instructions).trim() : "",
                  marks: Number(q.marks) > 0 ? Number(q.marks) : 5,
                }))
            : [],
        })),
      });
    }

    const validQuizzes = quizzesInput.filter((q) => q && q.title?.trim());
    for (const q of validQuizzes) {
      const questions = (Array.isArray(q.questions) ? q.questions : []).filter(
        (qq) => qq && qq.question?.trim()
      );
      const computedMarks = questions.reduce(
        (sum, qq) => sum + (Number(qq.marks) > 0 ? Number(qq.marks) : 1),
        0
      );
      const totalMarks =
        questions.length > 0 ? computedMarks : Number(q.totalMarks) > 0 ? Number(q.totalMarks) : 100;

      await tx.courseQuiz.create({
        data: {
          courseId: created.id,
          moduleId: resolveModuleId(q),
          title: q.title.trim(),
          questionCount: questions.length,
          totalMarks,
          questions: questions.length
            ? {
                create: questions.map((qq, qIdx) => {
                  const rawType = String(qq.type || "MCQ").trim().toUpperCase();
                  const qType = QUESTION_TYPES.includes(rawType) ? rawType : "MCQ";
                  const options =
                    qType === "TRUE_FALSE"
                      ? ["True", "False"]
                      : Array.isArray(qq.options)
                      ? qq.options.map((o) => String(o || "").trim()).filter(Boolean)
                      : [];
                  return {
                    question: qq.question.trim(),
                    type: qType,
                    options,
                    correctAnswer: qq.correctAnswer ? String(qq.correctAnswer).trim() : null,
                    marks: Number(qq.marks) > 0 ? Number(qq.marks) : 1,
                    sortOrder: qIdx + 1,
                  };
                }),
              }
            : undefined,
        },
      });
    }

    if (initialStatus === "PUBLISHED") {
      await syncCourseToPublicCourse(tx, created.id);
    }

    return tx.course.findUnique({
      where: { id: created.id },
      include: {
        ...courseInclude(),
        modules: {
          orderBy: { sortOrder: "asc" },
          include: { lessons: { orderBy: { sortOrder: "asc" } } },
        },
        materials: { orderBy: { createdAt: "asc" } },
        quizzes: {
          orderBy: { createdAt: "asc" },
          include: { questions: { orderBy: { sortOrder: "asc" } } },
        },
        assignments: { orderBy: { createdAt: "asc" } },
      },
    });
  }, { maxWait: 10000, timeout: 25000 });
}

export async function updateCourse(id, body) {
  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Course not found.");

  const data = {};
  if (body.title !== undefined) {
    if (body.title.trim().length < 3) throw httpError(400, "Title must be at least 3 characters.");
    data.title = body.title.trim();
  }
  if (body.description !== undefined) {
    if (body.description.trim().length < 15) throw httpError(400, "Description must be at least 15 characters.");
    data.description = body.description.trim();
  }
  if (body.type !== undefined) {
    const type = String(body.type).trim().toUpperCase();
    if (!COURSE_TYPES.includes(type)) throw httpError(400, "Invalid course type.");
    data.type = type;
    if (type === "FREE") data.price = 0;
  }
  if (body.price !== undefined && (data.type || existing.type) === "PAID") {
    const price = Number(body.price);
    if (!(price > 0)) throw httpError(400, "Price must be > 0 for paid courses.");
    data.price = price;
  }
  if (body.durationHours !== undefined) {
    const h = Number(body.durationHours);
    if (!(h > 0)) throw httpError(400, "Duration must be > 0.");
    data.durationHours = h;
  }
  if (body.language !== undefined) data.language = body.language?.trim() || "English";
  if (body.thumbnailUrl !== undefined) data.thumbnailUrl = body.thumbnailUrl?.trim() || null;

  const targetInstitutionId =
    body.institutionId !== undefined ? (body.institutionId || null) : existing.institutionId;
  const targetInstructorId =
    body.instructorId !== undefined ? body.instructorId : existing.instructorId;

  if (body.institutionId !== undefined || body.instructorId !== undefined) {
    if (!targetInstructorId) {
      throw httpError(400, "An instructor must be assigned to the course.");
    }
    await assertEligibleCourseInstructor(targetInstructorId, targetInstitutionId);
    data.institutionId = targetInstitutionId;
    data.instructorId = targetInstructorId;
  }

  if (body.categoryId !== undefined) {
    data.categoryId = body.categoryId || null;
  } else if (body.category !== undefined && body.category?.trim()) {
    const catName = body.category.trim();
    const slug = slugify(catName);
    const cat = await prisma.courseCategory.upsert({
      where: { slug },
      update: {},
      create: { name: catName, slug },
    });
    data.categoryId = cat.id;
  }
  if (Array.isArray(body.learnOutcomes)) data.learnOutcomes = body.learnOutcomes;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.course.update({
      where: { id },
      data,
      include: courseInclude(),
    });

    if (updated.status === "PUBLISHED") {
      await syncCourseToPublicCourse(tx, id);
    }

    return updated;
  });
}

export async function approveCourse(id) {
  const course = await prisma.course.findUnique({
    where: { id },
    include: { instructor: true },
  });
  if (!course) throw httpError(404, "Course not found.");
  if (!course.instructor) throw httpError(400, "Course must be assigned to an instructor before publishing.");

  const actionUrl =
    course.instructor.role === "INSTRUCTOR"
      ? `/instructor/courses/${id}`
      : "/teacher/dashboard";

  const { updated, notif } = await prisma.$transaction(async (tx) => {
    const updatedCourse = await tx.course.update({
      where: { id },
      data: { status: "PUBLISHED", reviewNote: null },
      include: courseInclude(),
    });

    await syncCourseToPublicCourse(tx, id);

    const createdNotif = await tx.notification.create({
      data: {
        recipientId: course.instructorId,
        title: `Course Approved: ${course.title}`,
        message: `Your course "${course.title}" has been approved by Super Admin and is now live. You can now manage its lessons, videos, documents, quizzes, and assignments.`,
        type: "ANNOUNCEMENT",
        eventKey: "COURSE_APPROVED",
        actorName: "Super Admin",
        actorRole: "SUPER_ADMIN",
        requestStatus: "APPROVED",
        metadata: {
          courseId: id,
          courseTitle: course.title,
          status: "PUBLISHED",
        },
        actionUrl,
      },
    });

    return { updated: updatedCourse, notif: createdNotif };
  });

  emitToRecipient(course.instructorId, { event: "notification", data: notif });
  emitToRecipient(course.instructorId, {
    event: "refresh",
    data: { courseId: id, status: "PUBLISHED" },
  });
  await syncSuperAdminCourseNotification({ courseId: id, nextStatus: "APPROVED" });

  return updated;
}

export async function rejectOrRequestChanges(id, nextStatus, reason) {
  const note = String(reason || "").trim();
  if (note.length < 10) {
    throw httpError(400, "Provide feedback/reason of at least 10 characters for the instructor.");
  }

  if (!["REJECTED", "CHANGES_REQUESTED"].includes(nextStatus)) {
    throw httpError(400, "Invalid rejection or review status.");
  }

  const existing = await prisma.course.findUnique({
    where: { id },
    include: { instructor: { select: { id: true, name: true, role: true } } },
  });
  if (!existing) throw httpError(404, "Course not found.");

  const isRejected = nextStatus === "REJECTED";
  const actionUrl =
    existing.instructor?.role === "INSTRUCTOR"
      ? `/instructor/courses/${id}`
      : "/teacher/dashboard";

  const { updated, notif } = await prisma.$transaction(async (tx) => {
    const updatedCourse = await tx.course.update({
      where: { id },
      data: { status: nextStatus, reviewNote: note },
      include: courseInclude(),
    });

    await syncLinkedPublicCourseStatus(tx, id, nextStatus);

    const createdNotif = await tx.notification.create({
      data: {
        recipientId: existing.instructorId,
        title: isRejected
          ? `Course Rejected: ${existing.title}`
          : `Modifications Requested: ${existing.title}`,
        message: isRejected
          ? `Your course "${existing.title}" was rejected. Reason: ${note}`
          : `Super Admin requested changes for "${existing.title}": ${note}`,
        type: "ANNOUNCEMENT",
        eventKey: isRejected ? "COURSE_REJECTED" : "COURSE_CHANGES_REQUESTED",
        actorName: "Super Admin",
        actorRole: "SUPER_ADMIN",
        requestStatus: nextStatus,
        metadata: {
          courseId: id,
          courseTitle: existing.title,
          status: nextStatus,
          reviewNote: note,
        },
        actionUrl,
      },
    });

    return { updated: updatedCourse, notif: createdNotif };
  });

  emitToRecipient(existing.instructorId, { event: "notification", data: notif });
  emitToRecipient(existing.instructorId, {
    event: "refresh",
    data: { courseId: id, status: nextStatus, reviewNote: note },
  });
  await syncSuperAdminCourseNotification({ courseId: id, nextStatus });

  return updated;
}

export async function updateCourseStatus(id, status) {
  const nextStatus = String(status || "").trim().toUpperCase();
  if (!COURSE_STATUSES.includes(nextStatus)) {
    throw httpError(400, `Invalid status. Allowed: ${COURSE_STATUSES.join(", ")}`);
  }

  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Course not found.");

  return prisma.$transaction(async (tx) => {
    const updated = await tx.course.update({
      where: { id },
      data: { status: nextStatus },
      include: courseInclude(),
    });

    if (nextStatus === "PUBLISHED") {
      await syncCourseToPublicCourse(tx, id);
    } else {
      await syncLinkedPublicCourseStatus(tx, id, nextStatus);
    }

    return updated;
  });
}

export async function deleteCourse(id) {
  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) throw httpError(404, "Course not found.");

  return prisma.$transaction(async (tx) => {
    // Keep the public course and its existing enrolment records safe,
    // but prevent a deleted source course from remaining publicly available.
    await syncLinkedPublicCourseStatus(tx, id, "DRAFT");

    await tx.course.delete({
      where: { id },
    });

    return { id, deleted: true };
  });
}
export async function syncAllPublishedCoursesToPublicCatalogue() {
  const courses = await prisma.course.findMany({
    where: {
      status: "PUBLISHED",
    },
    select: {
      id: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  let synced = 0;
  const failed = [];

  for (const course of courses) {
    try {
      await prisma.$transaction(async (tx) => {
        await syncCourseToPublicCourse(tx, course.id);
      });

      synced += 1;
    } catch (error) {
      failed.push({
        courseId: course.id,
        message: error.message,
      });
    }
  }

  return {
    totalPublishedCourses: courses.length,
    synced,
    failed,
  };
}