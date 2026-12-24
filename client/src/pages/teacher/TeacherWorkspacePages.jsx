import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Award,
  BarChart3,
  Settings,
  CircleHelp,
  Save,
  Search,
  Upload,
  FileText,
  Clock,
  CheckCircle2,
} from "lucide-react";

import "../../styles/teacher/teacher-workspace.css";

function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="tw-page-header">
      <div>
        <span>{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="tw-empty-state">
      <div><Icon size={30} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

// MY COURSES
export function TeacherCoursesPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="tw-page">
      <PageHeader
        eyebrow="TEACHING WORKSPACE"
        title="My Courses"
        description="Manage your institution courses and public learning courses."
        action={
          <Link className="tw-primary-button" to="/teacher/create-course">
            <Plus size={17} /> Create Course
          </Link>
        }
      />

      <div className="tw-toolbar">
        <div className="tw-search">
          <Search size={17} />
          <input
            placeholder="Search your courses..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <EmptyState
        icon={BookOpen}
        title="Your courses will appear here"
        description="Courses you create or teach will be listed here. Course data will be connected to your backend in the next integration step."
      />
    </div>
  );
}

// CREATE COURSE
export function TeacherCreateCoursePage() {
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    level: "Beginner",
    visibility: "INSTITUTION",
  });

  const [message, setMessage] = useState("");

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function saveDraft(event) {
    event.preventDefault();

    if (!form.title.trim()) {
      setMessage("Please enter a course title.");
      return;
    }

    localStorage.setItem(
      "teacher-course-draft",
      JSON.stringify(form)
    );

    setMessage("Draft saved in this browser. Backend publishing will be connected after the course API is inspected.");
  }

  return (
    <div className="tw-page">
      <PageHeader
        eyebrow="COURSE CREATION"
        title="Create New Course"
        description="Prepare a structured learning experience for your students."
      />

      <form className="tw-form-card" onSubmit={saveDraft}>
        <div className="tw-form-heading">
          <BookOpen size={22} />
          <div>
            <h2>Course Information</h2>
            <p>Enter the basic details of your course.</p>
          </div>
        </div>

        <label>
          Course Title *
          <input
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="e.g. Introduction to Python"
            required
          />
        </label>

        <label>
          Course Description
          <textarea
            rows="5"
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="What will students learn from this course?"
          />
        </label>

        <div className="tw-form-grid">
          <label>
            Category
            <input
              value={form.category}
              onChange={(event) => update("category", event.target.value)}
              placeholder="e.g. Programming"
            />
          </label>

          <label>
            Difficulty Level
            <select
              value={form.level}
              onChange={(event) => update("level", event.target.value)}
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
        </div>

        <label>
          Course Type
          <select
            value={form.visibility}
            onChange={(event) => update("visibility", event.target.value)}
          >
            <option value="INSTITUTION">Institution Course</option>
            <option value="PUBLIC">Public Course</option>
          </select>
        </label>

        <div className="tw-form-actions">
          <button className="tw-primary-button" type="submit">
            <Save size={17} /> Save Draft
          </button>
        </div>

        {message && <div className="tw-message">{message}</div>}
      </form>
    </div>
  );
}

// ANALYTICS
export function TeacherAnalyticsPage() {
  return (
    <div className="tw-page">
      <PageHeader
        eyebrow="TEACHING INSIGHTS"
        title="Analytics"
        description="Understand course engagement and learning progress."
      />

      <div className="tw-stat-grid">
        {[
          ["Course Engagement", "--", "Based on course activity"],
          ["Course Completion", "--", "Completion rate"],
          ["Student Growth", "--", "Enrolment trend"],
          ["Learning Activity", "--", "Recent student activity"],
        ].map(([label, value, detail]) => (
          <div className="tw-stat-card" key={label}>
            <BarChart3 size={22} />
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{detail}</small>
          </div>
        ))}
      </div>

      <EmptyState
        icon={BarChart3}
        title="Analytics data will appear here"
        description="We'll connect course enrolments, completion rates and student engagement to your actual database."
      />
    </div>
  );
}

