import React from "react";
import { Sparkles } from "lucide-react";

import Navbar from "../../components/public/Navbar";
import SubscriptionPlansSection from "../../components/public/SubscriptionPlansSection";
import Footer from "../../components/public/Footer";
import "../../styles/public/landing-page.css";

function SubscriptionPlansPage() {
  return (
    <div className="pub-shell">
      <Navbar forceSolid />

      <section className="pub-subpage-hero">
        <div className="pub-container">
          <span className="pub-hero-badge">
            <Sparkles size={14} /> Transparent SaaS Pricing
          </span>
          <h1>Subscription Plans</h1>
          <p>
            Choose flexible cloud plans tailored for schools, colleges,
            training institutions, and independent instructors.
          </p>
        </div>
      </section>

      <SubscriptionPlansSection />

      <Footer />
    </div>
  );
}

export default SubscriptionPlansPage;
