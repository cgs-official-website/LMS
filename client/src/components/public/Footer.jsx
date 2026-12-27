import React from "react";
import { Link } from "react-router-dom";
import { Globe, GraduationCap, Mail, MapPin, Phone, Share2 } from "lucide-react";

function Footer() {
  return (
    <footer className="pub-footer">
      <div className="pub-container">
        <div className="pub-footer-grid">
          <div className="pub-footer-brand">
            <Link to="/" className="pub-logo">
              <span className="pub-logo-mark">
                <GraduationCap size={20} />
              </span>
              <span>
                Unified<span className="pub-logo-accent">LMS</span>
              </span>
            </Link>
            <p>
              A unified cloud learning platform built for schools, colleges,
              training institutions, independent instructors, and learners.
            </p>
            <div className="pub-footer-contact">
              <span><Mail size={14} style={{ verticalAlign: "middle", marginRight: 6 }} /> teamlms1111@gmail.com</span>
              <span><Phone size={14} style={{ verticalAlign: "middle", marginRight: 6 }} /> +91 80 4123 7890</span>
              <span><MapPin size={14} style={{ verticalAlign: "middle", marginRight: 6 }} /> TamilNadu , India</span>
            </div>
            <div className="pub-socials" aria-label="Social channels">
              <Link to="/info/contact" aria-label="Website"><Globe size={16} /></Link>
              <Link to="/info/contact" aria-label="Community"><Share2 size={16} /></Link>
              <a href="mailto:teamlms1111@gmail.com" aria-label="Email support"><Mail size={16} /></a>
            </div>
          </div>

          <div className="pub-footer-col">
            <h4>Company</h4>
            <Link to="/#about">About Us</Link>
            <Link to="/services">Our Services</Link>
            <Link to="/info/contact">Contact Us</Link>
          </div>

          <div className="pub-footer-col">
            <h4>Explore</h4>
            <Link to="/courses">Courses</Link>
            <Link to="/#live-classes">Live Classes</Link>
            <Link to="/subscription-plans">Subscription Plans</Link>
          </div>

          <div className="pub-footer-col">
            <h4>Support</h4>
            <Link to="/info/help-center">Help Center</Link>
            <Link to="/info/terms">Terms and Conditions</Link>
            <Link to="/info/privacy">Privacy Policy</Link>
            <Link to="/info/refund">Refund Policy</Link>
          </div>

          <div className="pub-footer-col">
            <h4>Account</h4>
            <Link to="/login">Login</Link>
            <Link to="/register">Sign Up</Link>
            <Link to="/register-instructor">Register as Instructor</Link>
          </div>
        </div>

        <div className="pub-footer-bottom">
          <span>© {new Date().getFullYear()} Unified LMS. All rights reserved.</span>
          <span>Secure Cloud Learning Platform</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
