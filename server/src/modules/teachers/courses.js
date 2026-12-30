
import { prisma } from "../../config/database.js";
import { assertCourseCreationWithinLimit } from "../superadmin/plans/subscriptionAccess.service.js";

function createError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function getTeacher(userId) {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { id: true, institutionId: true },
  });

  if (!teacher) {
    throw createError("Teacher profile not found.", 404);
  }

  return teacher;
}

const courseInclude = {
  teaching: {
    include: {
      subject: true,
      section: {
        include: {
          classLevel: true,
        },
      },
    },
  },
  chapters: {
    orderBy: { position: "asc" },
    include: {
      lessons: {
        orderBy: { position: "asc" },
        include: {
          materials: {
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  },
};

// =============================================
// LIST TEACHER COURSES
// =============================================

export async function listCourses(req, res, next) {
  try {
    const teacher = await getTeacher(req.user.id);

    const courses = await prisma.teacherCourse.findMany({
      where: {
        teacherId: teacher.id,
      },
      include: courseInclude,
      orderBy: {
        updatedAt: "desc",
      },
    });

    res.json(courses);
  } catch (error) {
    next(error);
  }
}

// =============================================
// CREATE COURSE
// =============================================

export async function createCourse(req, res, next) {
  try {
    const teacher = await getTeacher(req.user.id);

    const {
      title,
      description,
      thumbnail,
      teachingId,
      assignmentId,
    } = req.body;

    const selectedTeachingId = teachingId || assignmentId;

    if (!title?.trim()) {
      throw createError("Course title is required.");
    }

    if (!selectedTeachingId) {
      throw createError("Please select an assigned class and subject.");
    }

    if (teacher.institutionId) {
      await assertCourseCreationWithinLimit({ institutionId: teacher.institutionId });
    }

    const teaching = await prisma.teacherSubject.findFirst({
      where: {
        id: selectedTeachingId,
        teacherId: teacher.id,
      },
    });

    if (!teaching) {
      throw createError(
        "The selected class or subject is not assigned to you.",
        403
      );
    }

    const course = await prisma.teacherCourse.create({
      data: {
        title: title.trim(),
        description: description?.trim() || "",
        thumbnail: thumbnail || null,
        teacherId: teacher.id,
        teachingId: teaching.id,
      },
      include: courseInclude,
    });

    res.status(201).json({
      message: "Course created successfully.",
      course,
    });
  } catch (error) {
    next(error);
  }
}

// =============================================
// UPDATE COURSE
// =============================================

export async function updateCourse(req, res, next) {
  try {
    const teacher = await getTeacher(req.user.id);

    const { id } = req.params;
    const { title, description, thumbnail } = req.body;

    const existing = await prisma.teacherCourse.findFirst({
      where: {
        id,
        teacherId: teacher.id,
      },
    });

    if (!existing) {
      throw createError("Course not found.", 404);
    }

    const course = await prisma.teacherCourse.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && {
          description: description.trim(),
        }),
        ...(thumbnail !== undefined && { thumbnail }),
      },
      include: courseInclude,
    });

    res.json({
      message: "Course updated successfully.",
      course,
    });
  } catch (error) {
    next(error);
  }
}

// =============================================
// DELETE COURSE
// =============================================

