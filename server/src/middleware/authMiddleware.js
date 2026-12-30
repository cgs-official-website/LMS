import jwt from "jsonwebtoken";
import { env } from "../config/environment.js";
import { prisma } from "../config/database.js";

export async function authenticate(req, res, next) {
  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication required." });
    }

    const decoded = jwt.verify(authorization.slice(7), env.jwtSecret);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { isActive: true },
    });
    if (!user || !user.isActive) {
      return res.status(401).json({ message: "Your account is inactive. Please contact your institution." });
    }

    req.user = decoded; // keep the complete JWT payload
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired session. Please log in again." });
  }
}