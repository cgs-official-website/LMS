
import React, { useEffect, useState } from "react";
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Video,
  Bell,
  BarChart3,
  TrendingUp,
  FolderOpen,
  CalendarCheck,
  Save,
  RotateCcw,
  Check,
  X,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/institution/teacher-module-access.css";

const MODULES = [
  {
    key: "createCourse",
    title: "Course Creation",
    description: "Allow teachers to create and manage academic courses.",
    icon: BookOpen,
  },
  {
    key: "assessments",
    title: "Assessments",
    description: "Allow teachers to create and manage assessments.",
    icon: ClipboardCheck,
  },
  {
    key: "gradebook",
    title: "Gradebook",
    description: "Allow teachers to manage student marks and grades.",
    icon: GraduationCap,
  },
  {
    key: "liveClasses",
    title: "Live Classes",
    description: "Allow teachers to schedule and conduct live classes.",
    icon: Video,
  },
  {
    key: "notifications",
    title: "Notifications",
    description: "Allow teachers to access academic notifications.",
    icon: Bell,
  },
  {
    key: "analytics",
    title: "Analytics",
    description: "Allow teachers to view academic analytics.",
    icon: BarChart3,
  },
  {
    key: "performance",
    title: "Performance",
    description: "Allow teachers to view student performance.",
    icon: TrendingUp,
  },
  {
    key: "resources",
    title: "Resources",
    description: "Allow teachers to upload and manage learning resources.",
    icon: FolderOpen,
  },
  {
    key: "attendance",
    title: "Attendance",
    description: "Allow teachers to access attendance management.",
    icon: CalendarCheck,
  },
];

export default function TeacherModuleAccess() {
  const [modules, setModules] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadModules();
  }, []);

  async function loadModules() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/institution/teacher-module-access");
      const rows = Array.isArray(response.data) ? response.data : [];

      const values = {};
      MODULES.forEach((module) => {
        const saved = rows.find((row) => row.key === module.key);
        values[module.key] = saved?.enabled ?? false;
      });

      setModules(values);
    } catch (err) {
      console.error("Teacher module access loading failed:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load teacher module permissions."
      );
    } finally {
      setLoading(false);
    }
  }

  function toggleModule(key) {
    setModules((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
    setSuccess("");
  }

  function enableAll() {
    setModules(
      Object.fromEntries(MODULES.map((module) => [module.key, true]))
    );
    setSuccess("");
  }

  function disableAll() {
    setModules(
      Object.fromEntries(MODULES.map((module) => [module.key, false]))
    );
    setSuccess("");
  }

  async function saveModules() {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.put("/institution/teacher-module-access", {
        modules: MODULES.map((module) => ({
          module: module.key,
          enabled: Boolean(modules[module.key]),
        })),
      });

      setSuccess("Teacher module permissions saved successfully.");
    } catch (err) {
      console.error("Teacher module access saving failed:", err);
      setError(
        err.response?.data?.message ||
          "Unable to save teacher module permissions."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="tma-container">
        <p>Loading teacher module permissions...</p>
      </section>
    );
  }

  return (
    <section className="tma-container">
      <div className="tma-header">
        <div>
          <h2>Teacher Module Access</h2>
          <p>
            Control which modules are available to teachers in your institution.
          </p>
        </div>

        <div className="tma-header-actions">
          <button type="button" onClick={enableAll} className="tma-secondary">
            <Check size={16} /> Enable All
          </button>

          <button type="button" onClick={disableAll} className="tma-secondary">
            <X size={16} /> Disable All
          </button>
        </div>
      </div>

      {error && <div className="tma-message tma-error">{error}</div>}
      {success && <div className="tma-message tma-success">{success}</div>}

      <div className="tma-grid">
        {MODULES.map((module) => {
          const Icon = module.icon;
          const enabled = Boolean(modules[module.key]);

          return (
            <div
              className={`tma-card ${enabled ? "tma-enabled" : ""}`}
              key={module.key}
            >
              <div className="tma-card-top">
                <div className="tma-icon">
                  <Icon size={21} />
                </div>

                <label className="tma-switch">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() => toggleModule(module.key)}
                  />
                  <span className="tma-slider" />
                </label>
              </div>

              <h3>{module.title}</h3>
              <p>{module.description}</p>

              <span
                className={`tma-status ${
                  enabled ? "tma-status-on" : "tma-status-off"
                }`}
              >
                {enabled ? "Enabled" : "Disabled"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="tma-footer">
        <button
          type="button"
          className="tma-secondary"
          onClick={loadModules}
          disabled={saving}
        >
          <RotateCcw size={16} /> Reload
        </button>

        <button
          type="button"
          className="tma-save"
          onClick={saveModules}
          disabled={saving}
        >
          <Save size={16} />
          {saving ? "Saving..." : "Save Permissions"}
        </button>
      </div>
    </section>
  );
}
