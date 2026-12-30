import { useEffect, useState } from "react";
import {
  Bell,
  Palette,
  ShieldCheck,
  Settings,
  UserRound,
  Moon,
  Sun,
  Monitor,
  CheckCircle2,
  LockKeyhole,
  Eye,
  EyeOff,
  Save,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "../../styles/student/student-settings.css";

const DEFAULT_SETTINGS = {
  theme: "light",
  classReminders: true,
  assignmentReminders: true,
  assessmentReminders: true,
  revisionReminders: true,
};

/* PASSWORD INPUT COMPONENT
   Keep this outside StudentSettingsPage.
   This prevents the input from losing focus while typing.
*/
function PasswordInput({
  label,
  value,
  onChange,
  show,
  onToggle,
  placeholder,
}) {
  return (
    <div className="student-password-field">
      <label>{label}</label>

      <div className="student-password-input-wrap">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="off"
          required
        />

        <button
          type="button"
          className="student-password-toggle"
          onClick={onToggle}
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export default function StudentSettingsPage() {
  const { user } = useAuth();

  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("student_settings");

      return saved
        ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) }
        : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [savedMessage, setSavedMessage] = useState("");

  // Password states
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Save appearance and notification preferences
  useEffect(() => {
    localStorage.setItem(
      "student_settings",
      JSON.stringify(settings)
    );

    localStorage.setItem(
      "student_theme",
      settings.theme
    );

    document.documentElement.dataset.theme =
      settings.theme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : settings.theme;

    window.dispatchEvent(
      new CustomEvent("student-theme-change", {
        detail: settings.theme,
      })
    );
  }, [settings]);

  function updateSetting(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSavedMessage("Your preference has been saved.");

    window.setTimeout(() => {
      setSavedMessage("");
    }, 2500);
  }

  // Update password form fields
  function handlePasswordInputChange(field, value) {
    setPasswordData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setPasswordError("");
    setPasswordMessage("");
  }

  // Toggle password visibility
  function togglePasswordVisibility(field) {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  }

  // Change password
  async function handlePasswordChange(event) {
    event.preventDefault();

    setPasswordError("");
    setPasswordMessage("");

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(
        "New password must contain at least 8 characters."
      );
      return;
    }

    if (newPassword.length > 72) {
      setPasswordError(
        "New password cannot exceed 72 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "New password and confirm password do not match."
      );
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from your current password."
      );
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await api.put("/auth/change-password", {
        currentPassword,
        newPassword,
      });

      setPasswordMessage(
        response.data?.message ||
          "Your password has been changed successfully."
      );

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setShowPasswords({
        current: false,
        new: false,
        confirm: false,
      });
    } catch (error) {
      setPasswordError(
        error.response?.data?.message ||
          "Unable to change your password. Please try again."
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  const notificationOptions = [
    {
      key: "classReminders",
      title: "Live class reminders",
      description: "Receive reminders about upcoming live classes.",
    },
    {
      key: "assignmentReminders",
      title: "Assignment reminders",
      description: "Receive notifications about assignment deadlines.",
    },
    {
      key: "assessmentReminders",
      title: "Assessment reminders",
      description: "Receive notifications about upcoming assessments.",
    },
    {
      key: "revisionReminders",
      title: "Revision reminders",
      description: "Receive reminders for your revision tasks.",
    },
  ];

  return (
    <main className="student-settings-page">

      {/* HEADER */}
      <header className="student-settings-header">
        <div>
          <span>ACCOUNT PREFERENCES</span>
          <h1>Settings</h1>
          <p>
            Manage your learning preferences and notifications.
          </p>
        </div>

        <div className="student-settings-header-icon">
          <Settings size={27} />
        </div>
      </header>

      {/* GENERAL SUCCESS MESSAGE */}
      {savedMessage && (
        <div className="student-settings-success">
          <CheckCircle2 size={17} />
          {savedMessage}
        </div>
      )}

      {/* PROFILE */}
      <section className="student-settings-profile">
        <div className="student-settings-avatar">
          {user?.name?.charAt(0)?.toUpperCase() || "S"}
        </div>

        <div>
          <strong>{user?.name || "Student"}</strong>
          <span>{user?.email || "Student account"}</span>
          <small>Student Account</small>
        </div>
      </section>

      {/* APPEARANCE */}
      <section className="student-settings-card">
        <div className="student-settings-section-heading">
          <div className="student-settings-section-icon">
            <Palette size={21} />
          </div>

          <div>
            <h2>Appearance</h2>
            <p>Choose how your Student panel looks.</p>
          </div>
        </div>

        <div className="student-theme-options">
          {[
            {
              id: "light",
              label: "Light",
              description: "Use the light interface.",
              icon: Sun,
            },
            {
              id: "dark",
              label: "Dark",
              description: "Use the dark interface.",
              icon: Moon,
            },
            {
              id: "system",
              label: "System",
              description: "Follow your device preference.",
              icon: Monitor,
            },
          ].map((theme) => {
            const Icon = theme.icon;

            return (
              <button
                type="button"
                key={theme.id}
                className={
                  settings.theme === theme.id
                    ? "student-theme-option selected"
                    : "student-theme-option"
                }
                onClick={() => updateSetting("theme", theme.id)}
              >
                <Icon size={21} />

                <strong>{theme.label}</strong>

                <span>{theme.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* NOTIFICATIONS */}
      <section className="student-settings-card">
        <div className="student-settings-section-heading">
          <div className="student-settings-section-icon">
            <Bell size={21} />
          </div>

          <div>
            <h2>Notifications</h2>
            <p>
              Choose which learning reminders you want to receive.
            </p>
          </div>
        </div>

        {notificationOptions.map((option) => (
          <div
            className="student-settings-toggle-row"
            key={option.key}
          >
            <div>
              <strong>{option.title}</strong>
              <p>{option.description}</p>
            </div>

            <label className="student-settings-switch">
              <input
                type="checkbox"
                checked={settings[option.key]}
                onChange={(event) =>
                  updateSetting(option.key, event.target.checked)
                }
              />

              <span />
            </label>
          </div>
        ))}
      </section>

      {/* ACCOUNT AND SECURITY */}
      <section className="student-settings-card">
        <div className="student-settings-section-heading">
          <div className="student-settings-section-icon">
            <ShieldCheck size={21} />
          </div>

          <div>
            <h2>Account and Security</h2>
            <p>Manage your Student account and security preferences.</p>
          </div>
        </div>

        {/* PROFILE INFORMATION */}
        <div className="student-settings-account-row">
          <UserRound size={19} />

          <div>
            <strong>Profile information</strong>
            <p>
              Your account information is managed through your
              Student profile.
            </p>
          </div>

          <a href="/student/profile">
            View Profile
          </a>
        </div>

        {/* ACCOUNT PROTECTION */}
        <div className="student-settings-account-row">
          <ShieldCheck size={19} />

          <div>
            <strong>Account protection</strong>
            <p>
              Keep your login credentials private and secure.
            </p>
          </div>
        </div>

        {/* CHANGE PASSWORD */}
        <div className="student-password-section">
          <div className="student-password-heading">
            <div className="student-settings-section-icon">
              <LockKeyhole size={21} />
            </div>

            <div>
              <h3>Change Password</h3>
              <p>
                Update your password regularly to keep your account secure.
              </p>
            </div>
          </div>

          <form
            className="student-password-form"
            onSubmit={handlePasswordChange}
          >
            <PasswordInput
              label="Current Password"
              value={passwordData.currentPassword}
              onChange={(event) =>
                handlePasswordInputChange(
                  "currentPassword",
                  event.target.value
                )
              }
              show={showPasswords.current}
              onToggle={() =>
                togglePasswordVisibility("current")
              }
              placeholder="Enter your current password"
            />

            <PasswordInput
              label="New Password"
              value={passwordData.newPassword}
              onChange={(event) =>
                handlePasswordInputChange(
                  "newPassword",
                  event.target.value
                )
              }
              show={showPasswords.new}
              onToggle={() =>
                togglePasswordVisibility("new")
              }
              placeholder="Enter your new password"
            />

            <PasswordInput
              label="Confirm New Password"
              value={passwordData.confirmPassword}
              onChange={(event) =>
                handlePasswordInputChange(
                  "confirmPassword",
                  event.target.value
                )
              }
              show={showPasswords.confirm}
              onToggle={() =>
                togglePasswordVisibility("confirm")
              }
              placeholder="Re-enter your new password"
            />

            <p className="student-password-hint">
              Your new password must contain at least 8 characters.
            </p>

            {passwordError && (
              <div className="student-password-error">
                {passwordError}
              </div>
            )}

            {passwordMessage && (
              <div className="student-settings-success">
                <CheckCircle2 size={17} />
                {passwordMessage}
              </div>
            )}

            <button
              type="submit"
              className="student-password-submit"
              disabled={passwordLoading}
            >
              <Save size={17} />

              {passwordLoading
                ? "Updating Password..."
                : "Update Password"}
            </button>
          </form>
        </div>
      </section>

    </main>
  );
}