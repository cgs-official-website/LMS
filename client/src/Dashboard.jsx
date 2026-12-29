import React, { useState } from "react";

const CATEGORIES = [
  "All",
  "Aerospace Engineering",
  "Agricultural and Food Engineering",
  "Analytics and Decision Sciences",
  "Architecture and Planning",
  "Computer Science & Engineering",
  "Electrical, Electronics and Communications Engineering",
  "Mechanical Engineering",
  "Management Studies",
  "Applied Sciences"
];

const INITIAL_COURSES = [
  {
    id: "noc27_ee77",
    title: "A Brief Introduction of Micro - Sensors",
    instructor: "Prof. Santanu Talukder",
    institute: "IISER Bhopal",
    category: "Electrical, Electronics and Communications Engineering",
    duration: "4 Weeks",
    level: "Postgraduate",
    type: "Elective",
    pricing: "Free",
    priceValue: 0,
    status: "Upcoming",
    starts: "18 Jan 2027",
    enrollEnds: "25 Jan 2027",
    examDate: "21 Mar 2027",
    credits: 2,
    enrolled: 567,
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
    videoUrl: "",
    certificateName: "Micro-Sensors Certificate Template.pdf",
    outline: [
      "Week 1: Introduction to MEMS & Micro-Sensors",
      "Week 2: Pressure & Temperature Sensing Principles",
      "Week 3: Fabrication Techniques & Packaging",
      "Week 4: Signal Conditioning & Applications"
    ],
    books: ["Microsensors: Principles and Applications – Julian W. Gardner"]
  },
  {
    id: "noc27_cs12",
    title: "Full-Stack Web & Cloud Architecture",
    instructor: "Dr. Meenakshi Sundaram",
    institute: "IIT Madras",
    category: "Computer Science & Engineering",
    duration: "12 Weeks",
    level: "Undergraduate",
    type: "Core",
    pricing: "Paid",
    priceValue: 1499,
    status: "Upcoming",
    starts: "18 Jan 2027",
    enrollEnds: "25 Jan 2027",
    examDate: "18 Apr 2027",
    credits: 4,
    enrolled: 1240,
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80",
    videoUrl: "",
    certificateName: "Full-Stack Cloud Certificate.pdf",
    outline: [
      "Week 1-3: Modern React & Responsive SaaS UI",
      "Week 4-6: Node.js, REST APIs & Auth",
      "Week 7-9: SQL/NoSQL Databases & Prisma",
      "Week 10-12: Deployment, Docker & Cloud"
    ],
    books: ["Designing Data-Intensive Applications – Martin Kleppmann"]
  },
  {
    id: "noc27_ph09",
    title: "A Course on Superconductivity",
    instructor: "Prof. Saurabh Basu",
    institute: "IIT Guwahati",
    category: "Applied Sciences",
    duration: "12 Weeks",
    level: "Postgraduate",
    type: "Elective",
    pricing: "Free",
    priceValue: 0,
    status: "Upcoming",
    starts: "18 Jan 2027",
    enrollEnds: "25 Jan 2027",
    examDate: "18 Apr 2027",
    credits: 3,
    enrolled: 412,
    image: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=800&q=80",
    videoUrl: "",
    certificateName: "Superconductivity Certificate.pdf",
    outline: [
      "Week 1-4: Zero Resistance & Meissner Effect",
      "Week 5-8: BCS Theory & Cooper Pairs",
      "Week 9-12: High-Tc Superconductors & Devices"
    ],
    books: ["Introduction to Superconductivity – Michael Tinkham"]
  }
];

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "courses", label: "Courses", icon: "📚" },
  { id: "students", label: "Requests", icon: "👥" },
  { id: "instructor", label: "Instructor Studio", icon: "🎬" },
  { id: "messages", label: "Messages", icon: "✉️" },
  { id: "certificate", label: "Certificate", icon: "🎓" }
];

