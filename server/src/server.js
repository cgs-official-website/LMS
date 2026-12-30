import { env } from "./config/environment.js";
import { prisma } from "./config/database.js";
import app from "./app.js";
import { startReminderScheduler } from "./modules/notifications/reminderScheduler.js";

const server = app.listen(env.port, () => {
  console.log(`Unified LMS server running on http://localhost:${env.port}`);

  // Start automatic notification reminders
  startReminderScheduler();
});

// Prevent Node.js default requestTimeout (300s) from resetting long-lived SSE streams
server.requestTimeout = 0;
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down Unified LMS server...`);
  server.close(async () => {
    await prisma.$disconnect().catch(() => {});
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
