import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = String(env.VITE_API_URL || "http://localhost:5000")
    .trim()
    .replace(/\/api\/?$/, "");

  return {
    plugins: [react()],

    server: {
      port: 5173,

      proxy: {
        "/api": {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
