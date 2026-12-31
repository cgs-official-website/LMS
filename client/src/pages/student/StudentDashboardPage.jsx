import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Video,
  ArrowUpRight,
  BookMarked,
  Award,
  TrendingUp,
  Building2,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/student/student-dashboard.css";

const EMPTY = {
  profile: null,
  courses: [],
  lessons: [],
  assignments: [],
  assessments: [],
  liveClasses: [],
  attendance: null,
};

function getArray(value, key) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.[key])) return value[key];
  return [];
}

function displayDate(value) {
  if (!value) return "Date not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function displayDateTime(value) {
  if (!value) return "Schedule not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Schedule not set";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function StatCard({ icon: Icon, label, value, caption, tone }) {
  return (
    <article className={`student-dash-stat ${tone || ""}`}>
      <div className="student-dash-stat-icon"><Icon size={22} /></div>
      <div className="student-dash-stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        {caption && <small>{caption}</small>}
      </div>
    </article>
  );
}

function SectionHeading({ title, subtitle, to, linkLabel = "View all" }) {
  return (
    <div className="student-dash-section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {to && <Link to={to}>{linkLabel}<ArrowUpRight size={15} /></Link>}
    </div>
  );
}

function EmptyMessage({ children }) {
  return <div className="student-dash-empty">{children}</div>;
}

export default function StudentDashboardPage() {
  const [dashboard, setDashboard] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadDashboard(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    const requests = await Promise.allSettled([
      api.get("/student/dashboard"),
      api.get("/student/courses"),
      api.get("/student/lessons"),
      api.get("/student/assignments"),
      api.get("/student/assessments"),
      api.get("/student/live-classes"),
      api.get("/student/attendance"),
    ]);

    const [profile, courses, lessons, assignments, assessments, liveClasses, attendance] = requests;

    if (profile.status === "rejected") {
      setError(
        profile.reason?.response?.data?.message ||
        profile.reason?.message ||
        "Unable to load your student dashboard."
      );
    }

    setDashboard({
      profile: profile.status === "fulfilled" ? profile.value.data : null,
      courses: courses.status === "fulfilled" ? getArray(courses.value.data, "courses") : [],
      lessons: lessons.status === "fulfilled" ? getArray(lessons.value.data, "lessons") : [],
      assignments: assignments.status === "fulfilled" ? getArray(assignments.value.data, "assignments") : [],
      assessments: assessments.status === "fulfilled" ? getArray(assessments.value.data, "assessments") : [],
      liveClasses: liveClasses.status === "fulfilled" ? getArray(liveClasses.value.data, "classes") : [],
      attendance: attendance.status === "fulfilled" ? attendance.value.data?.summary || null : null,
    });

    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const {
    profile,
    courses,
    lessons,
    assignments,
    assessments,
    liveClasses,
    attendance,
  } = dashboard;

  const completedLessons = useMemo(
    () => lessons.filter((lesson) => Boolean(lesson.isCompleted)).length,
    [lessons]
  );

  const lessonProgress = lessons.length
    ? Math.round((completedLessons / lessons.length) * 100)
    : 0;

  const pendingAssignments = assignments.filter((item) => !item.submitted);
  const submittedAssignments = assignments.length - pendingAssignments.length;

  const availableAssessments = assessments.filter(
    (item) => !(item.attempts && item.attempts.length > 0)
  );

  const liveNow = liveClasses.filter((item) => item.status === "LIVE");
  const upcomingLive = liveClasses.filter((item) => item.status === "SCHEDULED");

  const firstName =
    profile?.name?.trim()?.split(/\s+/)[0] ||
    profile?.firstName ||
    "Student";

  const classLabel = [
    profile?.section?.className,
    profile?.section?.name ? `Section ${profile.section.name}` : null,
  ].filter(Boolean).join(" · ");

  const upcomingItems = [
    ...pendingAssignments.map((item) => ({
      id: `assignment-${item.id}`,
      title: item.title || item.name || "Assignment",
      type: "Assignment",
      date: item.dueDate,
      path: "/student/assignments",
    })),
    ...availableAssessments.map((item) => ({
      id: `assessment-${item.id}`,
      title: item.title || "Examination",
      type: "Examination",
      date: firstDefined(item.scheduledAt, item.startDate, item.dueDate),
      path: "/student/assessments",
    })),
    ...upcomingLive.map((item) => ({
      id: `live-${item.id}`,
      title: item.title || item.name || "Live class",
      type: "Live class",
      date: firstDefined(item.scheduledAt, item.startTime, item.date),
      path: "/student/live-classes",
    })),
  ]
    .sort((a, b) => {
      const aTime = a.date ? new Date(a.date).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.date ? new Date(b.date).getTime() : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    })
    .slice(0, 5);

  if (loading) {
    return (
      <div className="student-dashboard-loading">
        <div className="student-dashboard-spinner" />
        <p>Preparing your learning dashboard...</p>
      </div>
    );
  }

  return (
    <div className="student-dashboard">
      <section className="student-dash-welcome">
        <div className="student-dash-welcome-content">
          <span className="student-dash-eyebrow">STUDENT LEARNING SPACE</span>
          <h1>
            Learn. <span className="st-hero-magenta">Focus.</span>{" "}
            <span className="st-hero-indigo">Succeed.</span>
          </h1>
          <p>
            Welcome back, <strong>{firstName}</strong> — stay ahead on your lessons,
            upcoming exams, and daily academic milestones.
          </p>
          <div className="student-dash-welcome-meta">
            {profile?.institution && <span><Building2 size={15} />{profile.institution}</span>}
            {classLabel && <span><GraduationCap size={15} />{classLabel}</span>}
            {profile?.rollNumber && <span><BookMarked size={15} />Roll No. {profile.rollNumber}</span>}
          </div>
        </div>
        <div className="student-dash-welcome-art">
  <img src="/student-hero.png" alt="Student learning illustration" />
</div>
      </section>

      {error && (
        <div className="student-dash-alert">
          <span>{error}</span>
          <button type="button" onClick={() => loadDashboard(true)}>Try again</button>
        </div>
      )}

      <section className="student-dash-stats">
        <StatCard
          icon={BookOpen}
          label="My Subjects"
          value={firstDefined(profile?.subjectCount, courses.length, 0)}
          caption="Institution subjects"
          tone="blue"
        />
        <StatCard
          icon={CheckCircle2}
          label="Lessons Completed"
          value={`${completedLessons}/${lessons.length}`}
          caption={`${lessonProgress}% lesson progress`}
          tone="yellow"
        />
        <StatCard
          icon={ClipboardList}
          label="Pending Assignments"
          value={pendingAssignments.length}
          caption={`${submittedAssignments} submitted`}
          tone="orange"
        />
        <StatCard
          icon={CalendarDays}
          label="Upcoming Exams"
          value={availableAssessments.length}
          caption="Assessments to complete"
          tone="coral"
        />
      </section>

      <div className="student-dash-main-grid">
        <section className="student-dash-panel student-dash-progress-panel">
          <SectionHeading
            title="My Learning Progress"
            subtitle="A quick look at your lesson completion."
            to="/student/lessons"
          />
          <div className="student-dash-progress-overview">
            <div className="student-dash-progress-ring" style={{ "--progress": `${lessonProgress}%` }}>
              <div><strong>{lessonProgress}%</strong><span>Completed</span></div>
            </div>
            <div className="student-dash-progress-details">
              <div><span className="student-dash-dot completed" />Completed lessons <strong>{completedLessons}</strong></div>
              <div><span className="student-dash-dot remaining" />Remaining lessons <strong>{Math.max(lessons.length - completedLessons, 0)}</strong></div>
              <p>{lessons.length ? "Keep going! Every completed lesson brings you closer to your learning goal." : "Your assigned lessons will appear here when they are available."}</p>
            </div>
          </div>
        </section>

        <section className="student-dash-panel student-dash-attendance-panel">
          <SectionHeading title="Attendance" subtitle="Your overall class attendance." to="/student/attendance" />
          <div className="student-dash-attendance-value">
            <strong>{attendance ? `${attendance.overallPercentage}%` : "—"}</strong>
            <span>Overall attendance</span>
          </div>
          <div className="student-dash-attendance-track">
            <span style={{ width: `${Math.min(Math.max(attendance?.overallPercentage || 0, 0), 100)}%` }} />
          </div>
          <div className="student-dash-attendance-counts">
            <div><span>Present</span><strong>{attendance?.presentCount ?? "—"}</strong></div>
            <div><span>Absent</span><strong>{attendance?.absentCount ?? "—"}</strong></div>
            <div><span>Total classes</span><strong>{attendance?.totalClasses ?? "—"}</strong></div>
          </div>
        </section>
      </div>

      <div className="student-dash-main-grid lower">
        <section className="student-dash-panel">
          <SectionHeading
            title="Upcoming Activities"
            subtitle="Assignments, examinations and live classes."
            to="/student/assignments"
          />
          {upcomingItems.length ? (
            <div className="student-dash-activity-list">
              {upcomingItems.map((item) => (
                <Link to={item.path} className="student-dash-activity" key={item.id}>
                  <div className={`student-dash-activity-icon ${item.type.toLowerCase().replace(" ", "-")}`}>
                    {item.type === "Assignment" ? <ClipboardList size={18} /> : item.type === "Examination" ? <BookMarked size={18} /> : <Video size={18} />}
                  </div>
                  <div className="student-dash-activity-copy">
                    <strong>{item.title}</strong>
                    <span>{item.type}</span>
                  </div>
                  <small>{displayDateTime(item.date)}</small>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyMessage>No upcoming activities are available right now.</EmptyMessage>
          )}
        </section>

        <section className="student-dash-panel">
          <SectionHeading
            title="Continue Learning"
            subtitle="Pick up where you left off."
            to="/student/lessons"
          />
          {lessons.length ? (
            <div className="student-dash-lesson-list">
              {lessons.filter((lesson) => !lesson.isCompleted).slice(0, 3).map((lesson) => (
                <Link to="/student/lessons" className="student-dash-lesson" key={lesson.id}>
                  <div className="student-dash-lesson-icon"><BookOpen size={19} /></div>
                  <div>
                    <strong>{lesson.title || "Untitled lesson"}</strong>
                    <span>{lesson.subject || lesson.chapter || "Assigned lesson"}</span>
                  </div>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
              {!lessons.some((lesson) => !lesson.isCompleted) && (
                <EmptyMessage>You've completed all currently assigned lessons. Great work!</EmptyMessage>
              )}
            </div>
          ) : (
            <EmptyMessage>Your assigned lessons will appear here.</EmptyMessage>
          )}
        </section>
      </div>

      <section className="student-dash-panel student-dash-courses-panel">
        <SectionHeading
          title="My Institution Courses"
          subtitle="Subjects assigned to your class."
          to="/student/courses"
        />
        {courses.length ? (
          <div className="student-dash-course-grid">
            {courses.slice(0, 4).map((course) => (
              <article className="student-dash-course-card" key={course.subjectId || course.id || course.code || course.name}>
                <div className="student-dash-course-icon"><BookOpen size={20} /></div>
                <div>
                  <h3>{course.name || course.subject?.name || "Subject"}</h3>
                  <p>{course.code || course.subject?.code || "Institution course"}</p>
                  <span>{course.teacher || course.teacherName || "Teacher not assigned"}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyMessage>No institution courses are assigned yet.</EmptyMessage>
        )}
      </section>

      <section className="student-dash-quick-actions">
        <SectionHeading title="Quick Access" subtitle="Jump directly to your learning activities." />
        <div className="student-dash-quick-grid">
          <Link to="/student/lessons"><BookOpen size={20} /><span>My Lessons</span><ArrowUpRight size={15} /></Link>
          <Link to="/student/resources"><BookMarked size={20} /><span>Learning Resources</span><ArrowUpRight size={15} /></Link>
          <Link to="/student/assessments"><ClipboardList size={20} /><span>Examinations</span><ArrowUpRight size={15} /></Link>
          <Link to="/student/live-classes"><Video size={20} /><span>Live Classes</span><ArrowUpRight size={15} /></Link>
          <Link to="/student/results"><Award size={20} /><span>My Results</span><ArrowUpRight size={15} /></Link>
          <button type="button" onClick={() => loadDashboard(true)} disabled={refreshing}>
            {refreshing ? <RefreshCw className="student-dash-refreshing" size={20} /> : <TrendingUp size={20} />}
            <span>{refreshing ? "Refreshing..." : "Refresh Progress"}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