export async function deleteCourse(req, res, next) {
  try {
    const teacher = await getTeacher(req.user.id);

    const existing = await prisma.teacherCourse.findFirst({
      where: {
        id: req.params.id,
        teacherId: teacher.id,
      },
    });

    if (!existing) {
      throw createError("Course not found.", 404);
    }

    await prisma.teacherCourse.delete({
      where: { id: existing.id },
    });

    res.json({
      message: "Course deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}

// =============================================
// ADD CHAPTER
// =============================================

export async function createChapter(req, res, next) {
  try {
    const teacher = await getTeacher(req.user.id);

    const { id: courseId } = req.params;
    const { title } = req.body;

    if (!title?.trim()) {
      throw createError("Chapter title is required.");
    }

    const course = await prisma.teacherCourse.findFirst({
      where: {
        id: courseId,
        teacherId: teacher.id,
      },
    });

    if (!course) {
      throw createError("Course not found.", 404);
    }

    const lastChapter = await prisma.courseChapter.findFirst({
      where: { courseId },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const chapter = await prisma.courseChapter.create({
      data: {
        title: title.trim(),
        courseId,
        position: (lastChapter?.position ?? -1) + 1,
      },
      include: {
        lessons: true,
      },
    });

    res.status(201).json({
      message: "Chapter added successfully.",
      chapter,
    });
  } catch (error) {
    next(error);
  }
}

// =============================================
// ADD LESSON
// =============================================

export async function createCourseLesson(req, res, next) {
  try {
    const teacher = await getTeacher(req.user.id);

    const { chapterId } = req.params;

    const {
      title,
      description,
      content,
      videoUrl,
      position,
    } = req.body;

    if (!title?.trim()) {
      throw createError("Lesson title is required.");
    }

    const chapter = await prisma.courseChapter.findFirst({
      where: {
        id: chapterId,
        course: {
          teacherId: teacher.id,
        },
      },
    });

    if (!chapter) {
      throw createError("Chapter not found.", 404);
    }

    const lastLesson = await prisma.teacherCourseLesson.findFirst({
      where: { chapterId },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const lesson = await prisma.teacherCourseLesson.create({
      data: {
        title: title.trim(),
        description: description || null,
        content: content || null,
        videoUrl: videoUrl || null,
        chapterId,
        position:
          Number.isInteger(position)
            ? position
            : (lastLesson?.position ?? -1) + 1,
      },
      include: {
        materials: true,
      },
    });

    res.status(201).json({
      message: "Lesson added successfully.",
      lesson,
    });
  } catch (error) {
    next(error);
  }
}

// =============================================
// ADD LESSON MATERIAL
// =============================================

export async function createLessonMaterial(req, res, next) {
  try {
    const teacher = await getTeacher(req.user.id);

    const { lessonId } = req.params;

    const {
      title,
      fileUrl,
      url,
      fileType,
    } = req.body;

    const materialUrl = fileUrl || url;

    if (!title?.trim() || !materialUrl) {
      throw createError("Material title and file URL are required.");
    }

    const lesson = await prisma.teacherCourseLesson.findFirst({
      where: {
        id: lessonId,
        chapter: {
          course: {
            teacherId: teacher.id,
          },
        },
      },
    });

    if (!lesson) {
      throw createError("Lesson not found.", 404);
    }

    const material = await prisma.teacherCourseMaterial.create({
      data: {
        title: title.trim(),
        fileUrl: materialUrl,
        fileType: fileType || null,
        lessonId,
      },
    });

    res.status(201).json({
      message: "Learning material added successfully.",
      material,
    });
  } catch (error) {
    next(error);
  }
}

// =============================================
// PUBLISH COURSE
// =============================================

export async function publishCourse(req, res, next) {
  try {
    const teacher = await getTeacher(req.user.id);

    const course = await prisma.teacherCourse.findFirst({
      where: {
        id: req.params.id,
        teacherId: teacher.id,
      },
      include: {
        chapters: {
          include: {
            lessons: true,
          },
        },
      },
    });

    if (!course) {
      throw createError("Course not found.", 404);
    }

    if (course.chapters.length === 0) {
      throw createError("Add at least one chapter before publishing.");
    }

    const hasLessons = course.chapters.some(
      (chapter) => chapter.lessons.length > 0
    );

    if (!hasLessons) {
      throw createError("Add at least one lesson before publishing.");
    }

    const updatedCourse = await prisma.teacherCourse.update({
      where: { id: course.id },
      data: {
        status: "PUBLISHED",
      },
      include: courseInclude,
    });

    res.json({
      message: "Course published successfully.",
      course: updatedCourse,
    });
  } catch (error) {
    next(error);
  }
}

// =============================================
// STUDENT: LIST PUBLISHED ACADEMIC COURSES
// =============================================

export async function listStudentAcademicCourses(req, res, next) {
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
      throw createError("Student profile not found.", 404);
    }

    if (!student.sectionId) {
      return res.json([]);
    }

    const courses = await prisma.teacherCourse.findMany({
      where: {
        status: "PUBLISHED",
        teaching: {
          sectionId: student.sectionId,
        },
      },

      include: {
        teaching: {
          include: {
            subject: true,
            section: {
              include: {
                classLevel: true,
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

        chapters: {
          orderBy: {
            position: "asc",
          },

          include: {
            lessons: {
              orderBy: {
                position: "asc",
              },

              include: {
                materials: {
                  orderBy: {
                    createdAt: "asc",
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

    const result = courses.map((course) => ({
      id: course.id,
      title: course.title,
      description: course.description,
      thumbnail: course.thumbnail,
      status: course.status,
      createdAt: course.createdAt,

      subject: course.teaching.subject.name,

      teacher: [
        course.teaching.teacher.user.firstName,
        course.teaching.teacher.user.lastName,
      ]
        .filter(Boolean)
        .join(" "),

      className: course.teaching.section.classLevel.name,
      section: course.teaching.section.name,

      chapters: course.chapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        position: chapter.position,

        lessons: chapter.lessons.map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          content: lesson.content,
          videoUrl: lesson.videoUrl,
          position: lesson.position,

          materials: lesson.materials,
        })),
      })),
    }));

    res.json(result);
  } catch (error) {
    next(error);
  }
}
