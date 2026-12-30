import path from "path";

import * as service from "./resources.service.js";

function sendDownload(res, result) {
  res.download(
    result.filePath,
    result.originalName,
    (error) => {
      if (error && !res.headersSent) {
        res.status(500).json({
          message: "Unable to download this resource.",
        });
      }
    }
  );
}

// TEACHER

export async function uploadResource(req, res, next) {
  try {
    const result = await service.uploadTeacherResource(
      req.user.id,
      req.body,
      req.file
    );

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listTeacherResources(req, res, next) {
  try {
    res.json(
      await service.listTeacherResources(req.user.id)
    );
  } catch (error) {
    next(error);
  }
}

export async function deleteTeacherResource(req, res, next) {
  try {
    res.json(
      await service.deleteTeacherResource(
        req.user.id,
        req.params.id
      )
    );
  } catch (error) {
    next(error);
  }
}

export async function downloadTeacherResource(req, res, next) {
  try {
    const result = await service.getTeacherDownload(
      req.user.id,
      req.params.id
    );

    sendDownload(res, result);
  } catch (error) {
    next(error);
  }
}

// STUDENT

export async function listStudentResources(req, res, next) {
  try {
    res.json(
      await service.listStudentResources(req.user.id)
    );
  } catch (error) {
    next(error);
  }
}

export async function downloadStudentResource(req, res, next) {
  try {
    const result = await service.getStudentDownload(
      req.user.id,
      req.params.id
    );

    sendDownload(res, result);
  } catch (error) {
    next(error);
  }
}