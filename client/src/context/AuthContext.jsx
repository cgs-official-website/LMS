import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

const TOKEN_KEY = "unified_lms_token";
const USER_KEY = "unified_lms_user";

function readCachedUser() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) return null;
    const parsed = JSON.parse(rawUser);
    return parsed && typeof parsed === "object" && parsed.role ? parsed : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedUser());
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistSession = useCallback((token, sessionUser) => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    }
    if (sessionUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(sessionUser));
      setUser(sessionUser);
    }
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    delete api.defaults.headers.common.Authorization;
    setUser(null);
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        clearSession();
        setLoading(false);
        return;
      }

      api.defaults.headers.common.Authorization = `Bearer ${token}`;

      try {
        const response = await api.get("/auth/me");
        persistSession(token, response.data);
      } catch (err) {
        const status = err.response?.status;
        if (status === 401 || status === 403 || status === 503 || !readCachedUser()) {
          clearSession();
        }
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, [clearSession, persistSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };

    const handleStorageChange = (event) => {
      if (event.key !== TOKEN_KEY && event.key !== USER_KEY) return;
      const nextToken = localStorage.getItem(TOKEN_KEY);
      if (!nextToken) {
        delete api.defaults.headers.common.Authorization;
        setUser(null);
        return;
      }
      api.defaults.headers.common.Authorization = `Bearer ${nextToken}`;
      const cached = readCachedUser();
      if (cached) setUser(cached);
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [clearSession]);

  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    const { token, user: loggedInUser } = response.data;

    persistSession(token, loggedInUser);

    return loggedInUser;
  };

  const register = async (formData) => {
    const response = await api.post("/auth/register", formData);
    const { token, user: registeredUser } = response.data || {};

    if (token && registeredUser) {
      persistSession(token, registeredUser);
    }

    return response.data;
  };

  const logout = () => {
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        setSession: persistSession,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
