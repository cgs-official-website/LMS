import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

import api from "../../services/api";

function SubscriptionPlansSection() {
  const [planType, setPlanType] = useState("INSTITUTION");
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    api
      .get("/public/plans", { params: { planType } })
      .then((res) => {
        if (mounted) setPlans(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch((err) => {
        if (mounted) {
          setError(err.response?.data?.message || "Failed to load subscription plans.");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [planType]);

  return (
    <section className="pub-section pub-section-light" id="subscription-plans">
      <div className="pub-container">
        <div className="pub-heading">
          <span className="pub-kicker">Subscription Plans</span>
          <h2>Flexible Plans for Institutions &amp; Educators</h2>
          <p>
            Browse active cloud plans configured by Super Admin for schools,
            colleges, universities, training institutions, and instructors.
          </p>
        </div>

        <div style={{ textAlign: "center" }}>
          <div className="pub-tabs" role="tablist" aria-label="Subscription plan categories">
            <button
              type="button"
              role="tab"
              aria-selected={planType === "INSTITUTION"}
              className={`pub-tab-btn ${planType === "INSTITUTION" ? "active" : ""}`}
              onClick={() => setPlanType("INSTITUTION")}
            >
              Institution Plans
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={planType === "INSTRUCTOR"}
              className={`pub-tab-btn ${planType === "INSTRUCTOR" ? "active" : ""}`}
              onClick={() => setPlanType("INSTRUCTOR")}
            >
              Instructor Plans
            </button>
          </div>
        </div>

        {error && <div className="pub-alert-err">{error}</div>}

        {loading ? (
          <div className="pub-card-panel" style={{ textAlign: "center", color: "#64748B" }}>
            Loading subscription plans from PostgreSQL...
          </div>
        ) : plans.length > 0 ? (
          <div className="pub-plans-grid">
            {plans.map((plan, idx) => (
              <article
                key={plan.id}
                className={`pub-plan-card ${idx === 1 ? "featured" : ""}`}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <h3 style={{ margin: 0, color: "#1F2937", fontSize: 21 }}>{plan.name}</h3>
                  {plan.institutionType && planType === "INSTITUTION" && (
                    <span className="pub-course-cat">{plan.institutionType}</span>
                  )}
                </div>
                <p style={{ color: "#64748B", fontSize: 14, minHeight: 42 }}>
                  {plan.description || "Cloud LMS subscription package."}
                </p>
                <div className="pub-plan-price">
                  ₹{Number(plan.price).toLocaleString("en-IN")}{" "}
                  <small>/ {String(plan.billingDuration || "MONTHLY").toLowerCase()} ({plan.durationDays} days)</small>
                </div>
                <p style={{ fontSize: 13, color: "#4C1D95", fontWeight: 700, margin: "0 0 14px" }}>
                  {planType === "INSTITUTION"
                    ? `${Number(plan.studentLimit).toLocaleString("en-IN")} students · ${plan.storageLimitGb ?? 50} GB storage · ${plan.teacherLimit} teachers · ${plan.courseLimit ?? 25} courses`
                    : `${plan.courseLimit ?? 10} public courses · ${plan.storageLimitGb ?? 25} GB storage · ${plan.durationDays} days`}
                </p>
                <ul className="pub-check-list" style={{ flex: 1, marginBottom: 22 }}>
                  {(plan.modules || []).map((mod) => (
                    <li key={mod}>
                      <CheckCircle2 size={16} />
                      <span>{mod}</span>
                    </li>
                  ))}
                  {!(plan.modules || []).length && (
                    <li style={{ color: "#64748B" }}>Standard LMS access</li>
                  )}
                </ul>

                {planType === "INSTITUTION" ? (
                  <Link
                    to={`/register-institution?planId=${encodeURIComponent(plan.id)}`}
                    className="pub-btn-primary"
                    style={{ justifyContent: "center" }}
                  >
                    Get Started with {plan.name}
                  </Link>
                ) : (
                  <Link
                    to={`/register-instructor?planId=${encodeURIComponent(plan.id)}`}
                    className="pub-btn-primary"
                    style={{ justifyContent: "center" }}
                  >
                    Apply as Instructor ({plan.name})
                  </Link>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="pub-card-panel" style={{ textAlign: "center", color: "#64748B" }}>
            No active plans configured yet.
          </div>
        )}
      </div>
    </section>
  );
}

export default SubscriptionPlansSection;
