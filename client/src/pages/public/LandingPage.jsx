import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  ChevronRight,
  Clock,
  FileCheck2,
  FolderKanban,
  Globe,
  GraduationCap,
  Layers,
  Lock,
  Smartphone,
  Star,
  Users,
  Video,
} from "lucide-react";

import Navbar from "../../components/public/Navbar";
import Footer from "../../components/public/Footer";
import OurServicesSection from "../../components/public/OurServicesSection";
import CourseDetailModal from "../../components/public/CourseDetailModal";
import api from "../../services/api";
import "../../styles/public/landing-page.css";

const WHY_CHOOSE = [
  {
    id: "live-classes",
    icon: Video,
    title: "Live and Interactive Classes",
    description:
      "Deliver engaging real-time sessions, recorded lectures, and interactive doubt resolution across devices.",
  },
  {
    icon: FileCheck2,
    title: "Assessments and Exams",
    description:
      "Run timed quizzes, descriptive exams, and structured assignments with automated evaluation workflows.",
  },
  {
    icon: BarChart3,
    title: "Analytics and Reports",
    description:
      "Track student mastery, course completions, attendance trends, and institutional growth in real time.",
  },
  {
    icon: FolderKanban,
    title: "Content Management",
    description:
      "Organize courses into modules, lessons, PDFs, videos, and downloadable resources with review controls.",
  },
  {
    icon: Smartphone,
    title: "Mobile Friendly",
    description:
      "Responsive interface tailored for laptops, tablets, and mobile browsers so learning never stops.",
  },
  {
    icon: Lock,
    title: "Secure and Reliable",
    description:
      "Role-based access control, encrypted authentication, and backed-up PostgreSQL persistence.",
  },
];

function getInitials(name) {
  return String(name || "L")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "L";
}

function syllabusSummary(course) {
  const mods = Array.isArray(course.modules) ? course.modules : [];
  if (!mods.length) {
    return `${course._count?.modules ?? 0} structured modules`;
  }
  const previewTitles = mods.slice(0, 2).map((m) => m.title);
  return mods.length > 2
    ? `${previewTitles.join(" · ")} + ${mods.length - 2} more`
    : previewTitles.join(" · ");
}

