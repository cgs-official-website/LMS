import express from "express";
import cors from "cors";
import path from "path";

// Authentication
import authRoutes from "./modules/auth/auth.routes.js";

// Main modules
import studentRoutes from "./modules/students/students.routes.js";
import teacherRoutes from "./modules/teachers/teachers.routes.js";
import institutionRoutes from "./modules/institutions/institutions.routes.js";
import notificationRoutes from "./modules/notifications/notifications.routes.js";
import aiRoutes from "./modules/ai/ai.routes.js";

// Assessment modules
import examinationRoutes from "./modules/examinations/examination.routes.js";
import studentAssessmentRoutes from "./modules/examinations/examination.student.routes.js";
import gradingRoutes from "./modules/examinations/examination.grading.routes.js";

// Support module
import supportRoutes from "./modules/support/support.routes.js";
import publicLearningRoutes from "./modules/public-learning/public-learning.routes.js";
// Error handler
import { errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

// --------------------------------------------------
// CORS CONFIGURATION
// --------------------------------------------------

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// --------------------------------------------------
// REQUEST BODY PARSING
// --------------------------------------------------

app.use(
  "/api/teacher/ai/chat",
  express.json({ limit: "15mb" })
);

app.use(express.json({ limit: "10mb" }));

app.use(express.urlencoded({ extended: true }));

// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Unified LMS API is running",
  });
});

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

app.use("/api/auth", authRoutes);

// --------------------------------------------------
// STUDENT MODULES
// --------------------------------------------------

app.use("/api/student", studentRoutes);

app.use(
  "/api/student/assessments",
  studentAssessmentRoutes
);

// --------------------------------------------------
// TEACHER MODULES
// --------------------------------------------------

app.use("/api/teacher", teacherRoutes);

app.use("/api/teacher/ai", aiRoutes);

app.use(
  "/api/teacher/assessments",
  examinationRoutes
);

app.use(
  "/api/teacher/assessments",
  gradingRoutes
);

// --------------------------------------------------
// INSTITUTION MODULES
// --------------------------------------------------

app.use("/api/institution", institutionRoutes);

// --------------------------------------------------
// NOTIFICATIONS
// --------------------------------------------------

app.use("/api/notifications", notificationRoutes);

// --------------------------------------------------
// SUPPORT MODULE
// --------------------------------------------------

app.use("/api/support", supportRoutes);

// --------------------------------------------------
// STATIC FILES
// --------------------------------------------------

app.use(
  "/api/uploads",
  express.static(path.resolve(process.cwd(), "uploads"))
);

app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "uploads"))
);
app.use("/api/public-learning", publicLearningRoutes);
// --------------------------------------------------
// 404 HANDLER
// --------------------------------------------------

app.use((req, res) => {
  res.status(404).json({
    message: "API endpoint not found",
  });
});


// --------------------------------------------------
// GLOBAL ERROR HANDLER
// --------------------------------------------------

app.use(errorHandler);

export default app;
