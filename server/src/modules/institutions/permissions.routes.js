import { Router } from "express";
import { prisma } from "../../config/database.js";
import {
  ROLES,
  MODULES,
  ACTIONS,
  DEFAULTS,
} from "./permissionDefaults.js";

const router = Router();

const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const handle = (fn) => async (req, res, next) => {
  try {
    const admin = await prisma.institutionAdminProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!admin) {
      throw fail("Institution admin profile not found", 404);
    }

    const result = await fn(req, admin.institutionId);

    res.json(result ?? { ok: true });
  } catch (err) {
    next(err);
  }
};

// --------------------------------------------------
// GET PERMISSIONS
// --------------------------------------------------

router.get(
  "/permissions",
  handle(async (req, institutionId) => {
    const rows = await prisma.rolePermission.findMany({
      where: { institutionId },
    });

    const result = {};
    const flatPermissions = [];

    for (const role of ROLES) {
      result[role] = {};

      for (const module of MODULES) {
        const row = rows.find(
          (item) =>
            item.role === role &&
            item.module === module
        );

        const defaults = DEFAULTS[role]?.[module] || {};

        const permission = {
          enabled: row?.enabled ?? true,
          view: row?.canView ?? !!defaults.view,
          add: row?.canAdd ?? !!defaults.add,
          edit: row?.canEdit ?? !!defaults.edit,
          delete: row?.canDelete ?? !!defaults.delete,
        };

        result[role][module] = permission;

        flatPermissions.push({
          role,
          module,
          enabled: permission.enabled,
          canView: permission.view,
          canAdd: permission.add,
          canEdit: permission.edit,
          canDelete: permission.delete,
        });
      }
    }

    // Return both formats for compatibility.
    return {
      permissions: flatPermissions,
      rolePermissions: result,
      ...result,
    };
  })
);

// --------------------------------------------------
// SAVE PERMISSIONS
// --------------------------------------------------

router.put(
  "/permissions",
  handle(async (req, institutionId) => {
    const body = req.body || {};

    let records = [];

    // New frontend format:
    // { permissions: [{ role, module, enabled, canView... }] }

    if (Array.isArray(body.permissions)) {
      records = body.permissions;
    }

    // Existing frontend format:
    // { role, permissions: { students: { view, add... } } }

    else if (
      typeof body.role === "string" &&
      body.permissions &&
      typeof body.permissions === "object"
    ) {
      records = MODULES.map((module) => {
        const permission = body.permissions[module] || {};

        return {
          role: body.role,
          module,
          enabled: permission.enabled ?? true,
          canView: permission.canView ?? permission.view,
          canAdd: permission.canAdd ?? permission.add,
          canEdit: permission.canEdit ?? permission.edit,
          canDelete: permission.canDelete ?? permission.delete,
        };
      });
    } else {
      throw fail("Invalid role or permissions");
    }

    if (!records.length) {
      throw fail("No permissions provided");
    }

    const operations = [];

    for (const item of records) {
      const {
        role,
        module,
        enabled = true,
      } = item;

      if (!ROLES.includes(role)) {
        throw fail(`Invalid role: ${role}`);
      }

      if (!MODULES.includes(module)) {
        throw fail(`Invalid module: ${module}`);
      }

      if (typeof enabled !== "boolean") {
        throw fail(`Invalid module status for ${module}`);
      }

      const canView = enabled
        ? !!(item.canView ?? item.view)
        : false;

      const canAdd = enabled
        ? !!(item.canAdd ?? item.add)
        : false;

      const canEdit = enabled
        ? !!(item.canEdit ?? item.edit)
        : false;

      const canDelete = enabled
        ? !!(item.canDelete ?? item.delete)
        : false;

      // Any action permission also requires View permission.
      const data = {
        enabled,
        canView: canView || canAdd || canEdit || canDelete,
        canAdd,
        canEdit,
        canDelete,
      };

      operations.push(
        prisma.rolePermission.upsert({
          where: {
            institutionId_role_module: {
              institutionId,
              role,
              module,
            },
          },
          update: data,
          create: {
            institutionId,
            role,
            module,
            ...data,
          },
        })
      );
    }

    await prisma.$transaction(operations);

    return {
      ok: true,
      message: "Permissions saved successfully",
    };
  })
);

export default router;