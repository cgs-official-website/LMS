import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  GraduationCap,
  Building2,
  IdCard,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  BookOpen,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/student/student-profile.css";

export default function StudentProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProfile() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/student/profile");

      const data = response.data.profile ?? response.data.student ?? response.data;

      setProfile(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your profile information."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  const getValue = (...values) => {
    const value = values.find(
      (item) => item !== null && item !== undefined && item !== ""
    );

    if (!value) return "Not available";

    if (typeof value === "object") {
      return value.name || value.title || "Not available";
    }

    return String(value);
  };

  const fullName = profile
    ? [
        profile.firstName,
        profile.lastName,
      ].filter(Boolean).join(" ") ||
      profile.name ||
      "Student"
    : "Student";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (loading) {
    return (
      <div className="student-profile-loading">
        <RefreshCw size={30} className="student-profile-spin" />
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="student-profile-error">
        <AlertCircle size={35} />
        <h2>Unable to load profile</h2>
        <p>{error}</p>

        <button onClick={loadProfile}>
          <RefreshCw size={17} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="student-profile-page">

      {/* PAGE HEADER */}

      <div className="student-profile-heading">
        <div>
          <span className="student-profile-eyebrow">
            STUDENT PORTAL
          </span>

          <h1>My Profile</h1>

          <p>
            View your personal, academic and account information.
          </p>
        </div>
      </div>

      {/* PROFILE HERO */}

      <section className="student-profile-hero">

        <div className="student-profile-avatar">
          {initials || "ST"}
        </div>

        <div className="student-profile-hero-info">
          <h2>{fullName}</h2>

          <p>
            <GraduationCap size={17} />
            Student
          </p>

          <span className="student-profile-active">
            <span />
            Active Account
          </span>
        </div>

        <div className="student-profile-hero-badge">
          <ShieldCheck size={25} />
          <div>
            <strong>Student Account</strong>
            <span>Unified LMS</span>
          </div>
        </div>

      </section>

      {/* PERSONAL INFORMATION */}

      <section className="student-profile-card">

        <div className="student-profile-card-heading">
          <div className="student-profile-section-icon">
            <UserRound size={21} />
          </div>

          <div>
            <h3>Personal Information</h3>
            <p>Your registered personal details</p>
          </div>
        </div>

        <div className="student-profile-grid">

          <ProfileField
            icon={UserRound}
            label="Full Name"
            value={fullName}
          />

          <ProfileField
            icon={Mail}
            label="Email Address"
            value={getValue(profile?.email)}
          />

          <ProfileField
            icon={IdCard}
            label="Student ID"
            value={getValue(
              profile?.studentCode,
              profile?.studentId,
              profile?.rollNumber
            )}
          />

          <ProfileField
            icon={ShieldCheck}
            label="Account Role"
            value="Student"
          />

        </div>
      </section>

      {/* ACADEMIC INFORMATION */}

      <section className="student-profile-card">

        <div className="student-profile-card-heading">
          <div className="student-profile-section-icon academic">
            <BookOpen size={21} />
          </div>

          <div>
            <h3>Academic Information</h3>
            <p>Your institution and academic details</p>
          </div>
        </div>

        <div className="student-profile-grid">

          <ProfileField
            icon={Building2}
            label="Institution"
            value={getValue(
              profile?.institution?.name,
              profile?.institutionName,
              profile?.institution
            )}
          />

          <ProfileField
            icon={GraduationCap}
            label="Department"
            value={getValue(
              profile?.department?.name,
              profile?.departmentName,
              profile?.department
            )}
          />

          <ProfileField
            icon={BookOpen}
            label="Class"
            value={getValue(
              profile?.class?.name,
              profile?.className,
              profile?.class
            )}
          />

          <ProfileField
            icon={IdCard}
            label="Section"
            value={getValue(
              profile?.section?.name,
              profile?.sectionName,
              profile?.section
            )}
          />

        </div>
      </section>

      {/* INFORMATION NOTE */}

      <div className="student-profile-note">
        <CheckCircle2 size={20} />

        <p>
          Your academic information is managed by your institution.
          If any details are incorrect, please contact your institution
          administrator.
        </p>
      </div>

    </div>
  );
}

function ProfileField({ icon: Icon, label, value }) {
  return (
    <div className="student-profile-field">

      <div className="student-profile-field-icon">
        <Icon size={19} />
      </div>

      <div>
        <span>{label}</span>
        <strong>{value || "Not available"}</strong>
      </div>

    </div>
  );
}