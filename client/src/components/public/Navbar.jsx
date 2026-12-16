import React from "react";

function Navbar() {
  return (
    <header className="public-navbar">
      <a href="/" className="public-logo">
        <span className="logo-icon">U</span>
        <span>Unified<span className="logo-highlight">LMS</span></span>
      </a>

      <nav className="public-nav-links">
        <a href="#home">Home</a>
        <a href="#about">About</a>
        <a href="#features">Features</a>
        <a href="#audience">Who We Serve</a>
        <a href="#how-it-works">How It Works</a>
      </nav>

      <div className="public-nav-actions">
        <a href="/login" className="nav-login">Login</a>
        <a href="/register" className="nav-register">
          Get Started
        </a>
      </div>
    </header>
  );
}

export default Navbar;