function LandingPage() {
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [testimonials, setTestimonials] = useState([]);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const heroRef = useRef(null);

  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return undefined;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reducedMotion) return undefined;

    let rafId = null;
    let targetX = 0;
    let targetY = 0;
    let scrollYOffset = 0;

    const commitParallax = () => {
      rafId = null;
      heroEl.style.setProperty("--hero-px", `${targetX.toFixed(2)}px`);
      heroEl.style.setProperty("--hero-py", `${(targetY + scrollYOffset).toFixed(2)}px`);
    };

    const schedule = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(commitParallax);
    };

    const handlePointerMove = (e) => {
      const rect = heroEl.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      targetX = nx * 22;
      targetY = ny * 18;
      schedule();
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    const handleScroll = () => {
      scrollYOffset = Math.min(48, window.scrollY * 0.14);
      schedule();
    };

    heroEl.addEventListener("pointermove", handlePointerMove, { passive: true });
    heroEl.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      heroEl.removeEventListener("pointermove", handlePointerMove);
      heroEl.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    api
      .get("/public/courses", { params: { limit: 12 } })
      .then((res) => {
        if (mounted) setCourses(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch(() => {
        if (mounted) setCourses([]);
      })
      .finally(() => {
        if (mounted) setLoadingCourses(false);
      });

    api
      .get("/public/stats")
      .then((res) => {
        if (mounted) setStats(res.data?.data || null);
      })
      .catch(() => {
        if (mounted) setStats(null);
      })
      .finally(() => {
        if (mounted) setLoadingStats(false);
      });

    api
      .get("/public/testimonials")
      .then((res) => {
        if (mounted) {
          setTestimonials(Array.isArray(res.data?.data) ? res.data.data : []);
          setTestimonialIdx(0);
        }
      })
      .catch(() => {
        if (mounted) setTestimonials([]);
      })
      .finally(() => {
        if (mounted) setLoadingTestimonials(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const currentTestimonial = testimonials[testimonialIdx] || null;
  const prevTestimonial = () => {
    if (!testimonials.length) return;
    setTestimonialIdx((i) => (i - 1 + testimonials.length) % testimonials.length);
  };
  const nextTestimonial = () => {
    if (!testimonials.length) return;
    setTestimonialIdx((i) => (i + 1) % testimonials.length);
  };

  const statItems = [
    {
      label: "Total Learners",
      value: loadingStats ? "..." : Number(stats?.totalLearners ?? 0).toLocaleString("en-IN"),
      icon: Users,
    },
    {
      label: "Expert Instructors",
      value: loadingStats ? "..." : Number(stats?.expertInstructors ?? 0).toLocaleString("en-IN"),
      icon: Award,
    },
    {
      label: "Published Courses",
      value: loadingStats ? "..." : Number(stats?.publishedCourses ?? 0).toLocaleString("en-IN"),
      icon: BookOpen,
    },
    {
      label: "Partner Institutions",
      value: loadingStats ? "..." : Number(stats?.partnerInstitutions ?? 0).toLocaleString("en-IN"),
      icon: Building2,
    },
  ];

  return (
    <div className="pub-shell">
      <Navbar />

      <main>
        {/* 3. HERO SECTION - RESTRICTED COSMIC VIDEO BACKGROUND */}
        <section className="pub-hero" id="home" ref={heroRef}>
          {!videoFailed && (
            <video
              className="pub-hero-video"
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              onError={() => setVideoFailed(true)}
            >
              <source src="/videos/cosmic-bg.mp4" type="video/mp4" />
            </video>
          )}
          <div className="pub-hero-ambient" aria-hidden="true" />
          <div className="pub-hero-overlay" aria-hidden="true" />

          {/* Subtle Floating 3D Educational Elements around hero perimeter */}
          <div className="pub-hero-floating" aria-hidden="true">
            <div className="pub-float-slot slot-cap" style={{ "--depth": "0.85" }}>
              <div className="pub-float-3d float-cap">
                <div className="pub-float-face">
                  <span className="pub-float-ico">
                    <GraduationCap size={26} />
                  </span>
                </div>
              </div>
            </div>

            <div className="pub-float-slot slot-book" style={{ "--depth": "1.15" }}>
              <div className="pub-float-3d float-book">
                <div className="pub-float-face pub-book-stack">
                  <span className="pub-float-ico">
                    <BookOpen size={24} />
                  </span>
                  <div className="pub-book-pages" />
                </div>
              </div>
            </div>

            <div className="pub-float-slot slot-card" style={{ "--depth": "0.95" }}>
              <div className="pub-float-3d float-card">
                <div className="pub-float-face pub-mini-course">
                  <div className="pub-mini-top">
                    <Layers size={15} />
                    <span className="pub-mini-dot" />
                  </div>
                  <div className="pub-mini-lines">
                    <i style={{ width: "84%" }} />
                    <i style={{ width: "58%" }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="pub-float-slot slot-award" style={{ "--depth": "1.1" }}>
              <div className="pub-float-3d float-award">
                <div className="pub-float-face">
                  <span className="pub-float-ico">
                    <Award size={24} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pub-container pub-hero-inner">
            <div className="pub-hero-content">
              <h1>
                <span>Smart Learning</span> Starts Here
              </h1>

              <p className="pub-hero-desc">
                A powerful, scalable and easy-to-use Learning Management System
                for schools, colleges, training institutions and independent
                educators.
              </p>

              <div className="pub-hero-actions">
                <a href="#services" className="pub-btn-primary">
                  Explore Platform <ArrowRight size={16} />
                </a>
                <a href="#courses" className="pub-btn-ghost">
                  Explore Courses <ChevronRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 4. OUR SERVICES OVERVIEW */}
        <OurServicesSection />

        {/* 5. POPULAR PROGRAMS - DYNAMIC APPROVED & PUBLISHED COURSES */}
        <section className="pub-section pub-section-light" id="courses">
          <div className="pub-container">
            <div className="pub-heading">
              <span className="pub-kicker">Popular Programs</span>
              <h2>Explore Approved &amp; Published Courses</h2>
              <p>
                Browse verified courses created by approved educators and
                partner institutions.
              </p>
            </div>

            {loadingCourses ? (
              <div className="pub-card-panel" style={{ textAlign: "center", color: "#64748B" }}>
                Loading published courses from database...
              </div>
            ) : courses.length > 0 ? (
              <div className="pub-courses-grid">
                {courses.map((course) => (
                  <article className="pub-course-card" key={course.id}>
                    <div className="pub-course-cover">
                      {course.thumbnailUrl && (
                        <img src={course.thumbnailUrl} alt={course.title} />
                      )}
                      <div className="pub-course-cover-top">
                        <span className="pub-course-cat">
                          {course.category?.name || "General"}
                        </span>
                        <span className="pub-course-price-pill">
                          {course.type === "FREE" || !course.price
                            ? "Free"
                            : `₹${Number(course.price).toLocaleString("en-IN")}`}
                        </span>
                      </div>
                    </div>

                    <div className="pub-course-body">
                      <h3>{course.title}</h3>
                      <p className="pub-course-instructor">
                        Instructor: {course.instructor?.name || "Expert Instructor"}
                      </p>

                      <div className="pub-course-meta">
                        <span>
                          <Clock size={14} /> {course.durationHours || 0} hrs
                        </span>
                        <span>
                          <Globe size={14} /> {course.language || "English"}
                        </span>
                        <span>
                          <Layers size={14} /> {course._count?.modules ?? course.modules?.length ?? 0} modules
                        </span>
                      </div>

                      <div className="pub-course-syllabus">
                        <b>Syllabus</b>
                        <span>{syllabusSummary(course)}</span>
                      </div>

                      <div className="pub-course-footer">
                        <span className="pub-price-text">
                          {course.type === "FREE" || !course.price
                            ? "Free"
                            : `₹${Number(course.price).toLocaleString("en-IN")}`}
                        </span>
                        <button
                          type="button"
                          className="pub-btn-outline-sm"
                          onClick={() => setSelectedCourse(course)}
                        >
                          View Course
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="pub-card-panel" style={{ textAlign: "center" }}>
                <h3 style={{ marginTop: 0 }}>Published Courses Coming Soon</h3>
                <p style={{ color: "#64748B", marginBottom: 18 }}>
                  Approved courses will appear here automatically once published by Super Admin.
                </p>
                <Link to="/register" className="pub-btn-primary">
                  Create Learner Account →
                </Link>
              </div>
            )}

            <div className="pub-center-cta">
              <Link to="/courses" className="pub-btn-primary">
                View All Programs <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* 6. PLATFORM STATISTICS - LIVE BACKEND NUMBERS */}
        <section className="pub-stats-band" aria-label="Platform Statistics">
          <div className="pub-container">
            <div className="pub-stats-grid">
              {statItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div className="pub-stat-card" key={item.label}>
                    <Icon size={26} />
                    <strong>{item.value}</strong>
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. WHY CHOOSE OUR LMS */}
        <section className="pub-section pub-section-white" id="about">
          <div className="pub-container">
            <div className="pub-heading">
              <span className="pub-kicker">Why Choose Our LMS</span>
              <h2>Designed for Modern Teaching &amp; Outcomes</h2>
              <p>
                Everything schools, colleges, instructors, and students need in
                one cohesive cloud workspace.
              </p>
            </div>

            <div className="pub-why-grid">
              {WHY_CHOOSE.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    className="pub-why-card"
                    key={feature.title}
                    id={feature.id || undefined}
                  >
                    <div className="pub-icon-tile">
                      <Icon size={24} />
                    </div>
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. STUDENT TESTIMONIALS CAROUSEL */}
        <section className="pub-section pub-section-light" aria-label="Student Testimonials">
          <div className="pub-container">
            <div className="pub-heading">
              <span className="pub-kicker">Student Testimonials</span>
              <h2>Trusted by Learners Across Programs</h2>
              <p>
                Hear how students and independent learners achieve more with
                Unified LMS.
              </p>
            </div>

            {loadingTestimonials ? (
              <div className="pub-card-panel" style={{ textAlign: "center", color: "#64748B" }}>
                Loading student testimonials...
              </div>
            ) : currentTestimonial ? (
              <div className="pub-carousel">
                <div className="pub-stars" aria-label={`${currentTestimonial.rating} out of 5 stars`}>
                  {Array.from({ length: currentTestimonial.rating }).map((_, idx) => (
                    <Star key={idx} size={18} fill="#F59E0B" />
                  ))}
                </div>
                <p className="pub-quote">“{currentTestimonial.review}”</p>
                <div className="pub-carousel-foot">
                  <div className="pub-person">
                    {currentTestimonial.avatarUrl ? (
                      <img
                        src={currentTestimonial.avatarUrl}
                        alt={currentTestimonial.name}
                        className="pub-person-avatar"
                      />
                    ) : (
                      <span className="pub-person-avatar" aria-hidden="true">
                        {getInitials(currentTestimonial.name)}
                      </span>
                    )}
                    <div>
                      <b>{currentTestimonial.name}</b>
                      <small>{currentTestimonial.designation}</small>
                    </div>
                  </div>

                  <div className="pub-carousel-controls">
                    <div className="pub-dots">
                      {testimonials.map((item, idx) => (
                        <button
                          key={item.id || item.name}
                          type="button"
                          aria-label={`View testimonial from ${item.name}`}
                          className={idx === testimonialIdx ? "active" : ""}
                          onClick={() => setTestimonialIdx(idx)}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      className="pub-circle-btn"
                      aria-label="Previous testimonial"
                      onClick={prevTestimonial}
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="pub-circle-btn"
                      aria-label="Next testimonial"
                      onClick={nextTestimonial}
                    >
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="pub-card-panel" style={{ textAlign: "center", color: "#64748B" }}>
                No student testimonials published yet.
              </div>
            )}
          </div>
        </section>

        {/* 9. INSTITUTION REGISTRATION & NETWORK CTA */}
        <section className="pub-section pub-section-white">
          <div className="pub-container">
            <div className="pub-cta-card">
              <div>
                <h2>Ready to Transform Your Institution with Our LMS?</h2>
                <p>
                  Partner with Unified LMS to manage campuses, courses,
                  instructors, and subscriptions from one unified cloud system.
                </p>
              </div>
              <Link to="/register-institution" className="pub-btn-white">
                Join our growing network of schools, colleges and training institutions <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* 11. INSTRUCTOR REGISTRATION & SIGN-IN SECTION (BEFORE FOOTER) */}
        <section className="pub-section pub-section-light" id="instructor-register">
          <div className="pub-container">
            <div className="pub-instructor-banner">
              <div>
                <span className="pub-kicker">Teach on Unified LMS</span>
                <h2>Share Your Expertise Worldwide</h2>
                <p>
                  Submit your instructor application to publish courses and
                  reach learners globally, or sign in to your approved account.
                </p>
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <Link to="/register-instructor" className="pub-btn-primary">
                  Are You a Teaching Professional? <ArrowRight size={16} />
                </Link>
                <Link to="/login" className="pub-btn-outline-sm">
                  Instructor Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {selectedCourse && (
        <CourseDetailModal
          courseSummary={selectedCourse}
          onClose={() => setSelectedCourse(null)}
        />
      )}
    </div>
  );
}

export default LandingPage;
