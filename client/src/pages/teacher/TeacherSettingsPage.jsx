import { useEffect, useState } from "react";

import {
  UserRound,
  ShieldCheck,
  Bell,
  Palette,
  LockKeyhole,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Building2,
  Mail,
  BriefcaseBusiness,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/teacher-settings.css";

const defaultPreferences = {
  classReminders: true,
  assessmentReminders: true,
  studentAlerts: true,
  systemUpdates: true,
  theme: "LIGHT",
};

export default function TeacherSettingsPage() {
  const [activeTab, setActiveTab] = useState("account");

  const [account, setAccount] = useState(null);

  const [preferences, setPreferences] = useState(
    defaultPreferences
  );

  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
  });

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadSettings() {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get("/teacher/settings");

      setAccount(data.account);

      setProfile({
        firstName: data.account.firstName,
        lastName: data.account.lastName,
      });

      setPreferences({
        ...defaultPreferences,
        ...data.preferences,
      });
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to load settings."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function showMessage(message) {
    setSuccess(message);
    setError("");

    window.setTimeout(() => {
      setSuccess("");
    }, 3500);
  }

  async function saveProfile(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const { data } = await api.put(
        "/teacher/profile",
        profile
      );

      setAccount((previous) => ({
        ...previous,
        ...data,
      }));

      showMessage("Account details updated successfully.");
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to update account details."
      );
    } finally {
      setSaving(false);
    }
  }

  async function savePreferences() {
    try {
      setSaving(true);
      setError("");

      const { data } = await api.put(
        "/teacher/settings/preferences",
        preferences
      );

      setPreferences(data.preferences);

      showMessage("Preferences saved successfully.");
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to save preferences."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updatePassword(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const { data } = await api.put(
        "/teacher/settings/password",
        passwords
      );

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      showMessage(data.message);
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to change password."
      );
    } finally {
      setSaving(false);
    }
  }

  function updatePreference(key, value) {
  setPreferences((previous) => ({
    ...previous,
    [key]: value,
  }));

  if (key === "theme") {
    localStorage.setItem("teacher_theme", value);

    window.dispatchEvent(
      new CustomEvent("teacher-theme-change", {
        detail: value,
      })
    );
  }
}

  if (loading) {
    return (
      <div className="teacher-settings-loading">
        <RefreshCw size={22} className="settings-spin" />
        Loading settings...
      </div>
    );
  }

  const tabs = [
    {
      id: "account",
      label: "My Account",
      icon: UserRound,
    },
    {
      id: "security",
      label: "Security",
      icon: ShieldCheck,
    },
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
    },
    {
      id: "appearance",
      label: "Appearance",
      icon: Palette,
    },
    {
      id: "privacy",
      label: "Privacy",
      icon: LockKeyhole,
    },
  ];

  return (
    <main className="teacher-settings-page">

      <header className="teacher-settings-header">
        <div>
          <span className="settings-eyebrow">
            ACCOUNT MANAGEMENT
          </span>

          <h1>Settings</h1>

          <p>
            Manage your account, security and preferences.
          </p>
        </div>

        <div className="settings-header-icon">
          <ShieldCheck size={28} />
        </div>
      </header>

      {error && (
        <div className="settings-message error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="settings-message success">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      <div className="teacher-settings-layout">

        <aside className="settings-sidebar">

          <div className="settings-user-card">
            <div className="settings-avatar">
              {account?.firstName?.[0]}
              {account?.lastName?.[0]}
            </div>

            <div>
              <strong>
                {account?.firstName} {account?.lastName}
              </strong>

              <span>Teacher Account</span>
            </div>
          </div>

          <nav className="settings-navigation">
            {tabs.map((tab) => {
              const Icon = tab.icon;

              return (
                <button
                  type="button"
                  key={tab.id}
                  className={
                    activeTab === tab.id
                      ? "active"
                      : ""
                  }
                  onClick={() => {
                    setActiveTab(tab.id);
                    setError("");
                    setSuccess("");
                  }}
                >
                  <Icon size={18} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

        </aside>

        <section className="settings-content">

          {/* ACCOUNT */}

          {activeTab === "account" && (
            <div className="settings-section">

              <div className="settings-section-title">
                <div>
                  <h2>My Account</h2>
                  <p>
                    Manage your personal and professional information.
                  </p>
                </div>

                <UserRound size={23} />
              </div>

              <form onSubmit={saveProfile}>

                <div className="settings-form-grid">

                  <div className="settings-field">
                    <label>First Name</label>

                    <input
                      value={profile.firstName}
                      onChange={(event) =>
                        setProfile({
                          ...profile,
                          firstName: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="settings-field">
                    <label>Last Name</label>

                    <input
                      value={profile.lastName}
                      onChange={(event) =>
                        setProfile({
                          ...profile,
                          lastName: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="settings-field">
                    <label>Email Address</label>

                    <div className="settings-readonly">
                      <Mail size={17} />
                      <input
                        value={account?.email || ""}
                        readOnly
                      />
                    </div>

                    <small>
                      Contact your institution administrator
                      if your email needs to be changed.
                    </small>
                  </div>

                  <div className="settings-field">
                    <label>Employee Code</label>

                    <div className="settings-readonly">
                      <BriefcaseBusiness size={17} />
                      <input
                        value={account?.employeeCode || ""}
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="settings-field full">
                    <label>Institution</label>

                    <div className="settings-readonly">
                      <Building2 size={17} />
                      <input
                        value={account?.institution || ""}
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="settings-field full">
                    <label>Department</label>

                    <input
                      value={account?.department || ""}
                      readOnly
                    />
                  </div>

                </div>

                <div className="settings-footer">
                  <button
                    type="submit"
                    className="settings-primary-button"
                    disabled={saving}
                  >
                    <Save size={17} />
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>

              </form>
            </div>
          )}

          {/* SECURITY */}

          {activeTab === "security" && (
            <div className="settings-section">

              <div className="settings-section-title">
                <div>
                  <h2>Security</h2>
                  <p>
                    Keep your account protected.
                  </p>
                </div>

                <ShieldCheck size={23} />
              </div>

              <form onSubmit={updatePassword}>

                {[
                  {
                    key: "currentPassword",
                    label: "Current Password",
                  },
                  {
                    key: "newPassword",
                    label: "New Password",
                  },
                  {
                    key: "confirmPassword",
                    label: "Confirm New Password",
                  },
                ].map((field) => (
                  <div
                    className="settings-field password-field"
                    key={field.key}
                  >
                    <label>{field.label}</label>

                    <div className="password-input-wrapper">
                      <input
                        type={
                          showPasswords
                            ? "text"
                            : "password"
                        }
                        value={passwords[field.key]}
                        onChange={(event) =>
                          setPasswords({
                            ...passwords,
                            [field.key]: event.target.value,
                          })
                        }
                        required
                        minLength={field.key !== "currentPassword" ? 8 : undefined}
                        maxLength={72}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords(!showPasswords)
                        }
                        aria-label="Toggle password visibility"
                      >
                        {showPasswords ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}

                <div className="settings-security-note">
                  <LockKeyhole size={18} />

                  <p>
                    Use at least 8 characters. Avoid using
                    passwords that you use on other websites.
                  </p>
                </div>

                <div className="settings-footer">
                  <button
                    type="submit"
                    className="settings-primary-button"
                    disabled={saving}
                  >
                    <ShieldCheck size={17} />
                    {saving ? "Updating..." : "Change Password"}
                  </button>
                </div>

              </form>
            </div>
          )}

          {/* NOTIFICATIONS */}

          {activeTab === "notifications" && (
            <div className="settings-section">

              <div className="settings-section-title">
                <div>
                  <h2>Notification Preferences</h2>
                  <p>
                    Choose which notifications you want to receive.
                  </p>
                </div>

                <Bell size={23} />
              </div>

              {[
                {
                  key: "classReminders",
                  title: "Class Reminders",
                  description:
                    "Reminders about upcoming classes and live sessions.",
                },
                {
                  key: "assessmentReminders",
                  title: "Assessment Reminders",
                  description:
                    "Updates about assessments, deadlines and examinations.",
                },
                {
                  key: "studentAlerts",
                  title: "Student Alerts",
                  description:
                    "Notifications about student performance and learning progress.",
                },
                {
                  key: "systemUpdates",
                  title: "System Updates",
                  description:
                    "Important updates and announcements from Unified LMS.",
                },
              ].map((item) => (
                <div className="settings-toggle-row" key={item.key}>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>

                  <label className="settings-switch">
                    <input
                      type="checkbox"
                      checked={preferences[item.key]}
                      onChange={(event) =>
                        updatePreference(
                          item.key,
                          event.target.checked
                        )
                      }
                    />

                    <span />
                  </label>
                </div>
              ))}

              <div className="settings-footer">
                <button
                  type="button"
                  className="settings-primary-button"
                  onClick={savePreferences}
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Preferences"}
                </button>
              </div>

            </div>
          )}

          {/* APPEARANCE */}

          {activeTab === "appearance" && (
            <div className="settings-section">

              <div className="settings-section-title">
                <div>
                  <h2>Appearance</h2>
                  <p>
                    Choose your preferred interface theme.
                  </p>
                </div>

                <Palette size={23} />
              </div>

              <div className="settings-theme-options">

                {[
                  {
                    value: "LIGHT",
                    title: "Light",
                    description: "Bright and clean interface.",
                  },
                  {
                    value: "DARK",
                    title: "Dark",
                    description: "Dark appearance preference.",
                  },
                  {
                    value: "SYSTEM",
                    title: "System Default",
                    description: "Follow your device preference.",
                  },
                ].map((theme) => (
                  <button
                    type="button"
                    key={theme.value}
                    className={
                      preferences.theme === theme.value
                        ? "selected"
                        : ""
                    }
                    onClick={() =>
                      updatePreference("theme", theme.value)
                    }
                  >
                    <div className={`theme-preview ${theme.value.toLowerCase()}`}>
                      <span />
                      <span />
                      <span />
                    </div>

                    <strong>{theme.title}</strong>

                    <small>{theme.description}</small>
                  </button>
                ))}

              </div>

              <div className="settings-footer">
                <button
                  type="button"
                  className="settings-primary-button"
                  onClick={savePreferences}
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Appearance"}
                </button>
              </div>

            </div>
          )}

          {/* PRIVACY */}

          {activeTab === "privacy" && (
            <div className="settings-section">

              <div className="settings-section-title">
                <div>
                  <h2>Privacy and Account Information</h2>
                  <p>
                    Information about your account and data.
                  </p>
                </div>

                <LockKeyhole size={23} />
              </div>

              <div className="settings-privacy-card">
                <ShieldCheck size={25} />

                <div>
                  <strong>Protected Account</strong>

                  <p>
                    Your account is accessible through
                    authenticated login. Your password is
                    stored as a secure hash and is never
                    displayed in your profile.
                  </p>
                </div>
              </div>

              <div className="settings-privacy-item">
                <span>Account email</span>
                <strong>{account?.email}</strong>
              </div>

              <div className="settings-privacy-item">
                <span>Account role</span>
                <strong>Teacher</strong>
              </div>

              <div className="settings-privacy-item">
                <span>Institution</span>
                <strong>{account?.institution}</strong>
              </div>

              <div className="settings-privacy-note">
                For account deletion, email changes or
                institution-related access requests, contact
                your institution administrator.
              </div>

            </div>
          )}

        </section>

      </div>

    </main>
  );
}