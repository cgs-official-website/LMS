import express from "express";
import cors from "cors";

import authRoutes from "./modules/auth/auth.routes.js";
import superadminRoutes from "./modules/superadmin/superadmin.routes.js";
import institutionAdminRoutes from "./modules/institutionadmin/institutionadmin.routes.js";
import instructorRoutes from "./modules/instructor/instructor.routes.js";
import learnerRoutes from "./modules/learner/learner.routes.js";
import publicRoutes from "./modules/public/public.routes.js";
import { errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

const healthCheck = (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Unified LMS API is running",
    port: Number(process.env.PORT) || 5000,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

app.get(["/", "/health", "/api/health"], healthCheck);

app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/superadmin", superadminRoutes);
app.use("/api/institution-admin", institutionAdminRoutes);
app.use("/api/instructor", instructorRoutes);
app.use("/api/learner", learnerRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: "API endpoint not found",
  });
});

app.use(errorHandler);

export default app;