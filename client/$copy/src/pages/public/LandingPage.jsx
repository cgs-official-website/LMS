import React from "react";
import Navbar from "../../components/public/Navbar";
import Footer from "../../components/public/Footer";
import "../../styles/public/landing-page.css";

const features = [
  {
    number: "01",
    title: "Institution Management",
    description:
      "Manage institutions, teachers, students, courses and academic activities through one platform."
  },
  {
    number: "02",
    title: "Smart Learning",
    description:
      "Access lessons, assignments, assessments and personalized learning resources."
  },
  {
    number: "03",
    title: "AI-Powered Learning",
    description:
      "Use intelligent learning assistance, quiz generation and personalized revision support."
  },
  {
    number: "04",
    title: "Performance Tracking",
    description:
      "Monitor learning progress, identify knowledge gaps and support continuous improvement."
  },
  {
    number: "05",
    title: "Online Courses",
    description:
      "Explore learning opportunities beyond traditional classroom environments."
  },
  {
    number: "06",
    title: "Teacher Collaboration",
    description:
      "Create learning materials, manage classes and support students more effectively."
  }
];

const audiences = [
  {
    icon: "🏫",
    title: "Institutions",
    description:
      "Manage academic activities, teachers, students and institutional learning."
  },
  {
    icon: "👩‍🏫",
    title: "Teachers",
    description:
      "Organize classes, create lessons, conduct assessments and monitor students."
  },
  {
    icon: "🎓",
    title: "Students",
    description:
      "Access lessons, complete assessments and improve learning performance."
  },
  {
    icon: "📚",
    title: "Independent Instructors",
    description:
      "Share knowledge, create courses and teach learners online."
  },
  {
    icon: "💻",
    title: "Individual Learners",
    description:
      "Discover courses and develop skills through independent learning."
  }
];

