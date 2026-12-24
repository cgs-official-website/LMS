import React from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../../components/public/Navbar";
import Footer from "../../components/public/Footer";
import "../../styles/public/landing-page.css";

const TOPICS = {
  "help-center": {
    title: "Help Center",
    subtitle: "Guides and support resources for learners, instructors, and institutions.",
    body: [
      "Learners can browse published programs, sign up with an email address, and track lessons and assessments from their personalized workspace.",
      "Teaching professionals can apply through Register as an Instructor. After Super Admin review and approval, select an Instructor Subscription Plan, verify payment, and activate your Instructor Dashboard.",
      "Schools and colleges can explore Institution Subscription Plans and onboard administrators and departments.",
    ],
  },
  terms: {
    title: "Terms and Conditions",
    subtitle: "Platform terms governing institutional and instructor usage of Unified LMS.",
    body: [
      "All uploaded course materials, videos, and assessments must respect intellectual property laws and educational quality standards.",
      "Instructor and institutional subscriptions follow the selected billing cycle and seat limits configured in PostgreSQL.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    subtitle: "How Unified LMS handles account, application, and payment data.",
    body: [
      "Passwords are encrypted using bcrypt and authentication tokens are signed securely. Uploaded instructor resumes and certificates are stored outside public web directories.",
      "We do not share personal student, instructor, or institutional records with unauthorized third parties.",
    ],
  },
  refund: {
    title: "Refund Policy",
    subtitle: "Subscription and course purchase refund guidelines.",
    body: [
      "Eligible subscription or course payment refund requests are reviewed against transaction records stored in our payment gateway audit trail.",
      "For assistance with billing disputes, contact support@unifiedlms.edu with your transaction code.",
    ],
  },
  contact: {
    title: "Contact Unified LMS",
    subtitle: "Reach our platform and onboarding support team.",
    body: [
      "Email: support@unifiedlms.edu",
      "Phone: +91 80 4123 7890 (Mon–Sat, 9:00 AM – 7:00 PM IST)",
      "Location: Bengaluru, India",
    ],
  },
};

function PolicyInfoPage() {
  const { topic } = useParams();
  const info = TOPICS[topic] || TOPICS["help-center"];

  return (
    <div className="pub-shell">
      <Navbar forceSolid />

      <section className="pub-subpage-hero">
        <div className="pub-container">
          <span className="pub-hero-badge">Unified LMS Information</span>
          <h1>{info.title}</h1>
          <p>{info.subtitle}</p>
        </div>
      </section>

      <section className="pub-section pub-section-light">
        <div className="pub-container" style={{ maxWidth: 820 }}>
          <div className="pub-card-panel">
            {info.body.map((para) => (
              <p key={para} style={{ color: "#475569", lineHeight: 1.75, marginTop: 0 }}>
                {para}
              </p>
            ))}
            <div style={{ marginTop: 20 }}>
              <Link to="/" className="pub-btn-primary">
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default PolicyInfoPage;
