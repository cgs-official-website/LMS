import app from "./app.js";
import { env } from "./config/environment.js";

app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
});