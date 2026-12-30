import { prisma } from "../config/database.js";
import { DEFAULTS } from "../modules/institutions/permissionDefaults.js";

const COLUMN = {
  view: "canView",
  add: "canAdd",
  edit: "canEdit",
  delete: "canDelete",
};

// --------------------------------------------------
// CHECK TEACHER PERMISSION
// --------------------------------------------------

async function check(
  req,
  res,
  next,
  section,
  teacher,
  role,
  module,
  action
) {
  if (!role) {
    return res.status(403).json({
      message: "You are not assigned to this class",
    });
  }

  // Subject Teachers must never access attendance.
  // This restriction overrides previously saved permission records.
  if (module === "attendance" && role !== "CLASS_TEACHER") {
    return res.status(403).json({
      message:
        "Attendance access is available only to Class Teachers.",
    });
  }


  if (!COLUMN[action]) {
    return res.status(400).json({
      message: "Invalid permission action",
    });
  }

  const row = await prisma.rolePermission.findUnique({
    where: {
      institutionId_role_module: {
        institutionId: teacher.institutionId,
        role,
        module,
      },
    },
  });

  const defaults = DEFAULTS[role]?.[module] || {};

  // Module must be enabled.
  const enabled = row?.enabled ?? true;

  if (!enabled) {
    return res.status(403).json({
      message: "This module has been disabled by your institution.",
    });
  }

  // Check individual action permission.
  const allowed = row
    ? row[COLUMN[action]]
    : !!defaults[action];

  if (!allowed) {
    return res.status(403).json({
      message: `You do not have permission to ${action} in ${module}.`,
    });
  }

  req.teacher = teacher;
  req.teacherRole = role;

  next();
}

// --------------------------------------------------
// CLASS / SUBJECT TEACHER PERMISSION
// --------------------------------------------------

export const requireTeaching = (module, action) =>
  async (req, res, next) => {
    try {
      const teacher = await prisma.teacherProfile.findUnique({
        where: {
          userId: req.user.id,
        },
      });

      if (!teacher) {
        return res.status(403).json({
          message: "Teachers only",
        });
      }

      const teaching = await prisma.teacherSubject.findUnique({
        where: {
          id: req.params.teachingId,
        },
      });

      if (!teaching) {
        return res.status(404).json({
          message: "Class subject not found",
        });
      }

      const section = await prisma.section.findFirst({
        where: {
          id: teaching.sectionId,
          classLevel: {
            institutionId: teacher.institutionId,
          },
        },
      });

      if (!section) {
        return res.status(404).json({
          message: "Class not found",
        });
      }

      let role = null;

      if (section.classTeacherId === teacher.id) {
        role = "CLASS_TEACHER";
      } else if (teaching.teacherId === teacher.id) {
        role = "SUBJECT_TEACHER";
      }

      await check(
        req,
        res,
        next,
        section,
        teacher,
        role,
        module,
        action
      );
    } catch (err) {
      next(err);
    }
  };
