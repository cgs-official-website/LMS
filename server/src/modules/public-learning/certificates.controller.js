import {
  getUserCertificates,
  getCertificateById,
} from "./certificates.service.js";

export const getCertificates = async (req, res, next) => {
  try {
    const certificates = await getUserCertificates(
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      count: certificates.length,
      certificates,
    });
  } catch (error) {
    next(error);
  }
};

export const getCertificateDetails = async (req, res, next) => {
  try {
    const certificate = await getCertificateById(
      req.user.id,
      req.params.id,
      req.user.role
    );

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found.",
      });
    }

    return res.status(200).json({
      success: true,
      certificate,
    });
  } catch (error) {
    next(error);
  }
};