// SETTINGS
export function TeacherSettingsPage() {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    classReminders: true,
    assessmentAlerts: true,
    revisionAlerts: true,
  });

  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("teacher-preferences");
    if (stored) setSettings(JSON.parse(stored));
  }, []);

  function toggle(key) {
    setSettings((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
    setSaved(false);
  }

  function save() {
    localStorage.setItem(
      "teacher-preferences",
      JSON.stringify(settings)
    );
    setSaved(true);
  }

  return (
    <div className="tw-page">
      <PageHeader
        eyebrow="ACCOUNT PREFERENCES"
        title="Settings"
        description="Manage your teaching workspace preferences."
      />

      <div className="tw-form-card">
        <div className="tw-form-heading">
          <Settings size={22} />
          <div>
            <h2>Notification Preferences</h2>
            <p>Choose which notifications you want to receive.</p>
          </div>
        </div>

        {[
          ["emailNotifications", "Email notifications"],
          ["classReminders", "Live class reminders"],
          ["assessmentAlerts", "Assessment alerts"],
          ["revisionAlerts", "Revision reminders"],
        ].map(([key, label]) => (
          <label className="tw-toggle-row" key={key}>
            <span>{label}</span>
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={() => toggle(key)}
            />
          </label>
        ))}

        <button className="tw-primary-button" onClick={save}>
          <Save size={17} /> Save Preferences
        </button>

        {saved && <div className="tw-message">Preferences saved in this browser.</div>}
      </div>
    </div>
  );
}

// MY CERTIFICATES
export function TeacherCertificatesPage() {
  return (
    <div className="tw-page">
      <PageHeader
        eyebrow="ACHIEVEMENTS"
        title="My Certificates"
        description="View certificates earned from completed learning courses."
      />

      <EmptyState
        icon={Award}
        title="No certificates available yet"
        description="Your earned course certificates will appear here when certificate records are connected."
      />
    </div>
  );
}

// HELP & SUPPORT
export function TeacherHelpPage() {
  const [form, setForm] = useState({
    subject: "",
    category: "Technical Issue",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);

  function submit(event) {
    event.preventDefault();

    const previous = JSON.parse(
      localStorage.getItem("teacher-support-drafts") || "[]"
    );

    previous.push({
      ...form,
      createdAt: new Date().toISOString(),
    });

    localStorage.setItem(
      "teacher-support-drafts",
      JSON.stringify(previous)
    );

    setSubmitted(true);
    setForm({
      subject: "",
      category: "Technical Issue",
      message: "",
    });
  }

  return (
    <div className="tw-page">
      <PageHeader
        eyebrow="WE ARE HERE TO HELP"
        title="Help & Support"
        description="Tell us about an issue or ask for assistance."
      />

      <form className="tw-form-card" onSubmit={submit}>
        <div className="tw-form-heading">
          <CircleHelp size={22} />
          <div>
            <h2>Submit a Support Request</h2>
            <p>Describe the issue you are facing.</p>
          </div>
        </div>

        <label>
          Subject
          <input
            required
            value={form.subject}
            onChange={(event) =>
              setForm({ ...form, subject: event.target.value })
            }
            placeholder="Enter your issue"
          />
        </label>

        <label>
          Category
          <select
            value={form.category}
            onChange={(event) =>
              setForm({ ...form, category: event.target.value })
            }
          >
            <option>Technical Issue</option>
            <option>Course Management</option>
            <option>Assessment Issue</option>
            <option>Account Help</option>
            <option>Other</option>
          </select>
        </label>

        <label>
          Description
          <textarea
            rows="5"
            required
            value={form.message}
            onChange={(event) =>
              setForm({ ...form, message: event.target.value })
            }
            placeholder="Explain your issue..."
          />
        </label>

        <button className="tw-primary-button" type="submit">
          Submit Request
        </button>

        {submitted && (
          <div className="tw-message">
            Your request has been saved locally. Server-side support submission will be connected after inspecting the support API.
          </div>
        )}
      </form>
    </div>
  );
}