function LandingPage() {
  return (
    <>
      <Navbar />

      <main>

        {/* HERO SECTION */}
        <section className="hero-section" id="home">
          <div className="hero-container">

            <div className="hero-content">
              <span className="hero-label">
                YOUR LEARNING JOURNEY STARTS HERE
              </span>

              <h1>
                One Platform.
                <br />
                <span>Endless Learning</span>
                <br />
                Possibilities.
              </h1>

              <p>
                Bringing institutions, teachers and learners together
                through one unified learning management platform.
                Learn, teach, manage and grow in one place.
              </p>

              <div className="hero-buttons">
                <a href="/register" className="primary-btn">
                  Get Started →
                </a>

                <a href="#about" className="secondary-btn">
                  Explore Platform
                </a>
              </div>

              <div className="hero-note">
                <span>✓</span> Institutional Learning
                <span>✓</span> Online Courses
                <span>✓</span> Smart Education
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-decoration decoration-one"></div>
              <div className="hero-decoration decoration-two"></div>

              <div className="hero-main-card">
                <div className="hero-card-top">
                  <span>UNIFIED LMS</span>
                  <span className="status-dot"></span>
                </div>

                <div className="hero-illustration">
                  <div className="book book-one">📘</div>
                  <div className="book book-two">📗</div>
                  <div className="book book-three">📙</div>
                  <div className="learning-person">👩‍🎓</div>
                </div>

                <h3>Learn Without Limits</h3>
                <p>Everything you need to learn and grow.</p>

                <div className="hero-progress">
                  <span></span>
                </div>

                <div className="hero-card-footer">
                  <span>Smart Learning</span>
                  <strong>100%</strong>
                </div>
              </div>

              <div className="floating-card floating-card-one">
                <span>📖</span>
                <div>
                  <strong>Learn</strong>
                  <small>At your pace</small>
                </div>
              </div>

              <div className="floating-card floating-card-two">
                <span>✨</span>
                <div>
                  <strong>AI Assistance</strong>
                  <small>Smarter learning</small>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* ABOUT SECTION */}
        <section className="about-section section-padding" id="about">
          <div className="section-heading">
            <span className="section-label">ABOUT UNIFIED LMS</span>
            <h2>
              Education Connected Through
              <span> One Platform</span>
            </h2>
            <p>
              Unified LMS combines institutional learning management
              and independent online learning in a single digital
              ecosystem.
            </p>
          </div>

          <div className="about-content">
            <div className="about-highlight">
              <span className="about-icon">🌐</span>
              <h3>One Unified Learning Ecosystem</h3>
              <p>
                From institutional classrooms to independent online
                courses, Unified LMS provides a connected environment
                for teaching, learning and academic management.
              </p>
            </div>

            <div className="about-points">
              <div>
                <span>✓</span>
                <p>Institution and academic management</p>
              </div>

              <div>
                <span>✓</span>
                <p>Online learning and course discovery</p>
              </div>

              <div>
                <span>✓</span>
                <p>AI-supported learning experiences</p>
              </div>

              <div>
                <span>✓</span>
                <p>Personalized student performance support</p>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="features-section section-padding" id="features">
          <div className="section-heading">
            <span className="section-label">OUR FEATURES</span>
            <h2>
              Everything You Need for
              <span> Better Learning</span>
            </h2>
            <p>
              Powerful tools designed for institutions,
              educators and learners.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.number}>
                <span className="feature-number">{feature.number}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <a href="#how-it-works">Explore more →</a>
              </article>
            ))}
          </div>
        </section>

        {/* AUDIENCE SECTION */}
        <section className="audience-section section-padding" id="audience">
          <div className="section-heading">
            <span className="section-label">WHO WE SERVE</span>
            <h2>
              One Platform,
              <span> Different Learning Needs</span>
            </h2>
            <p>
              A dedicated learning environment for every member
              of the education ecosystem.
            </p>
          </div>

          <div className="audience-grid">
            {audiences.map((item) => (
              <article className="audience-card" key={item.title}>
                <div className="audience-icon">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section
          className="how-section section-padding"
          id="how-it-works"
        >
          <div className="section-heading">
            <span className="section-label">HOW IT WORKS</span>
            <h2>
              Start Your Journey in
              <span> Three Simple Steps</span>
            </h2>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <span className="step-number">01</span>
              <div className="step-icon">👤</div>
              <h3>Create Your Account</h3>
              <p>
                Register according to your role and learning needs.
              </p>
            </div>

            <div className="step-card">
              <span className="step-number">02</span>
              <div className="step-icon">🧭</div>
              <h3>Access Your Workspace</h3>
              <p>
                Explore your personalized dashboard and available
                learning resources.
              </p>
            </div>

            <div className="step-card">
              <span className="step-number">03</span>
              <div className="step-icon">🚀</div>
              <h3>Learn and Grow</h3>
              <p>
                Participate in learning activities and track your progress.
              </p>
            </div>
          </div>
        </section>

        {/* COURSE SECTION */}
        <section className="courses-section section-padding" id="courses">
          <div className="section-heading">
            <span className="section-label">LEARNING OPPORTUNITIES</span>
            <h2>
              Discover New Ways to
              <span> Learn and Grow</span>
            </h2>
            <p>
              Explore learning opportunities through the Unified LMS
              ecosystem.
            </p>
          </div>

          <div className="course-placeholder">
            <div className="course-placeholder-icon">📚</div>
            <h3>Your Next Learning Journey Starts Here</h3>
            <p>
              Course discovery and enrollment will be available
              through the learner workspace.
            </p>
            <a href="/register" className="primary-btn">
              Get Started →
            </a>
          </div>
        </section>

        {/* CTA SECTION */}
        <section className="cta-section">
          <div className="cta-content">
            <span>YOUR FUTURE STARTS TODAY</span>
            <h2>Ready to Experience Unified Learning?</h2>
            <p>
              Join a connected learning ecosystem designed
              for teaching, learning and growth.
            </p>
            <a href="/register" className="cta-button">
              Get Started Now →
            </a>
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}

export default LandingPage;
