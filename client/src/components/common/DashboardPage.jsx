import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  BookOpen,
  School,
  GraduationCap,
  BriefcaseBusiness,
  Building2,
  FileText,
  ClipboardList,
  ArrowUpRight,
  UserRound,
  Mail,
  MapPin,
  BadgeCheck,
  IdCard,
  Building,
  CalendarDays,
  BookMarked,
  ShieldCheck,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/dashboard.css";

const labelFor = (value) => {
  if (!value) return "Not available";

  return String(value)
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const format = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "object") {
    return value.name || value.title || "Not available";
  }

  return String(value);
};

/* --------------------------------------------------
   TEACHER DASHBOARD
-------------------------------------------------- */

const teacherStats = [
  {
    label: "My Classes",
    key: "totalClasses",
    icon: School,
  },
  {
    label: "My Students",
    key: "totalStudents",
    icon: Users,
  },
  {
    label: "Lessons",
    key: "totalLessons",
    icon: BookOpen,
  },
  {
    label: "Assignments",
    key: "totalAssignments",
    icon: ClipboardList,
  },
];

function QuickActions() {
  const actions = [
    {
      title: "My Classes",
      description: "View your assigned classes",
      icon: School,
      path: "/teacher/classes",
    },
    {
      title: "My Students",
      description: "View student information",
      icon: Users,
      path: "/teacher/students",
    },
    {
      title: "Create Lessons",
      description: "Manage your lessons",
      icon: BookOpen,
      path: "/teacher/lessons",
    },
    {
      title: "Assignments",
      description: "Manage assignments",
      icon: FileText,
      path: "/teacher/assignments",
    },
  ];

  return (
    <section className="dashboard-section">
      <div className="dashboard-section-heading">
        <div>
          <h2>Quick Actions</h2>
          <p>Quick access to your teaching activities.</p>
        </div>
      </div>

      <div className="dashboard-grid">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              to={action.path}
              className="dashboard-card quick-action-card"
              key={action.title}
            >
              <div className="dashboard-card-icon">
                <Icon size={22} />
              </div>

              <div>
                <h3>{action.title}</h3>
                <p>{action.description}</p>
              </div>

              <ArrowUpRight size={18} className="quick-action-arrow" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function UpcomingAssignments({ assignments = [] }) {
  return (
    <section className="dashboard-section">
      <div className="dashboard-section-heading">
        <div>
          <h2>Upcoming Assignments</h2>
          <p>Keep track of your assignment activities.</p>
        </div>

        <Link to="/teacher/assignments" className="dashboard-view-link">
          View All <ArrowUpRight size={16} />
        </Link>
      </div>

      {assignments.length > 0 ? (
        <div className="dashboard-list">
          {assignments.map((assignment, index) => (
            <div
              className="dashboard-list-item"
              key={assignment.id || index}
            >
              <div className="dashboard-card-icon">
                <FileText size={20} />
              </div>

              <div className="dashboard-list-content">
                <h3>
                  {assignment.title ||
                    assignment.name ||
                    `Assignment ${index + 1}`}
                </h3>

                <p>
                  {assignment.subject?.name ||
                    assignment.subject ||
                    "Subject not specified"}
                </p>
              </div>

              <span className="dashboard-list-date">
                {assignment.dueDate
                  ? new Date(assignment.dueDate).toLocaleDateString()
                  : "No due date"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="dashboard-empty-state">
          <ClipboardList size={28} />
          <p>No upcoming assignments available.</p>
        </div>
      )}
    </section>
  );
}

function TeacherDashboard({ data }) {
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const firstName =
    data?.firstName ||
    user.firstName ||
    user.name?.split(" ")[0] ||
    "Teacher";

  const stats = teacherStats.map((item) => ({
    ...item,
    value: data?.[item.key] ?? data?.stats?.[item.key] ?? 0,
  }));

  const assignments =
    data?.upcomingAssignments ||
    data?.assignments ||
    [];

  return (
    <div className="dashboard-container">
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-welcome-label">
            TEACHER PORTAL
          </span>

          <h1>Welcome back, {firstName}!</h1>

          <p>
            Manage your classes, students, lessons and teaching activities
            from your dashboard.
          </p>
        </div>

        <div className="dashboard-welcome-icon">
          <GraduationCap size={52} />
        </div>
      </section>

      <section className="dashboard-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="dashboard-stat-card" key={stat.key}>
              <div className="dashboard-stat-icon">
                <Icon size={24} />
              </div>

              <div>
                <p>{stat.label}</p>
                <h2>{stat.value}</h2>
              </div>
            </div>
          );
        })}
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Teaching Overview</h2>
            <p>Your professional teaching information.</p>
          </div>

          <Link to="/teacher/profile" className="dashboard-view-link">
            View Profile <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <div className="dashboard-card-icon">
              <BriefcaseBusiness size={22} />
            </div>

            <h3>Teaching Role</h3>
            <p>Teacher</p>
          </div>

          <div className="dashboard-card">
            <div className="dashboard-card-icon">
              <Building2 size={22} />
            </div>

            <h3>Institution</h3>
            <p>
              {data?.institution?.name ||
                data?.institutionName ||
                "Institution information"}
            </p>
          </div>

          <div className="dashboard-card">
            <div className="dashboard-card-icon">
              <BookMarked size={22} />
            </div>

            <h3>Department</h3>
            <p>
              {data?.department?.name ||
                data?.departmentName ||
                "Department information"}
            </p>
          </div>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Today's Schedule</h2>
            <p>Stay organised with your teaching schedule.</p>
          </div>

          <Link to="/teacher/timetable" className="dashboard-view-link">
            View Timetable <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="dashboard-empty-state">
          <CalendarDays size={28} />
          <p>Your timetable will appear here.</p>
        </div>
      </section>

      <QuickActions />

      <UpcomingAssignments assignments={assignments} />
    </div>
  );
}

/* --------------------------------------------------
   TEACHER PROFILE
-------------------------------------------------- */

function ProfileDetail({ icon: Icon, label, value }) {
  return (
    <div className="profile-detail-item">
      <div className="profile-detail-icon">
        <Icon size={19} />
      </div>

      <div>
        <span>{label}</span>
        <p>{format(value)}</p>
      </div>
    </div>
  );
}

function TeacherProfile({ data }) {
  const firstName = data?.firstName || "";
  const lastName = data?.lastName || "";
  const fullName =
    `${firstName} ${lastName}`.trim() || "Teacher";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="teacher-profile-page">
      <div className="profile-page-heading">
        <div>
          <span>TEACHER PORTAL</span>
          <h1>My Profile</h1>
          <p>View your personal and professional information.</p>
        </div>
      </div>

      <section className="profile-hero-card">
        <div className="profile-avatar-large">
          {initials}
        </div>

        <div className="profile-hero-info">
          <h2>{fullName}</h2>
          <p>{format(data?.email)}</p>

          <div className="profile-role">
            <GraduationCap size={16} />
            Teacher
          </div>
        </div>

        <div className="profile-status">
          <ShieldCheck size={17} />
          Teacher Account
        </div>
      </section>

      <section className="profile-information-card">
        <div className="profile-section-heading">
          <div className="profile-section-icon">
            <UserRound size={21} />
          </div>

          <div>
            <h2>Personal Information</h2>
            <p>Your basic account details.</p>
          </div>
        </div>

        <div className="profile-details-grid">
          <ProfileDetail
            icon={UserRound}
            label="First Name"
            value={data?.firstName}
          />

          <ProfileDetail
            icon={UserRound}
            label="Last Name"
            value={data?.lastName}
          />

          <ProfileDetail
            icon={Mail}
            label="Email Address"
            value={data?.email}
          />
        </div>
      </section>

      <section className="profile-information-card">
        <div className="profile-section-heading">
          <div className="profile-section-icon">
            <BriefcaseBusiness size={21} />
          </div>

          <div>
            <h2>Professional Information</h2>
            <p>Your institution and employment details.</p>
          </div>
        </div>

        <div className="profile-details-grid">
          <ProfileDetail
            icon={IdCard}
            label="Employee Code"
            value={data?.employeeCode}
          />

          <ProfileDetail
            icon={Building}
            label="Institution"
            value={data?.institution?.name}
          />

          <ProfileDetail
            icon={MapPin}
            label="Department"
            value={data?.department?.name}
          />

          <ProfileDetail
            icon={BadgeCheck}
            label="Account Role"
            value="Teacher"
          />
        </div>
      </section>
    </div>
  );
}

/* --------------------------------------------------
   GENERIC DASHBOARD PAGE
-------------------------------------------------- */

export default function DashboardPage({ title, endpoint }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(endpoint);

        if (isMounted) {
          setData(response.data);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Unable to load information."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (endpoint) {
      fetchData();
    }

    return () => {
      isMounted = false;
    };
  }, [endpoint]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="dashboard-loader"></div>
        <p>Loading {title || "information"}...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <h2>Unable to load {title || "information"}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="dashboard-empty-state">
        <p>No information available.</p>
      </div>
    );
  }

  if (endpoint === "/teacher/dashboard") {
    return <TeacherDashboard data={data} />;
  }

  if (endpoint === "/teacher/profile") {
    return <TeacherProfile data={data} />;
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-page-heading">
        <h1>{title}</h1>
        <p>View and manage your {title?.toLowerCase()} information.</p>
      </div>

      <div className="dashboard-grid">
        {Object.entries(data).map(([key, value]) => (
          <div className="dashboard-card" key={key}>
            <h3>{labelFor(key)}</h3>
            <p>{format(value)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}