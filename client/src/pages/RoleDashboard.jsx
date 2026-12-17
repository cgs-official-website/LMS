import React from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const roleNames = {
  SUPER_ADMIN: "Super Admin",
  SUPPORT_ADMIN: "Support Admin",
  INSTITUTION_ADMIN: "Institution Administrator",
  TEACHER: "Teacher",
  STUDENT: "Student",
  INDIVIDUAL_LEARNER: "Individual Learner",
  INSTRUCTOR: "Independent Instructor",
};

function RoleDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F8F8FA",
        padding: "50px 8%",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <h1 style={{ color: "#1D356D" }}>
        Welcome, {user?.firstName || user?.name}!
      </h1>

      <p style={{ marginTop: "12px", color: "#788397" }}>
        You are logged in as{" "}
        <strong>
          {roleNames[user?.role] || user?.role}
        </strong>.
      </p>

      <div
        style={{
          marginTop: "35px",
          padding: "30px",
          background: "#FFFFFF",
          borderRadius: "16px",
          border: "1px solid #E5E7EB",
        }}
      >
        <h2 style={{ color: "#52366F" }}>
          Your dashboard is ready for integration.
        </h2>

        <p style={{ marginTop: "12px", color: "#788397" }}>
          Your authentication is working. The next step is connecting
          your role-specific panel modules.
        </p>

        <button
          onClick={handleLogout}
          style={{
            marginTop: "25px",
            padding: "12px 25px",
            border: "none",
            borderRadius: "8px",
            background: "#1D356D",
            color: "#FFFFFF",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>
    </div>
  );
}

export default RoleDashboard;