import * as service from "./ai.service.js";

export async function addResource(req, res, next) {
  try { res.status(201).json(await service.addResource(req.user.id, req.body)); }
  catch (error) { next(error); }
}
export async function listResources(req, res, next) {
  try { res.json(await service.listResources(req.user.id)); }
  catch (error) { next(error); }
}
export async function generateContent(req, res, next) {
  try { res.json(await service.generateContent(req.user.id, req.body)); }
  catch (error) { next(error); }
}
export async function chat(req, res, next) {
  try { res.json(await service.chat(req.body)); }
  catch (error) { next(error); }
}
export async function studentChat(req, res, next) {
  try {
    const result = await service.studentChat(
      req.user.id,
      req.body
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}
