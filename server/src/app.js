import express from "express";
import cors from "cors";

import authRoutes from "./modules/auth/auth.routes.js";
import superadminRoutes from "./modules/superadmin/superadmin.routes.js";
import institutionAdminRoutes from "./modules/institutionadmin/institutionadmin.routes.js";
import instructorRoutes from "./modules/instructor/instructor.routes.js";
import learnerRoutes from "./modules/learner/learner.routes.js";
import publicRoutes from "./modules/public/public.routes.js";
import studentRoutes from "./modules/students/students.routes.js";
import teacherRoutes from "./modules/teachers/teachers.routes.js";
import institutionRoutes from "./modules/institutions/institutions.routes.js";
import notificationRoutes from "./modules/notifications/notifications.routes.js";
import aiRoutes from "./modules/ai/ai.routes.js";
import examinationRoutes from "./modules/examinations/examination.routes.js";
import studentAssessmentRoutes from "./modules/examinations/examination.student.routes.js";
import gradingRoutes from "./modules/examinations/examination.grading.routes.js";
import { errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Request body parsing
app.use("/api/teacher/ai/chat", express.json({ limit: "15mb" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check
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

// Authentication & public routes
app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);

// Super Admin, Institution Admin, Instructor & Learner portals
app.use("/api/superadmin", superadminRoutes);
app.use("/api/institution-admin", institutionAdminRoutes);
app.use("/api/instructor", instructorRoutes);
app.use("/api/learner", learnerRoutes);

// Student modules
app.use("/api/student", studentRoutes);
app.use("/api/student/assessments", studentAssessmentRoutes);

// Teacher modules
app.use("/api/teacher", teacherRoutes);
app.use("/api/teacher/ai", aiRoutes);
app.use("/api/teacher/assessments", examinationRoutes);
app.use("/api/teacher/assessments", gradingRoutes);

// Institution modules
app.use("/api/institution", institutionRoutes);

// Notifications
app.use("/api/notifications", notificationRoutes);

// Handle unknown API endpoints
app.use((req, res) => {
  res.status(404).json({
    message: "API endpoint not found",
  });
});

// Global error handler
app.use(errorHandler);

export default app;
