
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

// Supports both direct user response and { user: {...} }
const extractUser = (response) => {
  return response?.data?.user ?? response?.data ?? null;
};

// Read the cached user when the application starts.
function readCachedUser() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);

    if (!token || !rawUser) return null;

    const parsed = JSON.parse(rawUser);

    return parsed && typeof parsed === "object" && parsed.role
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedUser());

  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );

  // Save token and user information.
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

  // Clear the current login session.
  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    delete api.defaults.headers.common.Authorization;

    setUser(null);
  }, []);

  // Fetch complete logged-in user details.
  const fetchCurrentUser = useCallback(async () => {
    const response = await api.get("/auth/me");

    const currentUser = extractUser(response);

    if (currentUser) {
      setUser(currentUser);

      localStorage.setItem(
        USER_KEY,
        JSON.stringify(currentUser)
      );
    }

    return currentUser;
  }, []);

  // Verify an existing login session when the application starts.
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
        await fetchCurrentUser();
      } catch (error) {
        console.error("Session verification failed:", error);

        const status = error.response?.status;

        // Clear only when the server confirms that the session
        // is invalid. Keep cached login data during temporary
        // network or server errors.
        if (status === 401 || status === 403) {
          clearSession();
        } else if (!readCachedUser()) {
          clearSession();
        }
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, [clearSession, fetchCurrentUser]);

  // Listen for logout events and changes from other browser tabs.
  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };

    const handleStorageChange = (event) => {
      if (event.key !== TOKEN_KEY && event.key !== USER_KEY) {
        return;
      }

      const nextToken = localStorage.getItem(TOKEN_KEY);

      if (!nextToken) {
        delete api.defaults.headers.common.Authorization;
        setUser(null);
        return;
      }

      api.defaults.headers.common.Authorization = `Bearer ${nextToken}`;

      const cached = readCachedUser();

      if (cached) {
        setUser(cached);
      }
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [clearSession]);

  // Login.
  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    const { token, user: loggedInUser } = response.data || {};

    if (!token) {
      throw new Error(
        "Login successful but authentication token was not returned."
      );
    }

    persistSession(token, loggedInUser);

    // Fetch complete profile, including institution details.
    try {
      const currentUser = await fetchCurrentUser();

      if (currentUser) {
        return currentUser;
      }
    } catch (error) {
      console.warn(
        "Could not fetch complete user profile:",
        error
      );
    }

    return loggedInUser ?? null;
  };

  // Register.
  const register = async (formData) => {
    const response = await api.post("/auth/register", formData);

    const { token, user: registeredUser } = response.data || {};

    // Some registration flows return a token and automatically
    // create a login session. Others only return registration data.
    if (token && registeredUser) {
      persistSession(token, registeredUser);
    }

    return response.data;
  };

  // Logout.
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
        fetchCurrentUser,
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
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
