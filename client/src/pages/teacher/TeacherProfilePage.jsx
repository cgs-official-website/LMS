import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Building2,
  BriefcaseBusiness,
  GraduationCap,
  IdCard,
  Pencil,
  Save,
  X,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

import "../../styles/teacher/teacher-profile.css";

export default function TeacherProfilePage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadProfile() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/teacher/profile");

      const data = response.data.profile ?? response.data;

      setProfile(data);

      setForm({
        firstName: data.firstName || "",
        lastName: data.lastName || "",
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleCancel() {
    setForm({
      firstName: profile?.firstName || "",
      lastName: profile?.lastName || "",
    });

    setEditing(false);
    setError("");
    setSuccess("");
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.put("/teacher/profile", {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
      });

      const updatedProfile =
        response.data.profile ?? response.data;

      setProfile(updatedProfile);

      setForm({
        firstName: updatedProfile.firstName || "",
        lastName: updatedProfile.lastName || "",
      });

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");

    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  const fullName = profile
    ? `${profile.firstName || ""} ${profile.lastName || ""}`.trim()
    : user?.name || "Teacher";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (loading) {
    return (
      <div className="teacher-profile-loading">
        <RefreshCw className="profile-loading-icon" size={28} />
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (!profile && error) {
    return (
      <div className="teacher-profile-error-page">
        <AlertCircle size={35} />
        <h3>Unable to load profile</h3>
        <p>{error}</p>

        <button type="button" onClick={loadProfile}>
          <RefreshCw size={17} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="teacher-profile-page">

      {/* PAGE HEADER */}
      <div className="teacher-profile-header">
        <div>
          <span className="teacher-profile-eyebrow">
            ACCOUNT MANAGEMENT
          </span>

          <h1>My Profile</h1>

          <p>
            View and manage your personal and professional information.
          </p>
        </div>

        {!editing ? (
          <button
            type="button"
            className="teacher-profile-edit-btn"
            onClick={() => {
              setEditing(true);
              setSuccess("");
              setError("");
            }}
          >
            <Pencil size={17} />
            Edit Profile
          </button>
        ) : (
          <button
            type="button"
            className="teacher-profile-cancel-btn"
            onClick={handleCancel}
          >
            <X size={17} />
            Cancel
          </button>
        )}
      </div>

      {/* ALERT MESSAGES */}
      {error && (
        <div className="teacher-profile-alert error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="teacher-profile-alert success">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {/* PROFILE OVERVIEW */}
      <section className="teacher-profile-overview">

        <div className="teacher-profile-avatar">
          {initials || "T"}
        </div>

        <div className="teacher-profile-overview-info">
          <h2>{fullName}</h2>

          <p>
            <GraduationCap size={17} />
            Teacher
          </p>

          <span className="teacher-profile-status">
            <span />
            Active Account
          </span>
        </div>

        <div className="teacher-profile-overview-id">
          <span>EMPLOYEE ID</span>
          <strong>{profile.employeeCode || "Not available"}</strong>
        </div>
      </section>

      {/* PROFILE FORM */}
      <form onSubmit={handleSave}>

        {/* PERSONAL INFORMATION */}
        <section className="teacher-profile-card">

          <div className="teacher-profile-card-heading">
            <div className="teacher-profile-section-icon">
              <UserRound size={20} />
            </div>

            <div>
              <h3>Personal Information</h3>
              <p>Your basic personal details</p>
            </div>
          </div>

          <div className="teacher-profile-fields">

            <div className="teacher-profile-field">
              <label htmlFor="firstName">First Name</label>

              <input
                id="firstName"
                name="firstName"
                type="text"
                value={form.firstName}
                onChange={handleChange}
                disabled={!editing}
                placeholder="Enter first name"
              />
            </div>

            <div className="teacher-profile-field">
              <label htmlFor="lastName">Last Name</label>

              <input
                id="lastName"
                name="lastName"
                type="text"
                value={form.lastName}
                onChange={handleChange}
                disabled={!editing}
                placeholder="Enter last name"
              />
            </div>

            <div className="teacher-profile-field full-width">
              <label>Email Address</label>

              <div className="teacher-profile-readonly">
                <Mail size={17} />
                <span>{profile.email || "Not available"}</span>
                <small>Read only</small>
              </div>
            </div>

          </div>
        </section>

        {/* PROFESSIONAL INFORMATION */}
        <section className="teacher-profile-card">

          <div className="teacher-profile-card-heading">
            <div className="teacher-profile-section-icon professional">
              <BriefcaseBusiness size={20} />
            </div>

            <div>
              <h3>Professional Information</h3>
              <p>Your institution and employment details</p>
            </div>
          </div>

          <div className="teacher-profile-fields">

            <div className="teacher-profile-field">
              <label>Employee ID</label>

              <div className="teacher-profile-readonly">
                <IdCard size={17} />
                <span>
                  {profile.employeeCode || "Not available"}
                </span>
              </div>
            </div>

            <div className="teacher-profile-field">
              <label>Department</label>

              <div className="teacher-profile-readonly">
                <GraduationCap size={17} />
                <span>
                  {profile.department || "Not assigned"}
                </span>
              </div>
            </div>

            <div className="teacher-profile-field full-width">
              <label>Institution</label>

              <div className="teacher-profile-readonly">
                <Building2 size={17} />
                <span>
                  {profile.institution || "Not available"}
                </span>
              </div>
            </div>

            <div className="teacher-profile-field">
              <label>Account Role</label>

              <div className="teacher-profile-readonly">
                <UserRound size={17} />
                <span>Teacher</span>
              </div>
            </div>

            <div className="teacher-profile-field">
              <label>Account Status</label>

              <div className="teacher-profile-readonly status-field">
                <CheckCircle2 size={17} />
                <span>Active</span>
              </div>
            </div>

          </div>
        </section>

        {/* SAVE BUTTONS */}
        {editing && (
          <div className="teacher-profile-form-actions">
            <button
              type="button"
              className="teacher-profile-cancel-btn"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="teacher-profile-save-btn"
              disabled={saving}
            >
              {saving ? (
                <>
                  <RefreshCw size={17} className="profile-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        )}

      </form>

      {/* INFORMATION NOTE */}
      <div className="teacher-profile-note">
        <div>
          <AlertCircle size={19} />
        </div>

        <p>
          Your institution, department, employee ID and email
          information are managed by your institution administrator.
          Contact your administrator if any of these details need
          correction.
        </p>
      </div>

    </div>
  );
}