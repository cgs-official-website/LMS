import { useEffect, useState } from "react";

import {
  UserRound, ShieldCheck, Bell, Palette, LockKeyhole, Save, RefreshCw,
  CheckCircle2, AlertCircle, Eye, EyeOff, Settings, Sun, Moon, Monitor,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/student/student-settings.css";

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

  async function changeTheme(value) {
    const next = { ...preferences, theme: value };
    updatePreference("theme", value);

    try {
      await api.put("/teacher/settings/preferences", next);
      showMessage("Theme saved.");
    } catch (error) {
      setError(error.response?.data?.message || "Unable to save the theme.");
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

  const themes = [
    { id: "LIGHT", label: "Light", text: "Use the light interface.", icon: Sun },
    { id: "DARK", label: "Dark", text: "Use the dark interface.", icon: Moon },
    { id: "SYSTEM", label: "System", text: "Follow your device preference.", icon: Monitor },
  ];

  const notifications = [
    ["classReminders", "Class reminders", "Reminders about classes and live sessions."],
    ["assessmentReminders", "Assessment reminders", "Updates about assessments and deadlines."],
    ["studentAlerts", "Student alerts", "Notifications about student progress."],
    ["systemUpdates", "System updates", "Important updates and announcements."],
  ];

  const passwordFields = [
    ["currentPassword", "Current Password"],
    ["newPassword", "New Password"],
    ["confirmPassword", "Confirm New Password"],
  ];

  const sectionHeading = (Icon, title, text) => (
    <div className="student-settings-section-heading">
      <div className="student-settings-section-icon">
        <Icon size={21} />
      </div>
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
    </div>
  );

  return (
    <main className="student-settings-page">
      <header className="student-settings-header teacher-settings-header">
        <div>
          <span>ACCOUNT PREFERENCES</span>
          <h1>Settings</h1>
          <p>Manage your teaching preferences and notifications.</p>
        </div>
        <div className="student-settings-header-icon">
          <Settings size={27} />
        </div>
      </header>

      {error && (
        <div className="student-password-error">
          <AlertCircle size={17} /> {error}
        </div>
      )}

      {success && (
        <div className="student-settings-success">
          <CheckCircle2 size={17} /> {success}
        </div>
      )}

      <section className="student-settings-profile">
        <div className="student-settings-avatar">
          {account?.firstName?.[0]?.toUpperCase() || "T"}
        </div>
        <div>
          <strong>{account?.firstName} {account?.lastName}</strong>
          <span>{account?.email}</span>
          <small>Teacher Account</small>
        </div>
      </section>

      <section className="student-settings-card">
        {sectionHeading(Palette, "Appearance", "Choose how your Teacher panel looks.")}
        <div className="student-theme-options">
          {themes.map(({ id, label, text, icon: Icon }) => (
            <button
              type="button"
              key={id}
              className={
                preferences.theme === id
                  ? "student-theme-option selected"
                  : "student-theme-option"
              }
              onClick={() => changeTheme(id)}
            >
              <Icon size={21} />
              <strong>{label}</strong>
              <span>{text}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="student-settings-card">
        {sectionHeading(Bell, "Notifications", "Choose which reminders you want to receive.")}
        {notifications.map(([key, title, text]) => (
          <div className="student-settings-toggle-row" key={key}>
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
            <label className="student-settings-switch">
              <input
                type="checkbox"
                checked={preferences[key]}
                onChange={(event) => updatePreference(key, event.target.checked)}
              />
              <span />
            </label>
          </div>
        ))}
        <button
          type="button"
          className="student-password-submit"
          onClick={savePreferences}
          disabled={saving}
        >
          <Save size={17} /> {saving ? "Saving..." : "Save Preferences"}
        </button>
      </section>

      <section className="student-settings-card">
        {sectionHeading(ShieldCheck, "Account and Security", "Manage your account and password.")}

        <div className="student-settings-account-row">
          <UserRound size={19} />
          <div>
            <strong>Profile information</strong>
            <p>View your professional details.</p>
          </div>
          <a href="/teacher/profile">View Profile</a>
        </div>

        <form className="student-password-form" onSubmit={saveProfile}>
          {[["firstName", "First Name"], ["lastName", "Last Name"]].map(([key, label]) => (
            <div className="student-password-field" key={key}>
              <label>{label}</label>
              <div className="student-password-input-wrap">
                <input
                  value={profile[key]}
                  onChange={(event) =>
                    setProfile({ ...profile, [key]: event.target.value })
                  }
                  required
                />
              </div>
            </div>
          ))}
          <button type="submit" className="student-password-submit" disabled={saving}>
            <Save size={17} /> Save Name
          </button>
        </form>

        <div className="student-password-section">
          <div className="student-password-heading">
            <div className="student-settings-section-icon">
              <LockKeyhole size={21} />
            </div>
            <div>
              <h3>Change Password</h3>
              <p>Update your password regularly to keep your account secure.</p>
            </div>
          </div>

          <form className="student-password-form" onSubmit={updatePassword}>
            {passwordFields.map(([key, label]) => (
              <div className="student-password-field" key={key}>
                <label>{label}</label>
                <div className="student-password-input-wrap">
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={passwords[key]}
                    onChange={(event) =>
                      setPasswords({ ...passwords, [key]: event.target.value })
                    }
                    minLength={key === "currentPassword" ? undefined : 8}
                    maxLength={72}
                    required
                  />
                  <button
                    type="button"
                    className="student-password-toggle"
                    onClick={() => setShowPasswords(!showPasswords)}
                    aria-label="Toggle password visibility"
                  >
                    {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            ))}
            <p className="student-password-hint">
              Your new password must contain at least 8 characters.
            </p>
            <button type="submit" className="student-password-submit" disabled={saving}>
              <Save size={17} /> {saving ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
