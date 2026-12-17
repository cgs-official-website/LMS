import express from "express";
import cors from "cors";

import authRoutes from "./modules/auth/auth.routes.js";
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
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Unified LMS API is running",
  });
});

// Authentication
app.use("/api/auth", authRoutes);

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