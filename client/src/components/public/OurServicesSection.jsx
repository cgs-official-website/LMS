import React from "react";
import {
  BarChart3,
  CheckCircle2,
  Cloud,
  FileCheck2,
  GraduationCap,
  Rocket,
  School,
} from "lucide-react";

const LMS_SERVICES = [
  {
    icon: School,
    title: "Integration with Schools",
    description:
      "Streamline K-12 academics with structured classrooms, timetables, and attendance workflows.",
    points: [
      "Student and Teacher Management",
      "Personalized training",
      "Classrooms, schedules and attendance tracking",
    ],
  },
  {
    icon: GraduationCap,
    title: "Integration with Colleges",
    description:
      "Manage multi-department higher education programs, semester courses, and evaluations.",
    points: [
      "Department and Course Management",
      "Exams and Assignments",
      "Grading and Performance",
    ],
  },
  {
    icon: Cloud,
    title: "LMS Platform with Subscriptions",
    description:
      "Deploy a secure multi-tenant cloud LMS tailored with flexible institutional and educator plans.",
    points: [
      "Cloud-Based LMS",
      "Flexible Subscription Plans",
      "Regular Updates, Backups & Multi-Device Access",
    ],
  },
  {
    icon: Rocket,
    title: "Educator & Training Enablement",
    description:
      "Empower trainers and independent educators to publish rich video courses and learning resources.",
    points: [
      "Structured modules, videos & PDF materials",
      "Automated learner assessments & quizzes",
      "Real-time enrollment & revenue analytics",
    ],
  },
  {
    icon: FileCheck2,
    title: "Assessments & Examination Suite",
    description:
      "Deliver online tests, MCQ quizzes, assignments, and instant evaluation feedback at scale.",
    points: [
      "MCQ, True/False & descriptive question banks",
      "Assignment submissions & grading workflows",
      "Instant learner progress tracking",
    ],
  },
  {
    icon: BarChart3,
    title: "Analytics, Governance & Support",
    description:
      "Monitor institutional growth, user activity, and role-based compliance from one central console.",
    points: [
      "Role-based dashboards & access control",
      "Exportable institutional & payment reports",
      "Dedicated Super Admin support workflow",
    ],
  },
];

function OurServicesSection() {
  return (
    <section className="pub-section pub-section-white" id="services">
      <div className="pub-container">
        <div className="pub-heading">
          <span className="pub-kicker">Our Services</span>
          <h2>Complete LMS Services for Every Learning Organization</h2>
          <p>
            Connect academic management, subscription delivery, assessments, and
            online course publishing under one unified platform.
          </p>
        </div>

        <div className="pub-services-grid pub-services-grid-3">
          {LMS_SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <article className="pub-service-card" key={service.title}>
                <div className="pub-icon-tile">
                  <Icon size={24} />
                </div>
                <h3>{service.title}</h3>
                <p className="pub-service-desc">{service.description}</p>
                <ul className="pub-check-list">
                  {service.points.map((point) => (
                    <li key={point}>
                      <CheckCircle2 size={16} />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default OurServicesSection;
