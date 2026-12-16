import React from "react";

function Footer() {
  return (
    <footer className="public-footer">
      <div className="footer-container">

        <div className="footer-brand">
          <h2>Unified<span>LMS</span></h2>
          <p>
            One platform. Multiple learning possibilities.
            Connecting institutions, teachers and learners
            through smarter digital education.
          </p>
        </div>

        <div className="footer-column">
          <h3>Explore</h3>
          <a href="#about">About Us</a>
          <a href="#features">Features</a>
          <a href="#audience">Who We Serve</a>
        </div>

        <div className="footer-column">
          <h3>Learning</h3>
          <a href="#how-it-works">How It Works</a>
          <a href="#courses">Courses</a>
          <a href="/login">Login</a>
        </div>

        <div className="footer-column">
          <h3>Get Started</h3>
          <a href="/register">Create Account</a>
          <a href="/login">Sign In</a>
        </div>

      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} Unified LMS. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;