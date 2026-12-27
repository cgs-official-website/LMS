// The page imports only this file. Frontend-only for now: it uses sample data.
// When the backend is ready, set VITE_USE_API=true in client/.env (and VITE_API_URL if needed).
import { mockApi } from "./usersApi.mock";
import { realApi } from "./usersApi.real";

export const usersApi = import.meta.env.VITE_USE_API === "true" ? realApi : mockApi;
