import { prisma } from "../../config/database.js";

export const getUserCertificates = async (userId, role) => {
  const certificates = await prisma.publicCourseCertificate.findMany({
    where: {
      userId,
      user: {
        role,
      },
    },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          description: true,
          thumbnail: true,
          instructor: {
            select: {
              id: true,
              name: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      },
    },
    orderBy: {
      issuedAt: "desc",
    },
  });

  return certificates.map((certificate) => {
    const instructor = certificate.course.instructor;

    return {
      id: certificate.id,
      certificateNumber: certificate.certificateNumber,
      issuedAt: certificate.issuedAt,
      course: {
        id: certificate.course.id,
        title: certificate.course.title,
        description: certificate.course.description,
        thumbnail: certificate.course.thumbnail,
      },
      instructorName:
        instructor.name ||
        `${instructor.firstName || ""} ${instructor.lastName || ""}`.trim() ||
        "Course Instructor",
    };
  });
};

export const getCertificateById = async (
  userId,
  certificateId,
  role
) => {
  const certificate = await prisma.publicCourseCertificate.findFirst({
    where: {
      id: certificateId,
      userId,
      user: {
        role,
      },
    },
    include: {
      user: {
        select: {
          name: true,
          firstName: true,
          lastName: true,
        },
      },
      course: {
        include: {
          instructor: {
            select: {
              name: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      },
    },
  });

  if (!certificate) {
    return null;
  }

  const instructor = certificate.course.instructor;

  return {
    id: certificate.id,
    certificateNumber: certificate.certificateNumber,
    issuedAt: certificate.issuedAt,

    learnerName:
      certificate.user.name ||
      `${certificate.user.firstName || ""} ${certificate.user.lastName || ""}`.trim(),

    courseTitle: certificate.course.title,

    instructorName:
      instructor.name ||
      `${instructor.firstName || ""} ${instructor.lastName || ""}`.trim() ||
      "Course Instructor",
  };
};