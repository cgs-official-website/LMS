import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { getRoleRoute } from "../../routes/roleRoutes";
import AuthSplitLayout from "../../components/auth/AuthSplitLayout";

import "../../styles/auth.css";

function RegisterPage() {
  const { register, user, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "INDIVIDUAL_LEARNER",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-spinner"></div>
        <p>Checking your session...</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to={getRoleRoute(user.role)} replace />;
  }

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await register({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        password: form.password,
        role: "INDIVIDUAL_LEARNER",
      });

      if (result.pendingApproval) {
        setSuccess(result.message);
        return;
      }

      if (result.token && result.user) {
        navigate(getRoleRoute(result.user.role), { replace: true });
        return;
      }

      setSuccess("Registration successful! Redirecting to login...");
      navigate("/login", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="register"
      title="Create Account"
      subtitle="Join Unified LMS and start your learning journey."
    >
      {error && <div className="auth-error">{error}</div>}
      {success && <div className="auth-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="auth-name-grid">
          <div className="auth-field">
            <label htmlFor="reg-firstName">First Name</label>
            <input
              id="reg-firstName"
              name="firstName"
              autoComplete="given-name"
              value={form.firstName}
              onChange={handleChange}
              placeholder="First name"
              maxLength={50}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-lastName">Last Name</label>
            <input
              id="reg-lastName"
              name="lastName"
              autoComplete="family-name"
              value={form.lastName}
              onChange={handleChange}
              placeholder="Last name"
              maxLength={50}
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="reg-email">Email Address</label>
          <input
            id="reg-email"
            type="email"
            name="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Enter your email"
            required
          />
        </div>

        <div className="auth-name-grid">
          <div className="auth-field">
            <label htmlFor="reg-password">Password</label>

            <div className="password-input">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min 8 characters"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="reg-confirmPassword">Confirm Password</label>
            <input
              id="reg-confirmPassword"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter password"
              required
            />
          </div>
        </div>

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </AuthSplitLayout>
  );
}

export default RegisterPage;