import * as usersService from "./users.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function getUserSummaryController(req, res, next) {
  try {
    const summary = await usersService.getUserSummary();
    return sendSuccess(res, summary);
  } catch (error) {
    return next(error);
  }
}

export async function getUserMetaController(req, res, next) {
  try {
    const meta = await usersService.getUserMeta();
    return sendSuccess(res, meta);
  } catch (error) {
    return next(error);
  }
}

export async function exportUsersController(req, res, next) {
  try {
    const csv = await usersService.exportUsersCsv(req.query);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="users.csv"');
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
}

export async function listUsersController(req, res, next) {
  try {
    const result = await usersService.listUsers(req.query);
    return sendSuccess(res, result);
  } catch (error) {
    return next(error);
  }
}

export async function getUserController(req, res, next) {
  try {
    const user = await usersService.getUserById(req.params.id);
    return sendSuccess(res, user);
  } catch (error) {
    return next(error);
  }
}

export async function createUserController(req, res, next) {
  try {
    const created = await usersService.createUser(req.body);
    return sendSuccess(res, created, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateUserController(req, res, next) {
  try {
    const updated = await usersService.updateUser(req.params.id, req.body);
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
}

export async function updateUserStatusController(req, res, next) {
  try {
    const updated = await usersService.updateUserStatus(
      req.params.id,
      req.body?.status,
      req.user.id
    );
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
}

export async function deleteUserController(req, res, next) {
  try {
    const result = await usersService.deleteUser(req.params.id, req.user.id);
    return sendSuccess(res, { success: true, message: "User deleted.", ...result });
  } catch (error) {
    return next(error);
  }
}
