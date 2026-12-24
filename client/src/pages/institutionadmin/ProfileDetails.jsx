import { useEffect, useState } from "react";
import {
  UserRound,
  Building2,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  ShieldCheck,
  Edit3,
  Save,
  X,
  RefreshCw,
  Globe,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

import "../../styles/institution-profile.css";

export default function InstitutionProfileDetails() {
  const { user, fetchCurrentUser } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/institution/settings");

      const result = response.data;

      setData(result);

      setForm({
        firstName: result.account?.firstName || "",
        lastName: result.account?.lastName || "",
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load profile details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.put(
        "/institution/settings/account",
        {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
        }
      );

      await fetchCurrentUser();
      await loadProfile();

      setEditing(false);

      setMessage(
        response.data.message ||
          "Profile updated successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const cancelEditing = () => {
    setForm({
      firstName: data?.account?.firstName || "",
      lastName: data?.account?.lastName || "",
    });

    setEditing(false);
    setError("");
  };

  if (loading) {
    return (
      <div className="ip-state">
        <RefreshCw className="ip-spin" size={28} />
        <p>Loading profile details...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="ip-state ip-error">
        <AlertCircle size={30} />
        <p>{error || "Profile information unavailable."}</p>

        <button onClick={loadProfile}>Try again</button>
      </div>
    );
  }

  const account = data.account || {};
  const institution = data.institution || {};
  const preferences = data.preferences || {};

  const displayName =
    `${account.firstName || ""} ${account.lastName || ""}`.trim() ||
    user?.name ||
    "Institution Admin";

  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="ip-page">

      {/* PAGE HEADER */}

      <div className="ip-heading">
        <div>
          <span className="ip-eyebrow">
            ACCOUNT MANAGEMENT
          </span>

          <h1>Profile Details</h1>

          <p>
            View and manage your administrator account and
            institution information.
          </p>
        </div>

        <div className="ip-heading-icon">
          <UserRound size={27} />
        </div>
      </div>

      {/* MESSAGES */}

      {message && (
        <div className="ip-alert success">
          <CheckCircle2 size={18} />
          {message}
          <button onClick={() => setMessage("")}>
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="ip-alert error">
          <AlertCircle size={18} />
          {error}
          <button onClick={() => setError("")}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* PROFILE HERO */}

      <section className="ip-hero">
        <div className="ip-avatar">
          {initial}
        </div>

        <div className="ip-hero-info">
          <span className="ip-role-badge">
            <ShieldCheck size={14} />
            Institution Administrator
          </span>

          <h2>{displayName}</h2>

          <p>{account.email || user?.email}</p>

          <div className="ip-hero-meta">
            <span>
              <Building2 size={15} />
              {institution.name || "Institution"}
            </span>

            <span>
              <CheckCircle2 size={15} />
              {user?.role || account.role || "INSTITUTION_ADMIN"}
            </span>
          </div>
        </div>

        {!editing && (
          <button
            className="ip-edit-btn"
            onClick={() => {
              setEditing(true);
              setMessage("");
              setError("");
            }}
          >
            <Edit3 size={16} />
            Edit Profile
          </button>
        )}
      </section>

      {/* PERSONAL INFORMATION */}

      <section className="ip-card">

        <div className="ip-card-heading">
          <div className="ip-section-icon">
            <UserRound size={19} />
          </div>

          <div>
            <h3>Personal Information</h3>
            <p>Your administrator account details</p>
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSave}>
            <div className="ip-form-grid">

              <div className="ip-field">
                <label>First Name</label>

                <input
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                  placeholder="Enter first name"
                  required
                />
              </div>

              <div className="ip-field">
                <label>Last Name</label>

                <input
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                  placeholder="Enter last name"
                  required
                />
              </div>

            </div>

            <div className="ip-form-actions">
              <button
                type="button"
                className="ip-cancel-btn"
                onClick={cancelEditing}
                disabled={saving}
              >
                <X size={16} />
                Cancel
              </button>

              <button
                type="submit"
                className="ip-save-btn"
                disabled={saving}
              >
                {saving ? (
                  <RefreshCw className="ip-spin" size={16} />
                ) : (
                  <Save size={16} />
                )}

                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          <div className="ip-info-grid">

            <InfoItem
              icon={<UserRound />}
              label="First Name"
              value={account.firstName}
            />

            <InfoItem
              icon={<UserRound />}
              label="Last Name"
              value={account.lastName}
            />

            <InfoItem
              icon={<Mail />}
              label="Email Address"
              value={account.email}
            />

            <InfoItem
              icon={<ShieldCheck />}
              label="Account Role"
              value="Institution Administrator"
            />

          </div>
        )}
      </section>

      {/* INSTITUTION INFORMATION */}

      <section className="ip-card">

        <div className="ip-card-heading">
          <div className="ip-section-icon institution">
            <Building2 size={19} />
          </div>

          <div>
            <h3>Institution Information</h3>
            <p>Institution associated with your administrator account</p>
          </div>
        </div>

        <div className="ip-institution-banner">

          <div className="ip-institution-logo">
            {institution.logoUrl ? (
              <img
                src={institution.logoUrl}
                alt={institution.name}
              />
            ) : (
              <GraduationCap size={31} />
            )}
          </div>

          <div>
            <h2>{institution.name || "Institution Name"}</h2>

            <span>
              Institution Code: {institution.code || "Not available"}
            </span>
          </div>

        </div>

        <div className="ip-info-grid">

          <InfoItem
            icon={<Mail />}
            label="Contact Email"
            value={institution.contactEmail}
          />

          <InfoItem
            icon={<Phone />}
            label="Phone Number"
            value={institution.phone}
          />

          <InfoItem
            icon={<MapPin />}
            label="Address"
            value={institution.address}
          />

          <InfoItem
            icon={<Globe />}
            label="Website"
            value={preferences.websiteUrl}
          />

          <InfoItem
            icon={<CalendarDays />}
            label="Academic Year"
            value={preferences.academicYear}
          />

          <InfoItem
            icon={<GraduationCap />}
            label="Academic Term"
            value={preferences.academicTerm}
          />

        </div>

        {preferences.description && (
          <div className="ip-description">
            <span>ABOUT THE INSTITUTION</span>
            <p>{preferences.description}</p>
          </div>
        )}

      </section>

      {/* ACCOUNT SECURITY */}

      <section className="ip-security-card">
        <div className="ip-security-icon">
          <ShieldCheck size={23} />
        </div>

        <div>
          <h3>Account Security</h3>
          <p>
            Keep your administrator account secure. You can
            update your password from Institution Settings.
          </p>
        </div>

        <a href="/institution/settings">
          Manage Security
        </a>
      </section>

    </div>
  );
}

function InfoItem({ icon, label, value }) {
  return (
    <div className="ip-info-item">
      <div className="ip-info-icon">
        {icon}
      </div>

      <div>
        <span>{label}</span>
        <strong>{value || "Not provided"}</strong>
      </div>
    </div>
  );
}