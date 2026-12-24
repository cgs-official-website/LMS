import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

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
        "unified_lms_user",
        JSON.stringify(currentUser)
      );
    }

    return currentUser;
  };

  // Verify existing login session
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("unified_lms_token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        await fetchCurrentUser();
      } catch (error) {
        console.error("Session verification failed:", error);

        localStorage.removeItem("unified_lms_token");
        localStorage.removeItem("unified_lms_user");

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

    const { token } = response.data;

    localStorage.setItem("unified_lms_token", token);

    // Fetch complete user profile, including institution details
    const currentUser = await fetchCurrentUser();

    return currentUser;
  };

  // Register
  const register = async (formData) => {
    const response = await api.post("/auth/register", formData);
    return response.data;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("unified_lms_token");
    localStorage.removeItem("unified_lms_user");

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
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}