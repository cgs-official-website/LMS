import React, { useState } from "react";
import { COURSE_CATEGORIES } from "../data/lmsData";

export default function InstructorStudio({ messages, onAddCourse }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(COURSE_CATEGORIES[11]);
  const [duration, setDuration] = useState("8 Weeks");
  const [pricingType, setPricingType] = useState("Free");
  const [price, setPrice] = useState(999);
  const [thumbnail, setThumbnail] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [certificateTemplate, setCertificateTemplate] = useState("");
  const [moduleTitle, setModuleTitle] = useState("Module 1: Core Concepts");

  const handleFileRead = (file, setter) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setter(objectUrl);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    const newCourse = {
      id: `crs_${Date.now()}`,
      title,
      instructor: "Instructor (You)",
      institute: "Edu Insight Academy",
      category,
      duration,
      status: "Upcoming (Enrollment Open)",
      level: "Undergraduate",
      courseType: "Elective",
      credits: 3,
      pricingType,
      price: pricingType === "Paid" ? Number(price) : 0,
      enrolledCount: 0,
      dates: {
        starts: "01 Feb 2027",
        enrollEnds: "15 Feb 2027",
        examRegEnds: "01 Mar 2027",
        examDate: "20 Apr 2027"
      },
      thumbnail:
        thumbnail ||
        "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
      videoUrl,
      certificateTemplate,
      summary: "Published via Instructor Studio with media & certificate support.",
      modules: [{ week: "Week 1", title: moduleTitle, duration: "40 mins" }]
    };

    onAddCourse(newCourse);
    setTitle("");
    alert("Course created & added to Catalog!");
  };

  return (
    <div className="instructor-grid">
      <section className="panel-card">
        <h3>Super Admin Approval Messages</h3>
        <div className="msg-list">
          {messages.map((m) => (
            <div key={m.id} className="msg-card">
              <div className="msg-meta">
                <b>{m.from}</b> • <span>{m.time}</span>
              </div>
              <p>{m.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-card">
        <h3>Create Course (Image, Video & Certificate Upload)</h3>
        <form className="studio-form" onSubmit={handleCreate}>
          <input
            type="text"
            placeholder="Course Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {COURSE_CATEGORIES.filter((c) => c !== "All").map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="two-col">
            <select value={duration} onChange={(e) => setDuration(e.target.value)}>
              <option value="4 Weeks">4 Weeks</option>
              <option value="8 Weeks">8 Weeks</option>
              <option value="12 Weeks">12 Weeks</option>
            </select>
            <select value={pricingType} onChange={(e) => setPricingType(e.target.value)}>
              <option value="Free">Free</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          {pricingType === "Paid" && (
            <input
              type="number"
              placeholder="Price (INR)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          )}

          <input
            type="text"
            placeholder="Module 1 Title"
            value={moduleTitle}
            onChange={(e) => setModuleTitle(e.target.value)}
          />

          <label className="file-label">
            Course Thumbnail Image
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileRead(e.target.files?.[0], setThumbnail)}
            />
          </label>

          <label className="file-label">
            Course Lecture Video
            <input
              type="file"
              accept="video/*"
              onChange={(e) => handleFileRead(e.target.files?.[0], setVideoUrl)}
            />
          </label>

          <label className="file-label">
            Certificate Template (Image/PDF)
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => handleFileRead(e.target.files?.[0], setCertificateTemplate)}
            />
          </label>

          <button type="submit" className="btn-primary">
            Publish Course
          </button>
        </form>
      </section>
    </div>
  );
}