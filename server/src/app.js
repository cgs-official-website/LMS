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

app.use(cors());
// Larger body limit only for chat, which can carry an attached file
app.use("/api/teacher/ai/chat", express.json({ limit: "15mb" }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/institution", institutionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/teacher/ai", aiRoutes);
app.use("/api/teacher/assessments", examinationRoutes);
app.use("/api/student/assessments", studentAssessmentRoutes);
app.use("/api/teacher/assessments", gradingRoutes);
app.use(errorHandler);

export default app;