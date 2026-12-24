import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Video,
  CalendarDays,
  Clock,
  Radio,
  BookOpen,
  Search,
  RefreshCw,
  GraduationCap,
  Users,
  Play,
  CalendarCheck,
  CircleAlert,
} from "lucide-react";

import { liveClassesApi } from "../../services/liveClassesApi";
import "../../styles/student/student-live-classes.css";

const TABS = [
  { id: "ALL", label: "All classes" },
  { id: "LIVE", label: "Live now" },
  { id: "SCHEDULED", label: "Upcoming" },
  { id: "COMPLETED", label: "Completed" },
];

function formatDate(value) {
  if (!value) return "Date not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date not available";
  }

  return date.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatDuration(minutes) {
  if (!minutes) return "Duration not specified";

  if (minutes < 60) return `${minutes} minutes`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes
    ? `${hours} hr ${remainingMinutes} min`
    : `${hours} hr`;
}

export default function StudentLiveClassesPage() {
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");

  const loadClasses = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await liveClassesApi.studentList();

      setClasses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load your live classes.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadClasses();

    const interval = setInterval(() => {
      loadClasses(true);
    }, 30000);

    return () => clearInterval(interval);
  }, [loadClasses]);

  const liveClasses = useMemo(
    () => classes.filter((item) => item.status === "LIVE"),
    [classes]
  );

  const upcomingClasses = useMemo(
    () => classes.filter((item) => item.status === "SCHEDULED"),
    [classes]
  );

  const completedClasses = useMemo(
    () => classes.filter((item) => item.status === "COMPLETED"),
    [classes]
  );

  const filteredClasses = useMemo(() => {
    let result = [...classes];

    if (activeTab !== "ALL") {
      result = result.filter((item) => item.status === activeTab);
    }

    const query = search.trim().toLowerCase();

    if (query) {
      result = result.filter((item) =>
        [
          item.title,
          item.subject,
          item.teacher,
          item.className,
          item.section,
          item.description,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))
      );
    }

    return result.sort((a, b) => {
      return (
        new Date(a.scheduledAt).getTime() -
        new Date(b.scheduledAt).getTime()
      );
    });
  }, [classes, activeTab, search]);

  function joinClass(id) {
    navigate(`/student/live-classes/${id}/room`);
  }

  return (
    <div className="student-live-page">

      {/* PAGE HEADER */}

      <section className="student-live-header">
        <div className="student-live-header-content">
          <span className="student-live-eyebrow">
            YOUR VIRTUAL CLASSROOM
          </span>

          <h1>Live Classes</h1>

          <p>
            Attend interactive learning sessions and connect
            with your teachers in real time.
          </p>
        </div>

        <div className="student-live-header-icon">
          <Video size={34} />
        </div>
      </section>

      {/* STATISTICS */}

      <section className="student-live-stats">

        <StatCard
          icon={<Radio />}
          label="Live now"
          value={liveClasses.length}
          type="live"
        />

        <StatCard
          icon={<CalendarDays />}
          label="Upcoming"
          value={upcomingClasses.length}
          type="upcoming"
        />

        <StatCard
          icon={<BookOpen />}
          label="Completed"
          value={completedClasses.length}
          type="completed"
        />

      </section>

      {/* LIVE NOW HIGHLIGHT */}

      {!loading && liveClasses.length > 0 && (
        <section className="student-live-highlight">

          <div className="student-live-highlight-icon">
            <Radio size={22} />
          </div>

          <div className="student-live-highlight-content">
            <span>HAPPENING NOW</span>

            <h2>
              {liveClasses.length} class
              {liveClasses.length > 1 ? "es are" : " is"} live!
            </h2>

            <p>
              Your teacher is conducting a live learning session.
              Join now to participate.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab("LIVE");
              setSearch("");
            }}
          >
            View live classes
          </button>

        </section>
      )}

      {/* SEARCH AND FILTER */}

      <section className="student-live-toolbar">

        <div className="student-live-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search classes, subjects or teachers..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="student-live-refresh"
          onClick={() => loadClasses(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "student-live-spinning" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>

      </section>

      {/* TABS */}

      <div className="student-live-tabs">
        {TABS.map((tab) => {
          const count =
            tab.id === "ALL"
              ? classes.length
              : classes.filter(
                  (item) => item.status === tab.id
                ).length;

          return (
            <button
              type="button"
              key={tab.id}
              className={
                activeTab === tab.id
                  ? "student-live-tab active"
                  : "student-live-tab"
              }
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}

              <span>{count}</span>
            </button>
          );
        })}
      </div>

      {/* ERROR */}

      {error && (
        <div className="student-live-error">
          <CircleAlert size={19} />
          <span>{error}</span>

          <button onClick={() => loadClasses()}>
            Try again
          </button>
        </div>
      )}

      {/* LOADING */}

      {loading ? (
        <div className="student-live-empty">
          <RefreshCw
            size={30}
            className="student-live-spinning"
          />

          <h3>Loading your classes...</h3>

          <p>Please wait while we retrieve your schedule.</p>
        </div>
      ) : filteredClasses.length === 0 ? (
        <div className="student-live-empty">

          <div className="student-live-empty-icon">
            <Video size={32} />
          </div>

          <h3>
            {search
              ? "No matching classes found"
              : activeTab === "LIVE"
              ? "No classes are live right now"
              : activeTab === "SCHEDULED"
              ? "No upcoming classes"
              : activeTab === "COMPLETED"
              ? "No completed classes yet"
              : "No live classes scheduled"}
          </h3>

          <p>
            {search
              ? "Try searching with a different keyword."
              : "Your teachers' scheduled sessions will appear here."}
          </p>

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
            >
              Clear search
            </button>
          )}

        </div>
      ) : (
        <section className="student-live-list">

          <div className="student-live-list-heading">
            <div>
              <h2>
                {activeTab === "ALL"
                  ? "Your classes"
                  : TABS.find((tab) => tab.id === activeTab)?.label}
              </h2>

              <p>
                {filteredClasses.length} class
                {filteredClasses.length !== 1 ? "es" : ""} found
              </p>
            </div>
          </div>

          <div className="student-live-grid">
            {filteredClasses.map((item) => (
              <StudentClassCard
                key={item.id}
                item={item}
                onJoin={joinClass}
              />
            ))}
          </div>

        </section>
      )}

    </div>
  );
}

