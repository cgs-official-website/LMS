import express from "express";
import cors from "cors";
import path from "path";

// Authentication & public routes
import authRoutes from "./modules/auth/auth.routes.js";
import superadminRoutes from "./modules/superadmin/superadmin.routes.js";
import institutionAdminRoutes from "./modules/institutionadmin/institutionadmin.routes.js";
import instructorRoutes from "./modules/instructor/instructor.routes.js";
import learnerRoutes from "./modules/learner/learner.routes.js";
import publicRoutes from "./modules/public/public.routes.js";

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

// Support & public learning modules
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

// --------------------------------------------------
// AUTHENTICATION & PUBLIC ROUTES
// --------------------------------------------------

app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);

// Super Admin, Institution Admin, Instructor & Learner portals
app.use("/api/superadmin", superadminRoutes);
app.use("/api/institution-admin", institutionAdminRoutes);
app.use("/api/instructor", instructorRoutes);
app.use("/api/learner", learnerRoutes);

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
