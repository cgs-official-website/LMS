import React from "react";
import { Link } from "react-router-dom";

function Navbar() {
  return (
    <header className="public-navbar">
      <Link to="/" className="public-logo">
        <span className="logo-icon">U</span>
        <span>
          Unified<span className="logo-highlight">LMS</span>
        </span>
      </Link>

      <nav className="public-nav-links">
        <a href="#home">Home</a>
        <a href="#about">About</a>
        <a href="#features">Features</a>
        <a href="#audience">Who We Serve</a>
        <a href="#how-it-works">How It Works</a>
      </nav>

      <div className="public-nav-actions">
        <Link to="/login" className="nav-login">
          Login
        </Link>

        <Link to="/register" className="nav-register">
          Get Started
        </Link>
      </div>
    </header>
  );
}

export default Navbar;