function StatCard({ icon, label, value, type }) {
  return (
    <article className={`student-live-stat ${type}`}>
      <div className="student-live-stat-icon">
        {icon}
      </div>

      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

function StudentClassCard({ item, onJoin }) {
  const isLive = item.status === "LIVE";
  const isCompleted = item.status === "COMPLETED";
  const isCancelled = item.status === "CANCELLED";

  return (
    <article
      className={`student-live-card ${
        isLive ? "is-live" : ""
      }`}
    >

      <div className="student-live-card-top">

        <span
          className={`student-live-status ${item.status.toLowerCase()}`}
        >
          {isLive && <span className="student-live-status-dot" />}

          {item.status}
        </span>

        <span className="student-live-duration">
          <Clock size={14} />

          {formatDuration(item.durationMinutes)}
        </span>

      </div>

      <div className="student-live-card-title">
        <h3>{item.title}</h3>

        {item.description && (
          <p>{item.description}</p>
        )}
      </div>

      <div className="student-live-subject">
        <BookOpen size={16} />

        <span>{item.subject || "Subject not specified"}</span>
      </div>

      <div className="student-live-card-details">

        <div>
          <CalendarDays size={16} />

          <span>{formatDate(item.scheduledAt)}</span>
        </div>

        <div>
          <GraduationCap size={16} />

          <span>{item.teacher || "Teacher"}</span>
        </div>

        <div>
          <Users size={16} />

          <span>
            {item.className || "Class"}
            {item.section ? ` · ${item.section}` : ""}
          </span>
        </div>

      </div>

      {isLive ? (
        <button
          type="button"
          className="student-live-join-button"
          onClick={() => onJoin(item.id)}
        >
          <Play size={17} fill="currentColor" />
          Join live class
        </button>
      ) : isCompleted ? (
        <div className="student-live-card-footer completed">
          <CalendarCheck size={17} />
          This class has been completed.
        </div>
      ) : isCancelled ? (
        <div className="student-live-card-footer cancelled">
          This class has been cancelled.
        </div>
      ) : (
        <div className="student-live-card-footer upcoming">
          <Clock size={17} />
          Waiting for the class to start
        </div>
      )}

    </article>
  );
}