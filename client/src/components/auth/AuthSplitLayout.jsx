import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, GraduationCap } from "lucide-react";

function AuthSplitLayout({ mode, title, subtitle, children }) {
  const isLogin = mode === "login";

  return (
    <div className="auth-split-page">
      <div className="auth-ambient-glow auth-glow-one" aria-hidden="true" />
      <div className="auth-ambient-glow auth-glow-two" aria-hidden="true" />

      <div className="auth-split-shell">
        <div className="auth-split-left">
          <div className="auth-card-dark" key={mode}>
            <div className="auth-card-topbar">
              <Link to="/" className="auth-brand-dark">
                <span className="auth-brand-mark">
                  <GraduationCap size={20} />
                </span>
                <span>
                  Unified<span className="auth-brand-accent">LMS</span>
                </span>
              </Link>

              <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
                <Link
                  to="/login"
                  role="tab"
                  aria-selected={isLogin}
                  className={`auth-mode-tab ${isLogin ? "active" : ""}`}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  role="tab"
                  aria-selected={!isLogin}
                  className={`auth-mode-tab ${!isLogin ? "active" : ""}`}
                >
                  Sign Up
                </Link>
              </div>
            </div>

            <div className="auth-heading-dark">
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>

            {children}

            <Link to="/" className="auth-back-dark">
              <ArrowLeft size={14} /> Back to Home
            </Link>
          </div>
        </div>

        <div className="auth-split-right" aria-hidden="true">
          <div className="auth-visual-frame">
            <div className="auth-visual-halo" />
            <img
              src="/images/auth-3d-education.jpg"
              alt="Unified LMS 3D educational workspace illustration"
              className="auth-visual-img"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthSplitLayout;
