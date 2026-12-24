import jwt from "jsonwebtoken";
import { env } from "../config/environment.js";

export function authenticate(req, res, next) {
  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const token = authorization.slice(7);

    const decoded = jwt.verify(token, env.jwtSecret);

    // Preserve the complete decoded JWT payload
    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired session. Please log in again.",
    });
  }
}