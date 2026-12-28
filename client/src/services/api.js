
import axios from "axios";

const rawApiUrl = String(import.meta.env.VITE_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

export const API_BASE_URL = rawApiUrl
  ? rawApiUrl.endsWith("/api")
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : "/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("unified_lms_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Let the browser/Axios set the multipart boundary for file uploads.
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  } else if (config.data !== undefined) {
    config.headers["Content-Type"] = "application/json";
  }

  return config;
});

export default api;
