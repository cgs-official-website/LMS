import { env } from "./config/environment.js";
import app from "./app.js";
import { startReminderScheduler } from "./modules/notifications/reminderScheduler.js";

const server = app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);

  // Start automatic notification reminders
  startReminderScheduler();
});

// Graceful shutdown for Ctrl+C
process.on("SIGINT", () => {
  console.log("Shutting down server...");

  server.close(() => {
    process.exit(0);
  });
});

// Graceful shutdown for termination signal
process.on("SIGTERM", () => {
  console.log("Shutting down server...");

  server.close(() => {
    process.exit(0);
  });
});