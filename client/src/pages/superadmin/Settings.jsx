import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Globe, Save, Settings as SettingsIcon } from "lucide-react";
import api from "../../services/api";

const TIMEZONES = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST)" },
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "America/New_York", label: "America/New_York (EST)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (PST)" },
  { value: "Europe/London", label: "Europe/London (GMT)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT)" },
  { value: "Australia/Sydney", label: "Australia/Sydney (AEST)" },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Settings() {
  const [platformName, setPlatformName] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");

    api
      .get("/superadmin/settings")
      .then((res) => {
        if (!mounted) return;
        const data = res.data?.data || {};
        setPlatformName(data.platform?.platformName ?? "Unified LMS");
        setSupportEmail(data.platform?.supportEmail ?? "support@unifiedlms.edu");
        setMaintenanceMode(Boolean(data.configuration?.maintenanceMode));
        setTimezone(data.general?.timezone || "Asia/Kolkata");
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.response?.data?.message || err.message || "Failed to load settings from database.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast("");
    setError("");

    const errs = {};
    if (platformName.trim().length < 2) errs.platformName = "Platform Name must be at least 2 characters.";
    if (!EMAIL_RE.test(supportEmail.trim())) errs.supportEmail = "Enter a valid Support Email address.";
    if (!timezone.trim()) errs.timezone = "Select a default region / timezone.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const res = await api.put("/superadmin/settings", {
        platform: {
          platformName: platformName.trim(),
          supportEmail: supportEmail.trim().toLowerCase(),
        },
        general: {
          timezone: timezone.trim(),
        },
        configuration: {
          maintenanceMode,
        },
      });

      const saved = res.data?.data || {};
      setPlatformName(saved.platform?.platformName ?? platformName.trim());
      setSupportEmail(saved.platform?.supportEmail ?? supportEmail.trim().toLowerCase());
      setMaintenanceMode(Boolean(saved.configuration?.maintenanceMode));
      setTimezone(saved.general?.timezone || timezone);

      setToast("General configuration saved to PostgreSQL.");
      setTimeout(() => setToast(""), 4500);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to save configuration.");
    } finally {
      setSaving(false);
    }
  };

  const hasCustomTimezone = timezone && !TIMEZONES.some((t) => t.value === timezone);

  return (
    <div className="st">
      {toast && (
        <div className="st-toast ok" role="status">
          <CheckCircle2 size={17} /> {toast}
        </div>
      )}
      {error && (
        <div className="st-toast err" role="alert">
          <AlertCircle size={17} /> {error}
        </div>
      )}

      <section className="st-card" aria-labelledby="st-general-title">
        <div className="st-card-head">
          <span className="st-head-ico" aria-hidden="true">
            <SettingsIcon size={21} />
          </span>
          <h1 id="st-general-title">General Configuration</h1>
        </div>

        {loading ? (
          <p className="st-loading">Loading configuration from PostgreSQL...</p>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="st-grid">
              <div className="st-field">
                <label htmlFor="st-platform-name">Platform Name</label>
                <input
                  id="st-platform-name"
                  type="text"
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  placeholder="Unified LMS"
                />
                {fieldErrors.platformName && <span className="st-err">{fieldErrors.platformName}</span>}
              </div>

              <div className="st-field">
                <label htmlFor="st-support-email">Support Email</label>
                <input
                  id="st-support-email"
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  placeholder="support@unifiedlms.edu"
                />
                {fieldErrors.supportEmail && <span className="st-err">{fieldErrors.supportEmail}</span>}
              </div>
            </div>

            <div className="st-section">
              <span className="st-label">Platform Maintenance Mode</span>
              <div className="st-maint-box">
                <div>
                  <b>Enable Maintenance</b>
                  <small>Lock down the system for all users except SuperAdmins.</small>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={maintenanceMode}
                  aria-label="Enable Maintenance"
                  className={`st-switch${maintenanceMode ? " on" : ""}`}
                  onClick={() => setMaintenanceMode((prev) => !prev)}
                >
                  <span className="st-knob" />
                </button>
              </div>
            </div>

            <div className="st-section">
              <label className="st-label" htmlFor="st-timezone">
                Default Region / Timezone
              </label>
              <div className="st-select-wrap">
                <Globe size={18} className="st-select-ico" aria-hidden="true" />
                <select
                  id="st-timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                >
                  {hasCustomTimezone && <option value={timezone}>{timezone}</option>}
                  {TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>
              {fieldErrors.timezone && <span className="st-err">{fieldErrors.timezone}</span>}
            </div>

            <div className="st-foot">
              <button type="submit" className="st-save" disabled={saving}>
                <Save size={17} /> {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
