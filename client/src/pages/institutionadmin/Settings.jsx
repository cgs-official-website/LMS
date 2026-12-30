
import { useEffect, useState } from "react";

import {
  Building2,
  GraduationCap,
  Bell,
  Palette,
  ShieldCheck,
  Save,
  Upload,
  Trash2,
  UserRound,
  LockKeyhole,
  Globe,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Settings as SettingsIcon,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/institution-settings.css";
import "../../styles/student/student-settings.css";
import "../../styles/institution-dark.css";

/* Theme: this runs when the app loads, so the choice survives a refresh */
const THEME_KEY = "institution_theme";
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme(theme) {
  document.documentElement.dataset.institutionTheme =
    theme === "system" ? (darkQuery.matches ? "dark" : "light") : theme;
}

const savedTheme = () => localStorage.getItem(THEME_KEY) || "light";

applyTheme(savedTheme());
darkQuery.addEventListener("change", () => applyTheme(savedTheme()));

const DEFAULT_PREFERENCES = {
  academicYear: "2026-2027",
  academicTerm: "Semester 1",
  gradingSystem: "PERCENTAGE",
  attendanceThreshold: 75,
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  studentActivityNotifications: true,
  teacherActivityNotifications: true,
  attendanceAlerts: true,
  assessmentReminders: true,
  supportTicketUpdates: true,
  systemAnnouncements: true,
  emailNotifications: true,
  primaryColor: "#2E1065",
  secondaryColor: "#9D2F62",
  websiteUrl: "",
  description: "",
};

// Keep reusable components outside Settings to prevent input remounting.

function Field({ label, children, hint }) {
  return (
    <div className="ias-field">
      <label>{label}</label>
      {children}
      {hint && <small>{hint}</small>}
    </div>
  );
}

function Toggle({ title, description, checked, onChange }) {
  return (
    <div className="ias-toggle-row">
      <div className="ias-toggle-info">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>

      <label className="ias-switch">
        <input
          type="checkbox"
          checked={Boolean(checked)}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="ias-switch-slider" />
      </label>
    </div>
  );
}

function SaveButton({ children = "Save changes", saving = false }) {
  return (
    <button type="submit" className="ias-save-btn" disabled={saving}>
      {saving ? (
        <Loader2 size={17} className="ias-spinner" />
      ) : (
        <Save size={17} />
      )}
      {saving ? "Saving..." : children}
    </button>
  );
}

export default function Settings() {
  const [theme, setTheme] = useState(savedTheme);

  const changeTheme = (value) => {
    localStorage.setItem(THEME_KEY, value);
    applyTheme(value);
    setTheme(value);
  };
  const [data, setData] = useState(null);

  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);

  const [institutionForm, setInstitutionForm] = useState({
    contactEmail: "",
    phone: "",
    address: "",
  });

  const [accountForm, setAccountForm] = useState({
    firstName: "",
    lastName: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Password visibility state
  const [passwordVisibility, setPasswordVisibility] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  /* LOAD SETTINGS */

  const loadSettings = async () => {
    const response = await api.get("/institution/settings");
    const result = response.data;

    setData(result);

    setPreferences({
      ...DEFAULT_PREFERENCES,
      ...(result.preferences || {}),
    });

    setInstitutionForm({
      contactEmail: result.institution.contactEmail || "",
      phone: result.institution.phone || "",
      address: result.institution.address || "",
    });

    setAccountForm({
      firstName: result.account.firstName || "",
      lastName: result.account.lastName || "",
    });
  };

  useEffect(() => {
    const initialize = async () => {
      try {
        await loadSettings();
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load institution settings."
        );
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, []);

  /* HELPERS */

  const notifySuccess = (text) => {
    setMessage(text);
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const notifyError = (err) => {
    setError(
      err.response?.data?.message ||
        "Something went wrong. Please try again."
    );
    setMessage("");
  };

  const updatePreference = (key, value) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const togglePasswordVisibility = (field) => {
    setPasswordVisibility((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const saveRequest = async (endpoint, body) => {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put(endpoint, body);

      notifySuccess(
        response.data.message || "Settings saved successfully."
      );

      await loadSettings();
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  };

  /* SAVE INSTITUTION PROFILE */

  const saveInstitution = async (e) => {
    e.preventDefault();

    await saveRequest(
      "/institution/settings/institution",
      institutionForm
    );
  };

  /* SAVE ACADEMIC PREFERENCES */

  const saveAcademic = async (e) => {
    e.preventDefault();

    await saveRequest("/institution/settings/academic", {
      academicYear: preferences.academicYear,
      academicTerm: preferences.academicTerm,
      gradingSystem: preferences.gradingSystem,
      attendanceThreshold: Number(preferences.attendanceThreshold),
      timezone: preferences.timezone,
      dateFormat: preferences.dateFormat,
    });
  };

  /* SAVE NOTIFICATIONS */

  const saveNotifications = async () => {
    await saveRequest("/institution/settings/notifications", {
      studentActivityNotifications:
        preferences.studentActivityNotifications,
      teacherActivityNotifications:
        preferences.teacherActivityNotifications,
      attendanceAlerts: preferences.attendanceAlerts,
      assessmentReminders: preferences.assessmentReminders,
      supportTicketUpdates: preferences.supportTicketUpdates,
      systemAnnouncements: preferences.systemAnnouncements,
      emailNotifications: preferences.emailNotifications,
    });
  };

  /* SAVE BRANDING */

  const saveBranding = async (e) => {
    e.preventDefault();

    await saveRequest("/institution/settings/branding", {
      primaryColor: preferences.primaryColor,
      secondaryColor: preferences.secondaryColor,
      websiteUrl: preferences.websiteUrl,
      description: preferences.description,
    });
  };

  /* SAVE ACCOUNT */

  const saveAccount = async (e) => {
    e.preventDefault();

    await saveRequest("/institution/settings/account", accountForm);
  };

  /* CHANGE PASSWORD */

  const changePassword = async (e) => {
    e.preventDefault();

    if (
      passwordForm.newPassword !== passwordForm.confirmPassword
    ) {
      setError("New password and confirmation do not match.");
      setMessage("");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put(
        "/institution/settings/password",
        passwordForm
      );

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setPasswordVisibility({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      });

      notifySuccess(
        response.data.message || "Password changed successfully."
      );
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  };

  /* LOGO UPLOAD */

  const uploadLogo = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a PNG, JPG or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      setError("Logo size must be 1 MB or smaller.");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("logo", file);

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await api.post("/institution/settings/logo", formData);

      await loadSettings();
      notifySuccess("Institution logo updated successfully.");
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
      e.target.value = "";
    }
  };

  /* REMOVE LOGO */

  const removeLogo = async () => {
    if (
      !window.confirm(
        "Are you sure you want to remove the institution logo?"
      )
    ) {
      return;
    }

    setSaving(true);

    try {
      await api.delete("/institution/settings/logo");
      await loadSettings();
      notifySuccess("Institution logo removed successfully.");
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="ias-loading">
        <Loader2 className="ias-spinner" size={25} />
        <span>Loading institution settings...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="ias-error-page">
        <AlertCircle size={25} />
        <p>{error || "Unable to load settings."}</p>
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  const institution = data.institution;
  const account = data.account;

  const logoUrl = institution.logoUrl
    ? `${api.defaults.baseURL || ""}${institution.logoUrl}`
    : null;

  return (
    <div className="ias-page">
      {/* HEADER */}

      <div className="ias-header">
        <div>
          <div className="ias-eyebrow">
            <SettingsIcon size={15} />
            ADMINISTRATION
          </div>

          <h1>Settings</h1>

          <p>
            Manage your institution configuration,
            academic preferences and account security.
          </p>
        </div>

        <div className="ias-header-icon">
          <SettingsIcon size={27} />
        </div>
      </div>

      {/* FEEDBACK */}

      {message && (
        <div className="ias-alert success">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {error && (
        <div className="ias-alert error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* SETTINGS LAYOUT */}

      <div className="ias-stack">
        <section className="student-settings-profile">
          <div className="student-settings-avatar">
            {account.firstName?.[0]?.toUpperCase() || "A"}
          </div>
          <div>
            <strong>{account.firstName} {account.lastName}</strong>
            <span>{account.email}</span>
            <small>Institution Admin Account</small>
          </div>
        </section>

        <section className="student-settings-card">
          <div className="student-settings-section-heading">
            <div className="student-settings-section-icon">
              <Palette size={21} />
            </div>
            <div>
              <h2>Appearance</h2>
              <p>Choose how your Institution panel looks.</p>
            </div>
          </div>

          <div className="student-theme-options">
            {[
              ["light", "Light", "Use the light interface.", Sun],
              ["dark", "Dark", "Use the dark interface.", Moon],
              ["system", "System", "Follow your device preference.", Monitor],
            ].map(([id, label, text, Icon]) => (
              <button
                type="button"
                key={id}
                className={
                  theme === id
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

          {/* INSTITUTION PROFILE */}

            <section className="ias-section">
              <div className="ias-section-heading">
                <div className="ias-section-icon">
                  <Building2 size={21} />
                </div>

                <div>
                  <h2>Institution Profile</h2>
                  <p>
                    Manage your institution's contact
                    information and identity.
                  </p>
                </div>
              </div>

              {/* LOGO */}

              <div className="ias-card ias-logo-card">
                <div>
                  <h3>Institution Logo</h3>
                  <p>
                    Upload your institution's official logo.
                    PNG, JPG and WebP formats are supported.
                  </p>
                </div>

                <div className="ias-logo-actions">
                  <div className="ias-logo-preview">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Institution logo" />
                    ) : (
                      <Building2 size={35} />
                    )}
                  </div>

                  <div className="ias-logo-buttons">
                    <label className="ias-upload-btn">
                      <Upload size={16} />
                      Upload logo

                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={uploadLogo}
                        disabled={saving}
                        hidden
                      />
                    </label>

                    {logoUrl && (
                      <button
                        type="button"
                        className="ias-remove-btn"
                        onClick={removeLogo}
                        disabled={saving}
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* INSTITUTION DETAILS */}

              <form className="ias-card" onSubmit={saveInstitution}>
                <div className="ias-card-heading">
                  <h3>Institution Information</h3>
                  <p>Basic institutional contact details.</p>
                </div>

                <div className="ias-form-grid">
                  <Field label="Institution Name">
                    <input value={institution.name} disabled />
                  </Field>

                  <Field label="Institution Code">
                    <input value={institution.code} disabled />
                  </Field>

                  <Field label="Contact Email">
                    <input
                      type="email"
                      value={institutionForm.contactEmail}
                      onChange={(e) =>
                        setInstitutionForm((prev) => ({
                          ...prev,
                          contactEmail: e.target.value,
                        }))
                      }
                    />
                  </Field>

                  <Field label="Phone Number">
                    <input
                      value={institutionForm.phone}
                      onChange={(e) =>
                        setInstitutionForm((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                    />
                  </Field>

                  <div className="ias-full">
                    <Field label="Institution Address">
                      <textarea
                        rows={3}
                        value={institutionForm.address}
                        onChange={(e) =>
                          setInstitutionForm((prev) => ({
                            ...prev,
                            address: e.target.value,
                          }))
                        }
                      />
                    </Field>
                  </div>
                </div>

                <div className="ias-form-footer">
                  <small>
                    Institution name and code are managed by
                    the platform administrator.
                  </small>

                  <SaveButton saving={saving} />
                </div>
              </form>
            </section>

          {/* ACADEMIC PREFERENCES */}

            <section className="ias-section">
              <div className="ias-section-heading">
                <div className="ias-section-icon">
                  <GraduationCap size={21} />
                </div>

                <div>
                  <h2>Academic Preferences</h2>
                  <p>
                    Configure the academic year,
                    grading and attendance requirements.
                  </p>
                </div>
              </div>

              <form className="ias-card" onSubmit={saveAcademic}>
                <div className="ias-card-heading">
                  <h3>Academic Configuration</h3>
                  <p>
                    Set the default academic preferences
                    for your institution.
                  </p>
                </div>

                <div className="ias-form-grid">
                  <Field label="Academic Year">
                    <input
                      value={preferences.academicYear}
                      onChange={(e) =>
                        updatePreference("academicYear", e.target.value)
                      }
                      placeholder="2026-2027"
                      required
                    />
                  </Field>

                  <Field label="Academic Term / Semester">
                    <select
                      value={preferences.academicTerm}
                      onChange={(e) =>
                        updatePreference("academicTerm", e.target.value)
                      }
                    >
                      <option value="Semester 1">Semester 1</option>
                      <option value="Semester 2">Semester 2</option>
                      <option value="Semester 3">Semester 3</option>
                      <option value="Term 1">Term 1</option>
                      <option value="Term 2">Term 2</option>
                      <option value="Term 3">Term 3</option>
                      <option value="Annual">Annual</option>
                    </select>
                  </Field>

                  <Field label="Grading System">
                    <select
                      value={preferences.gradingSystem}
                      onChange={(e) =>
                        updatePreference("gradingSystem", e.target.value)
                      }
                    >
                      <option value="PERCENTAGE">Percentage</option>
                      <option value="GRADE">Grade</option>
                      <option value="GPA">GPA</option>
                    </select>
                  </Field>

                  <Field
                    label="Minimum Attendance Requirement (%)"
                    hint="Enter a value between 0 and 100."
                  >
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={preferences.attendanceThreshold}
                      onChange={(e) =>
                        updatePreference(
                          "attendanceThreshold",
                          e.target.value
                        )
                      }
                      required
                    />
                  </Field>

                  <Field label="Timezone">
                    <select
                      value={preferences.timezone}
                      onChange={(e) =>
                        updatePreference("timezone", e.target.value)
                      }
                    >
                      <option value="Asia/Kolkata">
                        India (Asia/Kolkata)
                      </option>
                      <option value="Asia/Dubai">Dubai</option>
                      <option value="Europe/London">London</option>
                      <option value="America/New_York">New York</option>
                      <option value="Asia/Singapore">Singapore</option>
                    </select>
                  </Field>

                  <Field label="Date Format">
                    <select
                      value={preferences.dateFormat}
                      onChange={(e) =>
                        updatePreference("dateFormat", e.target.value)
                      }
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </Field>
                </div>

                <div className="ias-info-box">
                  <AlertCircle size={18} />
                  <p>
                    These are institution-level preferences.
                    Existing modules must be connected to
                    these settings before they affect their
                    calculations and displays.
                  </p>
                </div>

                <div className="ias-form-footer">
                  <span />
                  <SaveButton saving={saving}>
                    Save Academic Preferences
                  </SaveButton>
                </div>
              </form>
            </section>

          {/* NOTIFICATIONS */}

            <section className="ias-section">
              <div className="ias-section-heading">
                <div className="ias-section-icon">
                  <Bell size={21} />
                </div>

                <div>
                  <h2>Notification Preferences</h2>
                  <p>
                    Control which institutional updates
                    should be enabled.
                  </p>
                </div>
              </div>

              <div className="ias-card">
                <div className="ias-card-heading">
                  <h3>Activity Notifications</h3>
                  <p>
                    Manage important academic and
                    administrative notification categories.
                  </p>
                </div>

                <Toggle
                  title="Student Activity"
                  description="Updates related to student activities."
                  checked={preferences.studentActivityNotifications}
                  onChange={(v) =>
                    updatePreference("studentActivityNotifications", v)
                  }
                />

                <Toggle
                  title="Teacher Activity"
                  description="Updates related to teacher activities."
                  checked={preferences.teacherActivityNotifications}
                  onChange={(v) =>
                    updatePreference("teacherActivityNotifications", v)
                  }
                />

                <Toggle
                  title="Attendance Alerts"
                  description="Notifications related to student attendance."
                  checked={preferences.attendanceAlerts}
                  onChange={(v) => updatePreference("attendanceAlerts", v)}
                />

                <Toggle
                  title="Assessment Reminders"
                  description="Reminders about upcoming examinations and assessments."
                  checked={preferences.assessmentReminders}
                  onChange={(v) =>
                    updatePreference("assessmentReminders", v)
                  }
                />

                <Toggle
                  title="Support Ticket Updates"
                  description="Updates about support tickets raised by teachers and students."
                  checked={preferences.supportTicketUpdates}
                  onChange={(v) =>
                    updatePreference("supportTicketUpdates", v)
                  }
                />

                <Toggle
                  title="System Announcements"
                  description="Important platform and institutional announcements."
                  checked={preferences.systemAnnouncements}
                  onChange={(v) =>
                    updatePreference("systemAnnouncements", v)
                  }
                />

                <div className="ias-divider" />

                <div className="ias-card-heading">
                  <h3>Delivery Preferences</h3>
                  <p>Choose notification delivery preferences.</p>
                </div>

                <Toggle
                  title="Email Notifications"
                  description="Enable email notification delivery where supported."
                  checked={preferences.emailNotifications}
                  onChange={(v) => updatePreference("emailNotifications", v)}
                />

                <div className="ias-form-footer">
                  <span />

                  <button
                    type="button"
                    className="ias-save-btn"
                    onClick={saveNotifications}
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 size={17} className="ias-spinner" />
                    ) : (
                      <Save size={17} />
                    )}
                    {saving ? "Saving..." : "Save Preferences"}
                  </button>
                </div>
              </div>
            </section>

          {/* BRANDING */}

            <section className="ias-section">
              <div className="ias-section-heading">
                <div className="ias-section-icon">
                  <Palette size={21} />
                </div>

                <div>
                  <h2>Institution Branding</h2>
                  <p>
                    Manage institution-specific identity
                    and branding information.
                  </p>
                </div>
              </div>

              <form className="ias-card" onSubmit={saveBranding}>
                <div className="ias-card-heading">
                  <h3>Brand Identity</h3>
                  <p>
                    Configure the institution's preferred
                    brand colours and website information.
                  </p>
                </div>

                <div className="ias-color-grid">
                  <div className="ias-color-card">
                    <label>Primary Colour</label>

                    <div className="ias-color-input">
                      <input
                        type="color"
                        value={preferences.primaryColor}
                        onChange={(e) =>
                          updatePreference("primaryColor", e.target.value)
                        }
                      />

                      <input
                        value={preferences.primaryColor}
                        onChange={(e) =>
                          updatePreference("primaryColor", e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="ias-color-card">
                    <label>Secondary Colour</label>

                    <div className="ias-color-input">
                      <input
                        type="color"
                        value={preferences.secondaryColor}
                        onChange={(e) =>
                          updatePreference("secondaryColor", e.target.value)
                        }
                      />

                      <input
                        value={preferences.secondaryColor}
                        onChange={(e) =>
                          updatePreference("secondaryColor", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="ias-brand-preview">
                  <span>LIVE PREVIEW</span>

                  <div
                    className="ias-preview-banner"
                    style={{
                      background: `linear-gradient(120deg, ${preferences.primaryColor}, ${preferences.secondaryColor})`,
                    }}
                  >
                    <div className="ias-preview-logo">
                      {logoUrl ? (
                        <img src={logoUrl} alt="" />
                      ) : (
                        <Building2 size={25} />
                      )}
                    </div>

                    <div>
                      <strong>{institution.name}</strong>
                      <small>Institution Portal</small>
                    </div>
                  </div>
                </div>

                <div className="ias-form-grid">
                  <div className="ias-full">
                    <Field label="Institution Website">
                      <div className="ias-input-icon">
                        <Globe size={17} />

                        <input
                          type="url"
                          value={preferences.websiteUrl}
                          onChange={(e) =>
                            updatePreference("websiteUrl", e.target.value)
                          }
                          placeholder="https://www.example.com"
                        />
                      </div>
                    </Field>
                  </div>

                  <div className="ias-full">
                    <Field label="Institution Description">
                      <textarea
                        rows={4}
                        maxLength={1000}
                        value={preferences.description}
                        onChange={(e) =>
                          updatePreference("description", e.target.value)
                        }
                        placeholder="Write a short description about your institution..."
                      />
                    </Field>
                  </div>
                </div>

                <div className="ias-form-footer">
                  <span />
                  <SaveButton saving={saving}>Save Branding</SaveButton>
                </div>
              </form>
            </section>

          {/* ACCOUNT & SECURITY */}

            <section className="ias-section">
              <div className="ias-section-heading">
                <div className="ias-section-icon">
                  <ShieldCheck size={21} />
                </div>

                <div>
                  <h2>Account & Security</h2>
                  <p>
                    Manage your administrator account
                    and login password.
                  </p>
                </div>
              </div>

              {/* ACCOUNT DETAILS */}

              <form className="ias-card" onSubmit={saveAccount}>
                <div className="ias-card-heading">
                  <h3>
                    <UserRound size={18} />
                    Personal Information
                  </h3>
                  <p>Update your administrator profile.</p>
                </div>

                <div className="ias-form-grid">
                  <Field label="First Name">
                    <input
                      value={accountForm.firstName}
                      onChange={(e) =>
                        setAccountForm((prev) => ({
                          ...prev,
                          firstName: e.target.value,
                        }))
                      }
                      required
                    />
                  </Field>

                  <Field label="Last Name">
                    <input
                      value={accountForm.lastName}
                      onChange={(e) =>
                        setAccountForm((prev) => ({
                          ...prev,
                          lastName: e.target.value,
                        }))
                      }
                      required
                    />
                  </Field>

                  <Field label="Email Address">
                    <input value={account.email} disabled />
                    <small>
                      Contact your platform administrator
                      if your login email needs to change.
                    </small>
                  </Field>

                  <Field label="Account Role">
                    <input
                      value="Institution Administrator"
                      disabled
                    />
                  </Field>
                </div>

                <div className="ias-form-footer">
                  <span />
                  <SaveButton saving={saving}>Save Profile</SaveButton>
                </div>
              </form>

              {/* CHANGE PASSWORD */}

              <form
                className="ias-card ias-password-card"
                onSubmit={changePassword}
              >
                <div className="ias-card-heading">
                  <h3>
                    <LockKeyhole size={18} />
                    Change Password
                  </h3>
                  <p>
                    Use a strong password to protect
                    your administrator account.
                  </p>
                </div>

                <div className="ias-form-grid">
                  {/* CURRENT PASSWORD */}

                  <Field label="Current Password">
                    <div className="ias-password-input">
                      <input
                        type={
                          passwordVisibility.currentPassword
                            ? "text"
                            : "password"
                        }
                        autoComplete="current-password"
                        value={passwordForm.currentPassword}
                        onChange={(e) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            currentPassword: e.target.value,
                          }))
                        }
                        required
                      />

                      <button
                        type="button"
                        onClick={() =>
                          togglePasswordVisibility("currentPassword")
                        }
                        aria-label={
                          passwordVisibility.currentPassword
                            ? "Hide current password"
                            : "Show current password"
                        }
                        title={
                          passwordVisibility.currentPassword
                            ? "Hide password"
                            : "Show password"
                        }
                      >
                        {passwordVisibility.currentPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </Field>

                  <div />

                  {/* NEW PASSWORD */}

                  <Field
                    label="New Password"
                    hint="Minimum 8 characters."
                  >
                    <div className="ias-password-input">
                      <input
                        type={
                          passwordVisibility.newPassword
                            ? "text"
                            : "password"
                        }
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        value={passwordForm.newPassword}
                        onChange={(e) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            newPassword: e.target.value,
                          }))
                        }
                        required
                      />

                      <button
                        type="button"
                        onClick={() =>
                          togglePasswordVisibility("newPassword")
                        }
                        aria-label={
                          passwordVisibility.newPassword
                            ? "Hide new password"
                            : "Show new password"
                        }
                        title={
                          passwordVisibility.newPassword
                            ? "Hide password"
                            : "Show password"
                        }
                      >
                        {passwordVisibility.newPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </Field>

                  {/* CONFIRM PASSWORD */}

                  <Field label="Confirm New Password">
                    <div className="ias-password-input">
                      <input
                        type={
                          passwordVisibility.confirmPassword
                            ? "text"
                            : "password"
                        }
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            confirmPassword: e.target.value,
                          }))
                        }
                        required
                      />

                      <button
                        type="button"
                        onClick={() =>
                          togglePasswordVisibility("confirmPassword")
                        }
                        aria-label={
                          passwordVisibility.confirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        title={
                          passwordVisibility.confirmPassword
                            ? "Hide password"
                            : "Show password"
                        }
                      >
                        {passwordVisibility.confirmPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </Field>
                </div>

                <div className="ias-form-footer">
                  <span />
                  <SaveButton saving={saving}>
                    Update Password
                  </SaveButton>
                </div>
              </form>
            </section>
      </div>
    </div>
  );
}
