import { useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Users,
  GraduationCap,
  BookOpen,
  Radio,
  ClipboardList,
  ClipboardCheck,
  Megaphone,
  Check,
  Save,
  RotateCcw,
  Loader2,
  LockKeyhole,
  CheckCircle2,
  XCircle,
  Settings2,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/institution/roles-permissions.css";

const ROLES = [
  {
    key: "CLASS_TEACHER",
    label: "Class Teacher",
    description: "Manage class-level academic activities and students.",
    icon: Users,
  },
  {
    key: "SUBJECT_TEACHER",
    label: "Subject Teacher",
    description: "Manage subject-related teaching and academic activities.",
    icon: GraduationCap,
  },
];

const MODULES = [
  {
    key: "students",
    label: "Students",
    description: "Access and manage student information.",
    icon: Users,
  },
  {
    key: "courses",
    label: "Courses",
    description: "Create and manage assigned academic courses.",
    icon: BookOpen,
  },
  {
    key: "liveClasses",
    label: "Live Classes",
    description: "Manage scheduled online classes.",
    icon: Radio,
  },
  {
    key: "attendance",
    label: "Attendance",
    description: "View and manage student attendance.",
    icon: ClipboardCheck,
  },
  {
    key: "assessments",
    label: "Assessments",
    description: "Create and manage examinations and assessments.",
    icon: ClipboardList,
  },
  {
    key: "marks",
    label: "Marks / Gradebook",
    description: "Manage student marks and academic grades.",
    icon: GraduationCap,
  },
  {
    key: "announcements",
    label: "Announcements",
    description: "Create and manage class announcements.",
    icon: Megaphone,
  },
];

const ACTIONS = [
  { key: "canView", label: "View" },
  { key: "canAdd", label: "Add" },
  { key: "canEdit", label: "Edit" },
  { key: "canDelete", label: "Delete" },
];

const createEmptyPermissions = () => {
  const result = {};

  ROLES.forEach((role) => {
    result[role.key] = {};

    MODULES.forEach((module) => {
      result[role.key][module.key] = {
        enabled: true,
        canView: false,
        canAdd: false,
        canEdit: false,
        canDelete: false,
      };
    });
  });

  return result;
};

export default function RolesPermissions() {
  const [activeRole, setActiveRole] = useState("CLASS_TEACHER");
  const [permissions, setPermissions] = useState(createEmptyPermissions);
  const [savedPermissions, setSavedPermissions] = useState(
    createEmptyPermissions
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadPermissions();
  }, []);

  const loadPermissions = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/institution/permissions");

      const records = response.data?.permissions || [];

      const updated = createEmptyPermissions();

      records.forEach((item) => {
        if (
          updated[item.role] &&
          updated[item.role][item.module]
        ) {
          updated[item.role][item.module] = {
            enabled: item.enabled ?? true,
            canView: item.canView ?? false,
            canAdd: item.canAdd ?? false,
            canEdit: item.canEdit ?? false,
            canDelete: item.canDelete ?? false,
          };
        }
      });

      setPermissions(updated);
      setSavedPermissions(JSON.parse(JSON.stringify(updated)));
    } catch (err) {
      console.error("Permission loading error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load permissions."
      );
    } finally {
      setLoading(false);
    }
  };

  const currentPermissions = permissions[activeRole];

  const updatePermission = (moduleKey, field, value) => {
    setPermissions((previous) => ({
      ...previous,
      [activeRole]: {
        ...previous[activeRole],
        [moduleKey]: {
          ...previous[activeRole][moduleKey],
          [field]: value,
        },
      },
    }));

    setSuccess("");
  };

  const toggleModule = (moduleKey, enabled) => {
    updatePermission(moduleKey, "enabled", enabled);
  };

  const selectAll = () => {
    setPermissions((previous) => {
      const updatedRole = { ...previous[activeRole] };

      MODULES.forEach((module) => {
        updatedRole[module.key] = {
          enabled: true,
          canView: true,
          canAdd: true,
          canEdit: true,
          canDelete: true,
        };
      });

      return {
        ...previous,
        [activeRole]: updatedRole,
      };
    });

    setSuccess("");
  };

  const clearAll = () => {
    setPermissions((previous) => {
      const updatedRole = { ...previous[activeRole] };

      MODULES.forEach((module) => {
        updatedRole[module.key] = {
          enabled: false,
          canView: false,
          canAdd: false,
          canEdit: false,
          canDelete: false,
        };
      });

      return {
        ...previous,
        [activeRole]: updatedRole,
      };
    });

    setSuccess("");
  };

  const resetChanges = () => {
    setPermissions((previous) => ({
      ...previous,
      [activeRole]: JSON.parse(
        JSON.stringify(savedPermissions[activeRole])
      ),
    }));

    setSuccess("");
  };

  const summary = useMemo(() => {
    const values = Object.values(currentPermissions);

    return {
      total: values.length,
      enabled: values.filter((item) => item.enabled).length,
      disabled: values.filter((item) => !item.enabled).length,
      actions: values.reduce((total, item) => {
        return (
          total +
          ACTIONS.filter((action) => item[action.key]).length
        );
      }, 0),
    };
  }, [currentPermissions]);

  const savePermissions = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = [];

      ROLES.forEach((role) => {
        MODULES.forEach((module) => {
          const item = permissions[role.key][module.key];

          payload.push({
            role: role.key,
            module: module.key,
            enabled: item.enabled,
            canView: item.enabled && item.canView,
            canAdd: item.enabled && item.canAdd,
            canEdit: item.enabled && item.canEdit,
            canDelete: item.enabled && item.canDelete,
          });
        });
      });

      await api.put("/institution/permissions", {
        permissions: payload,
      });

      setSavedPermissions(JSON.parse(JSON.stringify(permissions)));
      setSuccess("Permissions saved successfully!");
    } catch (err) {
      console.error("Permission saving error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to save permissions."
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedRole = ROLES.find(
    (role) => role.key === activeRole
  );

  if (loading) {
    return (
      <div className="rp-loading">
        <Loader2 className="rp-spin" size={30} />
        <p>Loading permissions...</p>
      </div>
    );
  }

  return (
    <div className="rp-page">
      {/* Header */}

      <div className="rp-heading">
        <div>
          <div className="rp-breadcrumb">
            Institution <span>/</span> Settings <span>/</span> Permissions
          </div>

          <h1>Roles & Permissions</h1>

          <p>
            Control which modules teachers can access and what actions
            they can perform.
          </p>
        </div>

        <div className="rp-heading-icon">
          <ShieldCheck size={30} />
        </div>
      </div>

      {/* Summary */}

      <div className="rp-summary">
        <div className="rp-summary-card">
          <div className="rp-summary-icon purple">
            <Settings2 size={21} />
          </div>
          <div>
            <span>Total Modules</span>
            <h3>{summary.total}</h3>
          </div>
        </div>

        <div className="rp-summary-card">
          <div className="rp-summary-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Enabled Modules</span>
            <h3>{summary.enabled}</h3>
          </div>
        </div>

        <div className="rp-summary-card">
          <div className="rp-summary-icon red">
            <XCircle size={21} />
          </div>
          <div>
            <span>Disabled Modules</span>
            <h3>{summary.disabled}</h3>
          </div>
        </div>

        <div className="rp-summary-card">
          <div className="rp-summary-icon blue">
            <LockKeyhole size={21} />
          </div>
          <div>
            <span>Allowed Actions</span>
            <h3>{summary.actions}</h3>
          </div>
        </div>
      </div>

      {/* Role Selection */}

      <div className="rp-role-section">
        <div className="rp-section-title">
          <div>
            <h2>Select Role</h2>
            <p>Choose a role to configure its module permissions.</p>
          </div>
        </div>

        <div className="rp-role-tabs">
          {ROLES.map((role) => {
            const Icon = role.icon;
            const active = activeRole === role.key;

            return (
              <button
                key={role.key}
                className={`rp-role-tab ${active ? "active" : ""}`}
                onClick={() => {
                  setActiveRole(role.key);
                  setSuccess("");
                }}
              >
                <div className="rp-role-icon">
                  <Icon size={22} />
                </div>

                <div className="rp-role-text">
                  <strong>{role.label}</strong>
                  <span>{role.description}</span>
                </div>

                {active && (
                  <CheckCircle2
                    size={21}
                    className="rp-role-check"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Permission Table */}

      <div className="rp-permission-section">
        <div className="rp-table-heading">
          <div>
            <h2>{selectedRole.label} Permissions</h2>
            <p>
              Enable modules and select the allowed actions.
            </p>
          </div>

          <div className="rp-quick-actions">
            <button onClick={selectAll}>
              <Check size={15} /> Select All
            </button>

            <button onClick={clearAll}>
              <XCircle size={15} /> Clear All
            </button>
          </div>
        </div>

        {error && <div className="rp-alert error">{error}</div>}
        {success && (
          <div className="rp-alert success">
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        <div className="rp-table-wrapper">
          <table className="rp-table">
            <thead>
              <tr>
                <th className="module-column">Module</th>
                <th>Module Status</th>
                {ACTIONS.map((action) => (
                  <th key={action.key}>{action.label}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {MODULES.map((module) => {
                const Icon = module.icon;
                const permission =
                  currentPermissions[module.key];

                return (
                  <tr key={module.key}>
                    <td className="rp-module-cell">
                      <div className="rp-module-info">
                        <div className="rp-module-icon">
                          <Icon size={19} />
                        </div>

                        <div>
                          <strong>{module.label}</strong>
                          <span>{module.description}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <label
                        className={`rp-module-switch ${
                          permission.enabled ? "enabled" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={permission.enabled}
                          onChange={(e) =>
                            toggleModule(
                              module.key,
                              e.target.checked
                            )
                          }
                        />

                        <span className="rp-switch-track"></span>

                        <span className="rp-switch-label">
                          {permission.enabled
                            ? "Enabled"
                            : "Disabled"}
                        </span>
                      </label>
                    </td>

                    {ACTIONS.map((action) => (
                      <td key={action.key}>
                        <label
                          className={`rp-checkbox ${
                            !permission.enabled ? "inactive" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={permission[action.key]}
                            disabled={!permission.enabled}
                            onChange={(e) =>
                              updatePermission(
                                module.key,
                                action.key,
                                e.target.checked
                              )
                            }
                          />

                          <span className="rp-checkmark">
                            <Check size={13} />
                          </span>
                        </label>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="rp-table-note">
          <LockKeyhole size={17} />
          Disabled modules cannot be accessed by the selected role.
          Action permissions are inactive until the module is enabled.
        </div>
      </div>

      {/* Save */}

      <div className="rp-save-bar">
        <div className="rp-save-description">
          <ShieldCheck size={22} />
          <div>
            <strong>Permission configuration</strong>
            <span>
              Changes apply to the selected roles after saving.
            </span>
          </div>
        </div>

        <div className="rp-save-buttons">
          <button
            className="rp-reset-button"
            onClick={resetChanges}
            disabled={saving}
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            className="rp-save-button"
            onClick={savePermissions}
            disabled={saving}
          >
            {saving ? (
              <Loader2 size={17} className="rp-spin" />
            ) : (
              <Save size={17} />
            )}

            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}