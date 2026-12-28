import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, GraduationCap, Sparkles } from "lucide-react";

import Navbar from "../../components/public/Navbar";
import OurServicesSection from "../../components/public/OurServicesSection";
import SubscriptionPlansSection from "../../components/public/SubscriptionPlansSection";
import Footer from "../../components/public/Footer";
import "../../styles/public/landing-page.css";

function OurServicesPage() {
  return (
    <div className="pub-shell">
      <Navbar forceSolid />

      <section className="pub-subpage-hero">
        <div className="pub-container">
          <span className="pub-hero-badge">
            <Sparkles size={14} /> Unified LMS Platform Services
          </span>
          <h1>Our Services &amp; Subscription Plans</h1>
          <p>
            Explore how Unified LMS empowers schools, colleges, training
            institutions, and independent instructors with scalable cloud tools.
          </p>
        </div>
      </section>

      {/* 2. SERVICES SECTION */}
      <OurServicesSection />

      {/* 3. EXISTING SUBSCRIPTION PLANS SECTION */}
      <SubscriptionPlansSection />

      {/* 4. REGISTRATION SECTION BELOW SUBSCRIPTION PLANS */}
      <section className="pub-section pub-section-white" id="service-registration">
        <div className="pub-container" style={{ display: "grid", gap: 24 }}>
          <div className="pub-cta-card">
            <div>
              <span className="pub-hero-badge" style={{ marginBottom: 12 }}>
                <Building2 size={14} /> Institution Onboarding
              </span>
              <h2>Ready to Transform Your Institution with Our LMS?</h2>
              <p>
                Register your campus to unlock institutional administration,
                student and faculty onboarding, and subscription management.
              </p>
            </div>
            <Link to="/register-institution" className="pub-btn-white">
              Join our growing network of schools, colleges and training institutions <ArrowRight size={16} />
            </Link>
          </div>

          <div className="pub-instructor-banner">
            <div>
              <span className="pub-kicker">
                <GraduationCap size={13} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
                Teach on Unified LMS
              </span>
              <h2>Share Your Expertise as an Instructor</h2>
              <p>
                Apply to become an approved Unified LMS instructor, publish
                video courses, assessments, and reach learners worldwide.
              </p>
            </div>
            <Link to="/register-instructor" className="pub-btn-primary">
              Are You a Teaching Professional? <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default OurServicesPage;
