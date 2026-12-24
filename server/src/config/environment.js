import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const jwtSecret = process.env.JWT_SECRET?.trim();

if (!jwtSecret || jwtSecret === "change-this-secret" || jwtSecret.length < 32) {
  throw new Error(
    "Please configure a secure JWT_SECRET (at least 32 characters) in your server/.env file"
  );
}

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error(
    "Please configure DATABASE_URL in your server/.env file"
  );
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  databaseUrl,
  smtp: {
    host: process.env.SMTP_HOST?.trim() || "",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
    user: process.env.SMTP_USER?.trim() || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || "no-reply@unifiedlms.local",
  },
};
