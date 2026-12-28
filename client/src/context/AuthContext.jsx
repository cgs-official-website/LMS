
import React, {
  createContext,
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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch complete logged-in user details
  const fetchCurrentUser = async () => {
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
  };

  // Verify existing login session
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        await fetchCurrentUser();
      } catch (error) {
        console.error(
          "Session verification failed:",
          error
        );

        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, []);

  // Login
  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    const { token, user: loggedInUser } = response.data;

    if (!token) {
      throw new Error("Login successful but authentication token was not returned.");
    }

    localStorage.setItem(TOKEN_KEY, token);

    if (loggedInUser) {
      setUser(loggedInUser);
      localStorage.setItem(
        USER_KEY,
        JSON.stringify(loggedInUser)
      );
    }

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

  // Register
  const register = async (formData) => {
    const response = await api.post(
      "/auth/register",
      formData
    );

    return response.data;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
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