export default function Dashboard() {
  const [role, setRole] = useState("Learner"); // Learner | Instructor | Super Admin
  const [activeTab, setActiveTab] = useState("courses");
  const [collapsed, setCollapsed] = useState(false);

  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [priceFilter, setPriceFilter] = useState("All");
  const [durationFilter, setDurationFilter] = useState("All");

  const [previewCourse, setPreviewCourse] = useState(null);
  const [previewTab, setPreviewTab] = useState("summary");
  const [showCertModal, setShowCertModal] = useState(false);

  const [requests, setRequests] = useState([]);
  const [messages, setMessages] = useState([
    {
      id: "MSG-1",
      from: "Super Admin",
      text: "Welcome to the Instructor Portal. New learner approvals will appear here.",
      time: "Today"
    }
  ]);

  // Instructor Upload State
  const [newCourse, setNewCourse] = useState({
    title: "",
    instructor: "Prof. New Instructor",
    institute: "EduHorizon Institute",
    category: "Computer Science & Engineering",
    duration: "4 Weeks",
    pricing: "Free",
    priceValue: 0,
    image: "",
    videoUrl: "",
    certificateName: ""
  });

  const filteredCourses = courses.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.instructor.toLowerCase().includes(search.toLowerCase());
    const matchesCat = category === "All" || c.category === category;
    const matchesPrice = priceFilter === "All" || c.pricing === priceFilter;
    const matchesDur = durationFilter === "All" || c.duration === durationFilter;
    return matchesSearch && matchesCat && matchesPrice && matchesDur;
  });

  const sendEnrollmentRequest = (course) => {
    const req = {
      id: `REQ-${requests.length + 101}`,
      learner: "Individual Learner",
      courseId: course.id,
      courseTitle: course.title,
      pricing: course.pricing === "Paid" ? `Paid (₹${course.priceValue})` : "Free",
      status: "Pending",
      date: new Date().toLocaleDateString()
    };
    setRequests([req, ...requests]);
    setPreviewCourse(null);
    alert(`Request ${req.id} sent to Super Admin for "${course.title}"!`);
  };

  const handleRequestAction = (id, status) => {
    const target = requests.find((r) => r.id === id);
    setRequests(requests.map((r) => (r.id === id ? { ...r, status } : r)));
    if (target) {
      setMessages([
        {
          id: `MSG-${messages.length + 1}`,
          from: "Super Admin",
          text: `${status}: Learner request ${target.id} for "${target.courseTitle}" (${target.pricing}).`,
          time: "Just now"
        },
        ...messages
      ]);
    }
  };

  const handleFilePreview = (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (field === "certificateName") {
      setNewCourse((prev) => ({ ...prev, certificateName: file.name }));
    } else {
      const url = URL.createObjectURL(file);
      setNewCourse((prev) => ({ ...prev, [field]: url }));
    }
  };

  const publishCourse = (e) => {
    e.preventDefault();
    if (!newCourse.title.trim()) return alert("Please enter a course title.");
    const created = {
      id: `noc27_new_${courses.length + 1}`,
      title: newCourse.title,
      instructor: newCourse.instructor,
      institute: newCourse.institute,
      category: newCourse.category,
      duration: newCourse.duration,
      level: "Undergraduate",
      type: "Elective",
      pricing: newCourse.pricing,
      priceValue: newCourse.pricing === "Paid" ? Number(newCourse.priceValue) : 0,
      status: "Upcoming",
      starts: "18 Jan 2027",
      enrollEnds: "25 Jan 2027",
      examDate: "21 Mar 2027",
      credits: 2,
      enrolled: 1,
      image:
        newCourse.image ||
        "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80",
      videoUrl: newCourse.videoUrl,
      certificateName: newCourse.certificateName || "Course Certificate.pdf",
      outline: ["Week 1: Overview & Setup", "Week 2: Core Modules", "Week 3: Project & Exam"],
      books: ["Instructor Recommended Reading Material"]
    };
    setCourses([created, ...courses]);
    setNewCourse({
      title: "",
      instructor: "Prof. New Instructor",
      institute: "EduHorizon Institute",
      category: "Computer Science & Engineering",
      duration: "4 Weeks",
      pricing: "Free",
      priceValue: 0,
      image: "",
      videoUrl: "",
      certificateName: ""
    });
    setActiveTab("courses");
    alert("Course published to catalog!");
  };

  const pendingCount = requests.filter((r) => r.status === "Pending").length;

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "system-ui, sans-serif", background: "#F8F7FC", color: "#210F45" }}>
      {/* Collapsible Orange & White Sidebar */}
      <aside
        style={{
          width: collapsed ? 76 : 250,
          transition: "width 0.2s",
          background: "#fff",
          borderRight: "1px solid #EDE9FE",
          display: "flex",
          flexDirection: "column"
        }}
      >
        <div
          style={{
            background: "#C23E73",
            color: "#fff",
            padding: "16px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
          }}
        >
          {!collapsed && <div style={{ fontWeight: 800, fontSize: 18 }}>EduHorizon LMS</div>}
          <button
            onClick={() => setCollapsed(!collapsed)}
            style={{
              background: "rgba(255,255,255,0.25)",
              border: "none",
              color: "#fff",
              borderRadius: 6,
              padding: "4px 8px",
              cursor: "pointer",
              fontWeight: 700
            }}
          >
            {collapsed ? "»" : "«"}
          </button>
        </div>

        <nav style={{ padding: 10, display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() =>
                  item.id === "certificate" ? setShowCertModal(true) : setActiveTab(item.id)
                }
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "none",
                  cursor: "pointer",
                  background: active ? "#C23E73" : "transparent",
                  color: active ? "#fff" : "#334155",
                  fontWeight: active ? 700 : 500,
                  justifyContent: collapsed ? "center" : "flex-start"
                }}
              >
                <span style={{ fontSize: 18 }}>{item.icon}</span>
                {!collapsed && (
                  <span style={{ flex: 1, textAlign: "left" }}>{item.label}</span>
                )}
                {!collapsed && item.id === "students" && pendingCount > 0 && (
                  <span
                    style={{
                      background: active ? "#fff" : "#C23E73",
                      color: active ? "#C23E73" : "#fff",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 7px",
                      borderRadius: 99
                    }}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Role Switcher */}
        {!collapsed && (
          <div style={{ padding: 12, borderTop: "1px solid #EDE9FE" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
              SWITCH ROLE
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {["Learner", "Instructor", "Super Admin"].map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setRole(r);
                    if (r === "Super Admin") setActiveTab("students");
                    if (r === "Instructor") setActiveTab("instructor");
                    if (r === "Learner") setActiveTab("courses");
                  }}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 8,
                    border: "1px solid #C23E73",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 700,
                    background: role === r ? "#fff7ed" : "#fff",
                    color: "#C23E73"
                  }}
                >
                  {r} {role === r ? "✓" : ""}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: 24, overflowY: "auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24 }}>
              {activeTab === "courses" && "Explore Online Courses"}
              {activeTab === "dashboard" && `${role} Overview`}
              {activeTab === "students" && "Super Admin Approval Requests"}
              {activeTab === "instructor" && "Instructor Studio (Upload Media)"}
              {activeTab === "messages" && "Instructor Inbox (Approvals)"}
            </h1>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Active Role: <b>{role}</b> • Swayam-NPTEL Style Portal
            </p>
          </div>
          <button
            onClick={() => setShowCertModal(true)}
            style={{
              background: "#210F45",
              color: "#fff",
              border: "none",
              padding: "9px 14px",
              borderRadius: 8,
              cursor: "pointer",
              fontWeight: 600
            }}
          >
            Preview Certificate
          </button>
        </header>

        {/* DASHBOARD OVERVIEW */}
        {activeTab === "dashboard" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
            <div style={cardStyle}>
              <div style={mutedStyle}>Total Courses</div>
              <div style={statStyle}>{courses.length}</div>
            </div>
            <div style={cardStyle}>
              <div style={mutedStyle}>Pending Requests</div>
              <div style={{ ...statStyle, color: "#C23E73" }}>{pendingCount}</div>
            </div>
            <div style={cardStyle}>
              <div style={mutedStyle}>Approval Messages</div>
              <div style={statStyle}>{messages.length}</div>
            </div>
          </div>
        )}

        {/* COURSE CATALOG */}
        {activeTab === "courses" && (
          <>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
              <input
                placeholder="Search courses or professors..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ ...inputStyle, flex: "1 1 240px" }}
              />
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle}>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <select value={durationFilter} onChange={(e) => setDurationFilter(e.target.value)} style={inputStyle}>
                <option value="All">All Durations</option>
                <option value="4 Weeks">4 Weeks</option>
                <option value="12 Weeks">12 Weeks</option>
              </select>
              <select value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)} style={inputStyle}>
                <option value="All">Free & Paid</option>
                <option value="Free">Free</option>
                <option value="Paid">Paid</option>
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 18 }}>
              {filteredCourses.map((c) => (
                <div key={c.id} style={{ background: "#fff", borderRadius: 12, overflow: "hidden", border: "1px solid #EDE9FE", display: "flex", flexDirection: "column" }}>
                  <img src={c.image} alt={c.title} style={{ width: "100%", height: 150, objectFit: "cover" }} />
                  <div style={{ padding: 14, flex: 1, display: "flex", flexDirection: "column" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: c.pricing === "Paid" ? "#b45309" : "#15803d", background: c.pricing === "Paid" ? "#fef3c7" : "#dcfce7", padding: "2px 8px", borderRadius: 99 }}>
                        {c.pricing === "Paid" ? `Paid • ₹${c.priceValue}` : "Free"}
                      </span>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{c.duration}</span>
                    </div>
                    <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>{c.title}</h3>
                    <div style={{ fontSize: 13, color: "#475569", marginBottom: 10 }}>
                      {c.instructor} • {c.institute}
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", background: "#F8F7FC", padding: 8, borderRadius: 8, marginBottom: 12 }}>
                      Starts: <b>{c.starts}</b> • Exam: <b>{c.examDate}</b>
                    </div>
                    <button
                      onClick={() => {
                        setPreviewCourse(c);
                        setPreviewTab("summary");
                      }}
                      style={{
                        marginTop: "auto",
                        background: "#C23E73",
                        color: "#fff",
                        border: "none",
                        padding: "9px 12px",
                        borderRadius: 8,
                        cursor: "pointer",
                        fontWeight: 700
                      }}
                    >
                      Preview & Join Course
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* SUPER ADMIN APPROVAL PANEL */}
        {activeTab === "students" && (
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Learner Enrollment Requests</h3>
            {requests.length === 0 ? (
              <p style={mutedStyle}>No requests yet. Go to Courses → Preview & Join Course to send one.</p>
            ) : (
              requests.map((r) => (
                <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #EDE9FE" }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{r.id} — {r.courseTitle}</div>
                    <div style={{ fontSize: 13, color: "#64748b" }}>
                      {r.learner} • {r.pricing} • {r.date} • Status: <b>{r.status}</b>
                    </div>
                  </div>
                  {r.status === "Pending" && (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => handleRequestAction(r.id, "Approved")} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "7px 12px", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>
                        Approve
                      </button>
                      <button onClick={() => handleRequestAction(r.id, "Rejected")} style={{ background: "#dc2626", color: "#fff", border: "none", padding: "7px 12px", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* INSTRUCTOR STUDIO */}
        {activeTab === "instructor" && (
          <form onSubmit={publishCourse} style={{ ...cardStyle, maxWidth: 680 }}>
            <h3 style={{ marginTop: 0 }}>Create Course & Upload Assets</h3>
            <div style={{ display: "grid", gap: 12 }}>
              <input placeholder="Course Title *" value={newCourse.title} onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} style={inputStyle} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <input placeholder="Instructor Name" value={newCourse.instructor} onChange={(e) => setNewCourse({ ...newCourse, instructor: e.target.value })} style={inputStyle} />
                <select value={newCourse.category} onChange={(e) => setNewCourse({ ...newCourse, category: e.target.value })} style={inputStyle}>
                  {CATEGORIES.filter((c) => c !== "All").map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <select value={newCourse.duration} onChange={(e) => setNewCourse({ ...newCourse, duration: e.target.value })} style={inputStyle}>
                  <option value="4 Weeks">4 Weeks</option>
                  <option value="8 Weeks">8 Weeks</option>
                  <option value="12 Weeks">12 Weeks</option>
                </select>
                <select value={newCourse.pricing} onChange={(e) => setNewCourse({ ...newCourse, pricing: e.target.value })} style={inputStyle}>
                  <option value="Free">Free</option>
                  <option value="Paid">Paid</option>
                </select>
                {newCourse.pricing === "Paid" && (
                  <input type="number" placeholder="Price (₹)" value={newCourse.priceValue} onChange={(e) => setNewCourse({ ...newCourse, priceValue: e.target.value })} style={inputStyle} />
                )}
              </div>

              <label style={uploadLabelStyle}>
                <b>Course Cover Image:</b>
                <input type="file" accept="image/*" onChange={(e) => handleFilePreview(e, "image")} />
              </label>
              {newCourse.image && <img src={newCourse.image} alt="preview" style={{ height: 120, objectFit: "cover", borderRadius: 8 }} />}

              <label style={uploadLabelStyle}>
                <b>Course Intro Video:</b>
                <input type="file" accept="video/*" onChange={(e) => handleFilePreview(e, "videoUrl")} />
              </label>
              {newCourse.videoUrl && <video src={newCourse.videoUrl} controls style={{ height: 140, borderRadius: 8 }} />}

              <label style={uploadLabelStyle}>
                <b>Certificate Template (PDF/Image):</b>
                <input type="file" accept=".pdf,image/*" onChange={(e) => handleFilePreview(e, "certificateName")} />
              </label>
              {newCourse.certificateName && <div style={{ fontSize: 12, color: "#15803d" }}>Uploaded: {newCourse.certificateName}</div>}

              <button type="submit" style={{ background: "#C23E73", color: "#fff", border: "none", padding: "11px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>
                Publish Course to Catalog
              </button>
            </div>
          </form>
        )}

        {/* INSTRUCTOR MESSAGES */}
        {activeTab === "messages" && (
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Approval Notifications from Super Admin</h3>
            {messages.map((m) => (
              <div key={m.id} style={{ background: "#fff7ed", borderLeft: "4px solid #C23E73", padding: 12, marginBottom: 10, borderRadius: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{m.from} • <span style={{ color: "#64748b", fontWeight: 400 }}>{m.time}</span></div>
                <div style={{ marginTop: 4 }}>{m.text}</div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* COURSE PREVIEW MODAL */}
      {previewCourse && (
        <div style={modalBackdropStyle}>
          <div style={{ background: "#fff", borderRadius: 12, maxWidth: 760, width: "100%", maxHeight: "90vh", overflowY: "auto", padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <h2 style={{ margin: 0 }}>{previewCourse.title}</h2>
                <p style={{ margin: "4px 0 0", color: "#64748b" }}>
                  By {previewCourse.instructor} | {previewCourse.institute} | Enrolled: {previewCourse.enrolled}
                </p>
              </div>
              <button onClick={() => setPreviewCourse(null)} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer" }}>×</button>
            </div>

            <div style={{ display: "flex", gap: 8, margin: "16px 0", borderBottom: "1px solid #EDE9FE", paddingBottom: 8 }}>
              {["summary", "outline", "books", "certificate"].map((t) => (
                <button
                  key={t}
                  onClick={() => setPreviewTab(t)}
                  style={{
                    border: "none",
                    background: previewTab === t ? "#fff7ed" : "transparent",
                    color: previewTab === t ? "#C23E73" : "#475569",
                    fontWeight: 700,
                    padding: "6px 12px",
                    borderRadius: 6,
                    cursor: "pointer",
                    textTransform: "capitalize"
                  }}
                >
                  {t}
                </button>
              ))}
            </div>

            {previewTab === "summary" && (
              <div style={{ display: "grid", gap: 8, fontSize: 14 }}>
                <div><b>Category:</b> {previewCourse.category}</div>
                <div><b>Duration:</b> {previewCourse.duration}</div>
                <div><b>Level:</b> {previewCourse.level}</div>
                <div><b>Pricing:</b> {previewCourse.pricing === "Paid" ? `Paid (₹${previewCourse.priceValue})` : "Free"}</div>
                <div><b>Credits:</b> {previewCourse.credits}</div>
                {previewCourse.videoUrl && <video src={previewCourse.videoUrl} controls style={{ width: "100%", maxHeight: 220, marginTop: 8, borderRadius: 8 }} />}
              </div>
            )}
            {previewTab === "outline" && (
              <ul>{previewCourse.outline.map((w, i) => <li key={i}>{w}</li>)}</ul>
            )}
            {previewTab === "books" && (
              <ul>{previewCourse.books.map((b, i) => <li key={i}>{b}</li>)}</ul>
            )}
            {previewTab === "certificate" && (
              <p>Certificate file: <b>{previewCourse.certificateName}</b></p>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
              <button onClick={() => setPreviewCourse(null)} style={{ padding: "9px 14px", borderRadius: 8, border: "1px solid #C4B5FD", background: "#fff", cursor: "pointer" }}>
                Close
              </button>
              <button
                onClick={() => sendEnrollmentRequest(previewCourse)}
                style={{ padding: "9px 16px", borderRadius: 8, border: "none", background: "#C23E73", color: "#fff", fontWeight: 700, cursor: "pointer" }}
              >
                Send Enrollment Request to Super Admin
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE CERTIFICATE MODAL */}
      {showCertModal && (
        <div style={modalBackdropStyle}>
          <div style={{ background: "#fff", borderRadius: 12, maxWidth: 640, width: "100%", padding: 30, textAlign: "center", border: "8px solid #C23E73" }}>
            <h2 style={{ margin: "0 0 8px", color: "#C23E73" }}>EduHorizon LMS</h2>
            <h3 style={{ margin: "0 0 18px", fontSize: 26 }}>Certificate of Completion</h3>
            <p style={{ color: "#475569" }}>This is to certify that</p>
            <div style={{ fontSize: 24, fontWeight: 800, margin: "8px 0" }}>S. Sribhuvaneswari</div>
            <p style={{ color: "#475569" }}>has successfully completed the online course</p>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>{courses[0]?.title}</div>
            <div style={{ display: "flex", justifyContent: "center", gap: 10 }}>
              <button onClick={() => window.print()} style={{ background: "#C23E73", color: "#fff", border: "none", padding: "9px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>
                Print Certificate
              </button>
              <button onClick={() => setShowCertModal(false)} style={{ background: "#EDE9FE", border: "none", padding: "9px 16px", borderRadius: 8, cursor: "pointer" }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const cardStyle = { background: "#fff", padding: 20, borderRadius: 12, border: "1px solid #EDE9FE" };
const inputStyle = { padding: "9px 12px", borderRadius: 8, border: "1px solid #C4B5FD", fontSize: 14 };
const mutedStyle = { fontSize: 13, color: "#64748b" };
const statStyle = { fontSize: 28, fontWeight: 800, marginTop: 4 };
const uploadLabelStyle = { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, background: "#F8F7FC", padding: 10, borderRadius: 8, border: "1px dashed #C4B5FD" };
const modalBackdropStyle = { position: "fixed", inset: 0, background: "rgba(33, 15, 69,0.5)", display: "grid", placeItems: "center", padding: 16, zIndex: 50 };