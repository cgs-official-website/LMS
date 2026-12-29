import { env } from "./config/environment.js";
import app from "./app.js";

const server = app.listen(env.port, () => {
  console.log(`Unified LMS server running on http://localhost:${env.port}`);
});

process.on("SIGINT", async () => {
  console.log("Shutting down server...");
  server.close();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  server.close();
  process.exit(0);
});