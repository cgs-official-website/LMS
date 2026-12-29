import React, { useMemo, useState } from "react";
import { COURSE_CATEGORIES } from "../data/lmsData";

export default function CourseCatalog({ courses, onSelectCourse, requests }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [duration, setDuration] = useState("All");
  const [pricing, setPricing] = useState("All");

  const filtered = useMemo(() => {
    return courses.filter((c) => {
      const matchSearch =
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.instructor.toLowerCase().includes(search.toLowerCase());
      const matchCat = category === "All" || c.category === category;
      const matchDur = duration === "All" || c.duration === duration;
      const matchPrice = pricing === "All" || c.pricingType === pricing;
      return matchSearch && matchCat && matchDur && matchPrice;
    });
  }, [courses, search, category, duration, pricing]);

  const getRequestStatus = (courseId) => {
    const req = requests.find((r) => r.courseId === courseId);
    return req ? req.status : null;
  };

  return (
    <section>
      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search courses or instructor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {COURSE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select value={duration} onChange={(e) => setDuration(e.target.value)}>
          <option value="All">All Durations</option>
          <option value="4 Weeks">4 Weeks</option>
          <option value="8 Weeks">8 Weeks</option>
          <option value="12 Weeks">12 Weeks</option>
        </select>
        <select value={pricing} onChange={(e) => setPricing(e.target.value)}>
          <option value="All">Free & Paid</option>
          <option value="Free">Free</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      <div className="course-grid">
        {filtered.map((course) => {
          const reqStatus = getRequestStatus(course.id);
          return (
            <article key={course.id} className="course-card">
              <img src={course.thumbnail} alt={course.title} className="course-thumb" />
              <div className="course-body">
                <div className="meta-row">
                  <span className="pill">{course.pricingType === "Free" ? "FREE" : `₹${course.price}`}</span>
                  <span className="pill subtle">{course.duration}</span>
                </div>
                <h3>{course.title}</h3>
                <p className="muted">
                  {course.instructor} • {course.institute}
                </p>
                <div className="dates-box">
                  <div>Course Starts: <b>{course.dates.starts}</b> ({course.duration})</div>
                  <div>Enrolment Ends: <b>{course.dates.enrollEnds}</b></div>
                  <div>Exam Date: <b>{course.dates.examDate}</b></div>
                </div>
                <button className="btn-primary" onClick={() => onSelectCourse(course)}>
                  {reqStatus ? `Status: ${reqStatus} (View)` : "View & Request Enrollment"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}