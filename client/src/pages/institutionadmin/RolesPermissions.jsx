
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
  Bell,
  BarChart3,
  TrendingUp,
  FolderOpen,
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

const TEACHER_MODULES = [
  {
    key: "createCourse",
    label: "Create Course",
    description: "Create and manage academic courses.",
    icon: BookOpen,
  },
  {
    key: "assessments",
    label: "Assessments",
    description: "Create and manage assessments.",
    icon: ClipboardList,
  },
  {
    key: "gradebook",
    label: "Gradebook",
    description: "View and manage student grades.",
    icon: GraduationCap,
  },
  {
    key: "liveClasses",
    label: "Live Classes",
    description: "Schedule and manage online classes.",
    icon: Radio,
  },
  {
    key: "notifications",
    label: "Notifications",
    description: "Access teacher notifications.",
    icon: Bell,
  },
  {
    key: "analytics",
    label: "Analytics",
    description: "View teaching and academic analytics.",
    icon: BarChart3,
  },
  {
    key: "performance",
    label: "Performance",
    description: "View student and teaching performance.",
    icon: TrendingUp,
  },
  {
    key: "resources",
    label: "Resources",
    description: "Access teaching and learning resources.",
    icon: FolderOpen,
  },
  {
    key: "attendance",
    label: "Attendance",
    description: "Manage class attendance.",
    icon: ClipboardCheck,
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

const createEmptyTeacherAccess = () => {
  return Object.fromEntries(
    TEACHER_MODULES.map((module) => [module.key, false])
  );
};

export default function RolesPermissions() {
  const [activeRole, setActiveRole] = useState("CLASS_TEACHER");

  const [permissions, setPermissions] = useState(
    createEmptyPermissions
  );

  const [savedPermissions, setSavedPermissions] = useState(
    createEmptyPermissions
  );

  const [teacherModuleAccess, setTeacherModuleAccess] = useState(
    createEmptyTeacherAccess
  );

  const [savedTeacherModuleAccess, setSavedTeacherModuleAccess] =
    useState(createEmptyTeacherAccess);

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

      const [roleResponse, moduleResponse] = await Promise.all([
        api.get("/institution/permissions"),
        api.get("/institution/teacher-module-access"),
      ]);

      const records = roleResponse.data?.permissions || [];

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

      const updatedTeacherAccess = createEmptyTeacherAccess();

      const moduleRecords = Array.isArray(moduleResponse.data)
        ? moduleResponse.data
        : moduleResponse.data?.modules || [];

      moduleRecords.forEach((item) => {
        const key = item.key || item.module;

        if (
          Object.prototype.hasOwnProperty.call(
            updatedTeacherAccess,
            key
          )
        ) {
          updatedTeacherAccess[key] = Boolean(item.enabled);
        }
      });

      setPermissions(updated);
      setSavedPermissions(JSON.parse(JSON.stringify(updated)));

      setTeacherModuleAccess(updatedTeacherAccess);
      setSavedTeacherModuleAccess({
        ...updatedTeacherAccess,
      });
    } catch (err) {
      console.error("Permission loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load permissions. Please refresh the page."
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

  const toggleTeacherModule = (moduleKey, enabled) => {
    setTeacherModuleAccess((previous) => ({
      ...previous,
      [moduleKey]: enabled,
    }));

    setSuccess("");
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

    setTeacherModuleAccess({
      ...savedTeacherModuleAccess,
    });

    setSuccess("");
    setError("");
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

  const teacherSummary = useMemo(() => {
    const values = Object.values(teacherModuleAccess);

    return {
      total: values.length,
      enabled: values.filter(Boolean).length,
      disabled: values.filter((value) => !value).length,
    };
  }, [teacherModuleAccess]);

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

      await api.put("/institution/teacher-module-access", {
        modules: TEACHER_MODULES.map((module) => ({
          module: module.key,
          enabled: Boolean(teacherModuleAccess[module.key]),
        })),
      });

      setSavedPermissions(JSON.parse(JSON.stringify(permissions)));

      setSavedTeacherModuleAccess({
        ...teacherModuleAccess,
      });

      setSuccess("All permissions saved successfully!");
    } catch (err) {
      console.error("Permission saving error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save permissions. Please try again."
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
      <div className="rp-heading">
        <div>
          <div className="rp-breadcrumb">
            Institution <span>/</span> Settings <span>/</span> Permissions
          </div>

          <h1>Roles & Permissions</h1>

          <p>
            Control teacher roles, module access and allowed actions.
          </p>
        </div>

        <div className="rp-heading-icon">
          <ShieldCheck size={30} />
        </div>
      </div>

      {error && <div className="rp-alert error">{error}</div>}

      {success && (
        <div className="rp-alert success">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      {/* Role permission summary */}

      <div className="rp-summary">
        <div className="rp-summary-card">
          <div className="rp-summary-icon purple">
            <Settings2 size={21} />
          </div>
          <div>
            <span>Total Role Modules</span>
            <h3>{summary.total}</h3>
          </div>
        </div>

        <div className="rp-summary-card">
          <div className="rp-summary-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Enabled Role Modules</span>
            <h3>{summary.enabled}</h3>
          </div>
        </div>

        <div className="rp-summary-card">
          <div className="rp-summary-icon red">
            <XCircle size={21} />
          </div>
          <div>
            <span>Disabled Role Modules</span>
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

      {/* Role selection */}

      <div className="rp-role-section">
        <div className="rp-section-title">
          <div>
            <h2>Select Role</h2>
            <p>
              Choose a role to configure its module permissions.
            </p>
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

      {/* Existing role permissions */}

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
                const permission = currentPermissions[module.key];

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

      {/* Teacher panel module access */}

      <div className="rp-permission-section rp-teacher-access-section">
        <div className="rp-table-heading">
          <div>
            <h2>Teacher Panel Module Access</h2>
            <p>
              Control which modules are available in the Teacher
              dashboard sidebar for assigned teachers.
            </p>
          </div>

          <div className="rp-teacher-access-count">
            <strong>{teacherSummary.enabled}</strong>
            <span>of {teacherSummary.total} enabled</span>
          </div>
        </div>

        <div className="rp-teacher-module-grid">
          {TEACHER_MODULES.map((module) => {
            const Icon = module.icon;
            const enabled = teacherModuleAccess[module.key];

            return (
              <div
                className={`rp-teacher-module-card ${
                  enabled ? "enabled" : ""
                }`}
                key={module.key}
              >
                <div className="rp-teacher-module-icon">
                  <Icon size={20} />
                </div>

                <div className="rp-teacher-module-info">
                  <strong>{module.label}</strong>
                  <span>{module.description}</span>
                </div>

                <label
                  className={`rp-module-switch ${
                    enabled ? "enabled" : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) =>
                      toggleTeacherModule(
                        module.key,
                        e.target.checked
                      )
                    }
                  />

                  <span className="rp-switch-track"></span>

                  <span className="rp-switch-label">
                    {enabled ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>
            );
          })}
        </div>

        <div className="rp-table-note">
          <LockKeyhole size={17} />
          These settings control Teacher sidebar module visibility.
          Teachers must also have an eligible class or subject
          assignment. Attendance is restricted to Class Teachers.
        </div>
      </div>

      {/* Save */}

      <div className="rp-save-bar">
        <div className="rp-save-description">
          <ShieldCheck size={22} />
          <div>
            <strong>Permission configuration</strong>
            <span>
              Save role permissions and Teacher Panel module access.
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
