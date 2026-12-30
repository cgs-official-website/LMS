
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  GraduationCap,
  Search,
  Plus,
  Upload,
  Download,
  RefreshCw,
  ArrowRightLeft,
  Mail,
  History,
  UserCheck,
  UserX,
  X,
  Settings2,
  ChevronRight,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RotateCcw,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/institution-theme.css";
import "../../styles/institution-admin.css";
import "../../styles/people.css";

const TOOLS = [
  {
    id: "assign",
    title: "Bulk Class Assignment",
    description: "Assign multiple students to a class and section.",
    icon: ArrowRightLeft,
  },
  {
    id: "promotion",
    title: "Student Promotion",
    description: "Promote selected students to the next academic year.",
    icon: RefreshCw,
  },
  {
    id: "email",
    title: "Institutional Email",
    description: "Configure institutional login ID formats and domains.",
    icon: Mail,
  },
  {
    id: "history",
    title: "Import History",
    description: "Review previous student and teacher imports.",
    icon: History,
  },
];

const DEFAULT_EMAIL_CONFIG = {
  teacherEmailDomain: "",
  studentEmailDomain: "",
  teacherEmailFormat: "{firstname}.{lastname}",
  studentEmailFormat: "{rollNumber}",
};

export default function People() {
  const [activePage, setActivePage] = useState("students");
  const [tool, setTool] = useState("");
  const [type, setType] = useState("students");

  const [rows, setRows] = useState([]);

  const [removedPeople, setRemovedPeople] = useState({
    students: [],
    teachers: [],
  });

  const [removedType, setRemovedType] = useState("students");

  const [sections, setSections] = useState([]);
  const [history, setHistory] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selected, setSelected] = useState([]);
  const [adding, setAdding] = useState(false);

  const [file, setFile] = useState(null);
  const [emailConfig, setEmailConfig] = useState(DEFAULT_EMAIL_CONFIG);

  const [targetSectionId, setTargetSectionId] = useState("");
  const [fromYear, setFromYear] = useState("");
  const [toYear, setToYear] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [busy, setBusy] = useState(false);

  const isStudent = type === "students";

  const showMessage = (text, status = "success") => {
    setMessage(text);
    setMessageType(status);
  };

  const handleError = (error) => {
    showMessage(
      error.response?.data?.message ||
        error.message ||
        "Something went wrong. Please try again.",
      "error"
    );
  };

  // --------------------------------------------------
  // LOAD DATA
  // --------------------------------------------------

  const loadPeople = async (personType = type) => {
    const response = await api.get(`/institution/${personType}`);

    setRows(Array.isArray(response.data) ? response.data : []);
  };

  const loadRemovedPeople = async () => {
    const response = await api.get("/institution/people/removed");

    setRemovedPeople({
      students: response.data.students || [],
      teachers: response.data.teachers || [],
    });
  };

  const loadSetup = async () => {
    const response = await api.get("/institution/setup");
    setSections(response.data.sections || []);
  };

  const loadEmailConfig = async () => {
    const response = await api.get("/institution/email-config");

    setEmailConfig({
      teacherEmailDomain: response.data.teacherEmailDomain || "",
      studentEmailDomain: response.data.studentEmailDomain || "",
      teacherEmailFormat:
        response.data.teacherEmailFormat || "{firstname}.{lastname}",
      studentEmailFormat:
        response.data.studentEmailFormat || "{rollNumber}",
    });
  };

  const loadHistory = async () => {
    const response = await api.get("/institution/import-history");

    setHistory(Array.isArray(response.data) ? response.data : []);
  };

  useEffect(() => {
    loadSetup().catch(handleError);
  }, []);

  useEffect(() => {
    setMessage("");
    setSelected([]);
    setSearch("");
    setStatusFilter("all");
    setAdding(false);
    setFile(null);

    if (activePage === "students" || activePage === "teachers") {
      const nextType = activePage;

      setType(nextType);
      loadPeople(nextType).catch(handleError);
    }

    if (activePage === "removed") {
      loadRemovedPeople().catch(handleError);
    }
  }, [activePage]);

  useEffect(() => {
    if (!tool) return;

    setMessage("");
    setSelected([]);

    if (tool === "assign" || tool === "promotion") {
      loadPeople("students").catch(handleError);
      loadSetup().catch(handleError);
    }

    if (tool === "email") {
      loadEmailConfig().catch(handleError);
    }

    if (tool === "history") {
      loadHistory().catch(handleError);
    }
  }, [tool]);

  // --------------------------------------------------
  // ACTION WRAPPER
  // --------------------------------------------------

  const runAction = async (callback) => {
    setBusy(true);
    setMessage("");

    try {
      await callback();
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  // --------------------------------------------------
  // ADD STUDENT / TEACHER
  // --------------------------------------------------

  const addPerson = async (event) => {
    event.preventDefault();

    const body = Object.fromEntries(new FormData(event.currentTarget));

    await runAction(async () => {
      await api.post(`/institution/${type}`, body);

      setAdding(false);

      showMessage(
        `${isStudent ? "Student" : "Teacher"} added successfully.`
      );

      await loadPeople(type);
    });
  };

  // --------------------------------------------------
  // BULK IMPORT
  // --------------------------------------------------

  const downloadTemplate = () => {
    const data = isStudent
      ? [
          [
            "firstName",
            "lastName",
            "rollNumber",
            "section",
            "password",
          ],
          ["Arun", "Kumar", "101", "A", "ChangeMe123"],
        ]
      : [
          ["firstName", "lastName", "employeeCode", "password"],
          ["Ravi", "Kumar", "T001", "ChangeMe123"],
        ];

    const csv = data.map((row) => row.join(",")).join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${type}-import-template.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const uploadFile = async () => {
    if (!file) {
      showMessage("Please select a CSV or Excel file.", "error");
      return;
    }

    await runAction(async () => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await api.post(
        `/institution/${type}/import`,
        formData
      );

      const result = response.data;

      showMessage(
        `Import completed: ${result.successCount} successful and ${result.failedCount} failed.`
      );

      setFile(null);
      await loadPeople(type);
    });
  };

  // --------------------------------------------------
  // ACTIVATE / DEACTIVATE
  // --------------------------------------------------

  const toggleStatus = async (person) => {
    const id = isStudent ? person.studentId : person.teacherId;

    const action = person.isActive ? "deactivate" : "activate";

    if (!window.confirm(`Do you want to ${action} ${person.name}?`)) {
      return;
    }

    await runAction(async () => {
      await api.patch(`/institution/people/${type}/${id}`, {
        isActive: !person.isActive,
      });

      showMessage(
        `${person.name} has been ${
          person.isActive ? "deactivated" : "activated"
        }.`
      );

      await loadPeople(type);
    });
  };

  // --------------------------------------------------
  // REMOVE / ARCHIVE PERSON
  // --------------------------------------------------

  const removePerson = async (person) => {
    const id = isStudent ? person.studentId : person.teacherId;

    if (
      !window.confirm(
        `Remove ${person.name} from this institution?\n\nTheir account and academic history will be preserved.`
      )
    ) {
      return;
    }

    await runAction(async () => {
      await api.delete(`/institution/people/${type}/${id}`);

      showMessage(
        `${person.name} has been removed from the institution.`
      );

      await loadPeople(type);
    });
  };

  // --------------------------------------------------
  // RESTORE ARCHIVED PERSON
  // --------------------------------------------------

  const restorePerson = async (person) => {
    const id =
      removedType === "students"
        ? person.studentId
        : person.teacherId;

    if (
      !window.confirm(
        `Restore ${person.name} to the institution?`
      )
    ) {
      return;
    }

    await runAction(async () => {
      await api.patch(
        `/institution/people/${removedType}/${id}/restore`
      );

      showMessage(`${person.name} has been restored successfully.`);

      await Promise.all([
        loadRemovedPeople(),
        loadPeople(type),
      ]);
    });
  };

  // --------------------------------------------------
  // EMAIL CONFIGURATION
  // --------------------------------------------------

  const saveEmailConfig = async (event) => {
    event.preventDefault();

    await runAction(async () => {
      await api.put("/institution/email-config", emailConfig);

      showMessage("Institutional email configuration saved.");
    });
  };

  // --------------------------------------------------
  // BULK ASSIGNMENT
  // --------------------------------------------------

  const bulkAssign = async () => {
    if (!selected.length || !targetSectionId) {
      showMessage(
        "Select students and a target class/section.",
        "error"
      );
      return;
    }

    await runAction(async () => {
      await api.post("/institution/students/bulk-assign", {
        studentIds: selected,
        sectionId: targetSectionId,
      });

      const count = selected.length;

      setSelected([]);

      showMessage(`${count} students assigned successfully.`);

      await loadPeople("students");
    });
  };

  // --------------------------------------------------
  // STUDENT PROMOTION
  // --------------------------------------------------

  const promoteStudents = async () => {
    if (!selected.length || !targetSectionId || !toYear.trim()) {
      showMessage(
        "Select students, target section and next academic year.",
        "error"
      );
      return;
    }

    if (
      !window.confirm(
        `Promote ${selected.length} selected students to ${toYear}?`
      )
    ) {
      return;
    }

    await runAction(async () => {
      await api.post("/institution/students/promote", {
        studentIds: selected,
        targetSectionId,
        fromYear,
        toYear,
      });

      const count = selected.length;

      setSelected([]);

      showMessage(`${count} students promoted successfully.`);

      await loadPeople("students");
    });
  };

  // --------------------------------------------------
  // SELECTION
  // --------------------------------------------------

  const toggleSelected = (id) => {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const filteredRows = useMemo(() => {
    return rows.filter((person) => {
      const searchText = [
        person.name,
        person.email,
        person.rollNumber,
        person.employeeCode,
        person.className,
        person.section,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && person.isActive) ||
        (statusFilter === "inactive" && !person.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  const activeCount = rows.filter((person) => person.isActive).length;

  const inactiveCount = rows.length - activeCount;

  // --------------------------------------------------
  // FORM FIELDS
  // --------------------------------------------------

  const personFields = [
    ["firstName", "First name", "text"],
    ["lastName", "Last name", "text"],
    [
      isStudent ? "rollNumber" : "employeeCode",
      isStudent ? "Roll number" : "Employee code",
      "text",
    ],
    ["email", "Institutional email ID", "email"],
    ["password", "Temporary password", "password"],
  ];

  // --------------------------------------------------
  // DIRECTORY
  // --------------------------------------------------

  const renderDirectory = () => (
    <>
      <div className="people-summary-grid">
        <div className="people-summary-card">
          <div className="people-summary-icon blue">
            <Users size={21} />
          </div>

          <div>
            <span>Total {isStudent ? "Students" : "Teachers"}</span>
            <h2>{rows.length}</h2>
          </div>
        </div>

        <div className="people-summary-card">
          <div className="people-summary-icon green">
            <UserCheck size={21} />
          </div>

          <div>
            <span>Active Accounts</span>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="people-summary-card">
          <div className="people-summary-icon orange">
            <UserX size={21} />
          </div>

          <div>
            <span>Inactive Accounts</span>
            <h2>{inactiveCount}</h2>
          </div>
        </div>
      </div>

      <div className="people-directory-card">
        <div className="people-directory-header">
          <div>
            <h2>
              {isStudent ? "Student Directory" : "Teacher Directory"}
            </h2>

            <p>
              View, search and manage institution{" "}
              {isStudent ? "students" : "teachers"}.
            </p>
          </div>

          <button
            className="people-primary-btn"
            onClick={() => setAdding(true)}
          >
            <Plus size={17} />
            Add {isStudent ? "Student" : "Teacher"}
          </button>
        </div>

        <div className="people-filter-row">
          <div className="people-search">
            <Search size={17} />

            <input
              type="search"
              placeholder="Search by name, email or ID..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All accounts</option>
            <option value="active">Active accounts</option>
            <option value="inactive">Inactive accounts</option>
          </select>
        </div>

        <div className="people-table-wrap">
          <table className="people-table">
            <thead>
              <tr>
                <th>{isStudent ? "Roll Number" : "Employee Code"}</th>
                <th>Name</th>
                <th>Institutional Login ID</th>
                {isStudent && <th>Class / Section</th>}
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRows.map((person) => (
                <tr
                  key={isStudent ? person.studentId : person.teacherId}
                >
                  <td>
                    <span className="people-id">
                      {person.rollNumber || person.employeeCode || "-"}
                    </span>
                  </td>

                  <td>
                    <div className="people-person">
                      <div className="people-avatar">
                        {(person.name || "U").charAt(0).toUpperCase()}
                      </div>

                      <strong>{person.name}</strong>
                    </div>
                  </td>

                  <td>{person.email || "-"}</td>

                  {isStudent && (
                    <td>
                      {person.className
                        ? `${person.className} - ${person.section || ""}`
                        : "Not assigned"}
                    </td>
                  )}

                  <td>
                    <span
                      className={`people-status ${
                        person.isActive ? "active" : "inactive"
                      }`}
                    >
                      {person.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <button
                        className={`people-action-btn ${
                          person.isActive ? "deactivate" : "activate"
                        }`}
                        onClick={() => toggleStatus(person)}
                        disabled={busy}
                      >
                        {person.isActive ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        className="people-action-btn deactivate"
                        onClick={() => removePerson(person)}
                        disabled={busy}
                        title="Remove from institution"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!filteredRows.length && (
            <div className="people-empty">
              <Users size={30} />
              <h3>No records found</h3>
              <p>Try changing your search or filter.</p>
            </div>
          )}
        </div>

        <div className="people-table-footer">
          Showing {filteredRows.length} of {rows.length} records
        </div>
      </div>

      <div className="people-import-card">
        <div className="people-import-info">
          <div className="people-import-icon">
            <FileSpreadsheet size={23} />
          </div>

          <div>
            <h3>Bulk Import {isStudent ? "Students" : "Teachers"}</h3>

            <p>
              Register multiple {isStudent ? "students" : "teachers"} using
              a CSV or Excel file.
            </p>
          </div>
        </div>

        <div className="people-import-controls">
          <button
            className="people-secondary-btn"
            onClick={downloadTemplate}
          >
            <Download size={16} />
            Template
          </button>

          <label className="people-file-label">
            <Upload size={16} />
            Choose File

            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(event) =>
                setFile(event.target.files?.[0] || null)
              }
            />
          </label>

          <button
            className="people-primary-btn"
            disabled={!file || busy}
            onClick={uploadFile}
          >
            {busy ? "Importing..." : "Import"}
          </button>
        </div>

        {file && (
          <div className="people-selected-file">
            <FileSpreadsheet size={15} />
            {file.name}

            <button
              onClick={() => setFile(null)}
              aria-label="Remove file"
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </>
  );

  // --------------------------------------------------
  // REMOVED PEOPLE DIRECTORY
  // --------------------------------------------------

  const renderRemovedPeople = () => {
    const removedRows = removedPeople[removedType] || [];

    const filteredRemoved = removedRows.filter((person) => {
      const searchText = [
        person.name,
        person.email,
        person.rollNumber,
        person.employeeCode,
        person.className,
        person.section,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchText.includes(search.toLowerCase());
    });

    const studentView = removedType === "students";

    return (
      <div className="people-directory-card">
        <div className="people-directory-header">
          <div>
            <h2>Removed People</h2>

            <p>
              Archived institution accounts. Their records and academic
              history are preserved.
            </p>
          </div>

          <button
            className="people-secondary-btn"
            onClick={() => loadRemovedPeople().catch(handleError)}
            disabled={busy}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="people-filter-row">
          <select
            value={removedType}
            onChange={(event) => setRemovedType(event.target.value)}
          >
            <option value="students">Removed Students</option>
            <option value="teachers">Removed Teachers</option>
          </select>

          <div className="people-search">
            <Search size={17} />

            <input
              type="search"
              placeholder="Search removed people..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="people-table-wrap">
          <table className="people-table">
            <thead>
              <tr>
                <th>
                  {studentView ? "Roll Number" : "Employee Code"}
                </th>

                <th>Name</th>
                <th>Institutional Login ID</th>

                {studentView && <th>Class / Section</th>}

                <th>Account Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRemoved.map((person) => {
                const id = studentView
                  ? person.studentId
                  : person.teacherId;

                return (
                  <tr key={id}>
                    <td>
                      {person.rollNumber || person.employeeCode || "-"}
                    </td>

                    <td>
                      <div className="people-person">
                        <div className="people-avatar">
                          {(person.name || "U").charAt(0).toUpperCase()}
                        </div>

                        <strong>{person.name}</strong>
                      </div>
                    </td>

                    <td>{person.email || "-"}</td>

                    {studentView && (
                      <td>
                        {person.className
                          ? `${person.className} - ${person.section || ""}`
                          : "Not assigned"}
                      </td>
                    )}

                    <td>
                      <span
                        className={`people-status ${
                          person.isActive ? "active" : "inactive"
                        }`}
                      >
                        {person.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="people-secondary-btn"
                        onClick={() => restorePerson(person)}
                        disabled={busy}
                      >
                        <RotateCcw size={15} />
                        Restore
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!filteredRemoved.length && (
            <div className="people-empty">
              <Trash2 size={30} />
              <h3>No removed records</h3>
              <p>
                There are no archived people in this category.
              </p>
            </div>
          )}
        </div>

        <div className="people-table-footer">
          Showing {filteredRemoved.length} of {removedRows.length} removed
          records
        </div>
      </div>
    );
  };

  // --------------------------------------------------
  // ADD PERSON MODAL
  // --------------------------------------------------

  const renderAddModal = () => {
    if (!adding) return null;

    return (
      <div
        className="people-modal-overlay"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setAdding(false);
          }
        }}
      >
        <form className="people-modal" onSubmit={addPerson}>
          <div className="people-modal-header">
            <div>
              <span className="people-modal-icon">
                {isStudent ? (
                  <Users size={21} />
                ) : (
                  <GraduationCap size={21} />
                )}
              </span>

              <h2>Add {isStudent ? "Student" : "Teacher"}</h2>

              <p>Enter the account details below.</p>
            </div>

            <button
              type="button"
              className="people-close-btn"
              onClick={() => setAdding(false)}
            >
              <X size={20} />
            </button>
          </div>

          <div className="people-modal-body">
            <div className="people-form-grid">
              {personFields.map(([name, label, inputType]) => (
                <label key={name}>
                  {label}

                  <input
                    name={name}
                    type={inputType}
                    required
                    placeholder={`Enter ${label.toLowerCase()}`}
                  />
                </label>
              ))}

              {isStudent && (
                <label className="full-width">
                  Class / Section

                  <select name="sectionId" defaultValue="">
                    <option value="">Not assigned</option>

                    {sections.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="people-form-note">
              <AlertCircle size={16} />
              Use the institutional login ID configured for your institution.
            </div>
          </div>

          <div className="people-modal-footer">
            <button
              type="button"
              className="people-secondary-btn"
              onClick={() => setAdding(false)}
            >
              Cancel
            </button>

            <button
              className="people-primary-btn"
              disabled={busy}
            >
              {busy ? "Saving..." : "Create Account"}
            </button>
          </div>
        </form>
      </div>
    );
  };

  // --------------------------------------------------
  // MANAGEMENT TOOLS
  // --------------------------------------------------

  const renderToolsHome = () => (
    <div className="people-tools-grid">
      {TOOLS.map((item) => {
        const Icon = item.icon;

        return (
          <button
            key={item.id}
            className="people-tool-card"
            onClick={() => setTool(item.id)}
          >
            <div className="people-tool-icon">
              <Icon size={22} />
            </div>

            <div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>

            <ChevronRight size={19} className="people-tool-arrow" />
          </button>
        );
      })}
    </div>
  );

  const renderBulkTool = () => (
    <>
      <div className="people-tool-heading">
        <button
          className="people-back-btn"
          onClick={() => setTool("")}
        >
          ← Back to tools
        </button>

        <h2>
          {tool === "assign"
            ? "Bulk Class Assignment"
            : "Student Promotion"}
        </h2>

        <p>
          Select students from the list and choose the destination section.
        </p>
      </div>

      <div className="people-bulk-config">
        <label>
          Target Class / Section

          <select
            value={targetSectionId}
            onChange={(event) => setTargetSectionId(event.target.value)}
          >
            <option value="">Select target section</option>

            {sections.map((section) => (
              <option key={section.id} value={section.id}>
                {section.label}
              </option>
            ))}
          </select>
        </label>

        {tool === "promotion" && (
          <>
            <label>
              Current academic year

              <input
                value={fromYear}
                onChange={(event) => setFromYear(event.target.value)}
                placeholder="2026-2027"
              />
            </label>

            <label>
              Next academic year

              <input
                value={toYear}
                onChange={(event) => setToYear(event.target.value)}
                placeholder="2027-2028"
              />
            </label>
          </>
        )}

        <div className="people-bulk-submit">
          <span>{selected.length} students selected</span>

          <button
            className="people-primary-btn"
            disabled={busy || !selected.length}
            onClick={
              tool === "assign" ? bulkAssign : promoteStudents
            }
          >
            {tool === "assign" ? "Assign Students" : "Promote Students"}
          </button>
        </div>
      </div>

      <div className="people-directory-card">
        <div className="people-directory-header">
          <div>
            <h2>Student Selection</h2>
            <p>Choose the students you want to process.</p>
          </div>

          <button
            className="people-secondary-btn"
            onClick={() =>
              setSelected(
                selected.length === filteredRows.length
                  ? []
                  : filteredRows.map((person) => person.studentId)
              )
            }
          >
            {selected.length === filteredRows.length &&
            filteredRows.length
              ? "Clear Selection"
              : "Select All"}
          </button>
        </div>

        <div className="people-filter-row">
          <div className="people-search">
            <Search size={17} />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search students..."
            />
          </div>
        </div>

        <div className="people-table-wrap">
          <table className="people-table">
            <thead>
              <tr>
                <th>Select</th>
                <th>Roll Number</th>
                <th>Student Name</th>
                <th>Current Class</th>
              </tr>
            </thead>

            <tbody>
              {filteredRows.map((person) => (
                <tr key={person.studentId}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.includes(person.studentId)}
                      onChange={() => toggleSelected(person.studentId)}
                    />
                  </td>

                  <td>{person.rollNumber}</td>
                  <td>{person.name}</td>

                  <td>
                    {person.className
                      ? `${person.className} - ${person.section || ""}`
                      : "Not assigned"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!filteredRows.length && (
            <div className="people-empty">
              <Users size={28} />
              <p>No students found.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );

  const renderEmailTool = () => (
    <form className="people-tool-panel" onSubmit={saveEmailConfig}>
      <button
        type="button"
        className="people-back-btn"
        onClick={() => setTool("")}
      >
        ← Back to tools
      </button>

      <div className="people-tool-heading">
        <h2>Institutional Email Configuration</h2>

        <p>
          Set the domain and login ID format used for student and teacher
          accounts.
        </p>
      </div>

      <div className="people-email-grid">
        <div className="people-email-box">
          <div className="people-email-box-heading">
            <GraduationCap size={21} />
            <h3>Teacher Login ID</h3>
          </div>

          <label>
            Teacher domain

            <input
              value={emailConfig.teacherEmailDomain}
              onChange={(event) =>
                setEmailConfig({
                  ...emailConfig,
                  teacherEmailDomain: event.target.value,
                })
              }
              placeholder="college.edu.in"
              required
            />
          </label>

          <label>
            Login ID format

            <select
              value={emailConfig.teacherEmailFormat}
              onChange={(event) =>
                setEmailConfig({
                  ...emailConfig,
                  teacherEmailFormat: event.target.value,
                })
              }
            >
              <option value="{firstname}.{lastname}">
                First name + Last name
              </option>

              <option value="{employeeCode}">Employee code</option>
            </select>
          </label>

          <div className="people-email-example">
            <span>Example</span>

            <strong>
              {emailConfig.teacherEmailFormat === "{employeeCode}"
                ? "T001"
                : "ravi.kumar"}
              @{emailConfig.teacherEmailDomain || "college.edu.in"}
            </strong>
          </div>
        </div>

        <div className="people-email-box">
          <div className="people-email-box-heading">
            <Users size={21} />
            <h3>Student Login ID</h3>
          </div>

          <label>
            Student domain

            <input
              value={emailConfig.studentEmailDomain}
              onChange={(event) =>
                setEmailConfig({
                  ...emailConfig,
                  studentEmailDomain: event.target.value,
                })
              }
              placeholder="students.college.edu.in"
              required
            />
          </label>

          <label>
            Login ID format

            <select
              value={emailConfig.studentEmailFormat}
              onChange={(event) =>
                setEmailConfig({
                  ...emailConfig,
                  studentEmailFormat: event.target.value,
                })
              }
            >
              <option value="{rollNumber}">Roll number</option>

              <option value="{firstname}.{lastname}">
                First name + Last name
              </option>
            </select>
          </label>

          <div className="people-email-example">
            <span>Example</span>

            <strong>
              {emailConfig.studentEmailFormat === "{rollNumber}"
                ? "101"
                : "arun.kumar"}
              @{emailConfig.studentEmailDomain || "students.college.edu.in"}
            </strong>
          </div>
        </div>
      </div>

      <div className="people-email-warning">
        <AlertCircle size={17} />

        These settings generate institutional login IDs. They do not
        automatically create real email inboxes.
      </div>

      <button
        className="people-primary-btn"
        disabled={busy}
      >
        {busy ? "Saving..." : "Save Email Configuration"}
      </button>
    </form>
  );

  const renderHistoryTool = () => (
    <div className="people-directory-card">
      <button
        className="people-back-btn"
        onClick={() => setTool("")}
      >
        ← Back to tools
      </button>

      <div className="people-directory-header">
        <div>
          <h2>Import History</h2>
          <p>Previous bulk registration activities.</p>
        </div>

        <button
          className="people-secondary-btn"
          onClick={() => loadHistory().catch(handleError)}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="people-table-wrap">
        <table className="people-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Import Type</th>
              <th>File Name</th>
              <th>Total</th>
              <th>Successful</th>
              <th>Failed</th>
            </tr>
          </thead>

          <tbody>
            {history.map((item) => (
              <tr key={item.id}>
                <td>
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleString()
                    : "-"}
                </td>

                <td>{item.importType}</td>
                <td>{item.fileName || "-"}</td>
                <td>{item.totalRecords}</td>

                <td>
                  <span className="people-status active">
                    {item.successCount}
                  </span>
                </td>

                <td>
                  <span
                    className={`people-status ${
                      item.failedCount ? "inactive" : "active"
                    }`}
                  >
                    {item.failedCount}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!history.length && (
          <div className="people-empty">
            <History size={28} />
            <p>No import history available.</p>
          </div>
        )}
      </div>
    </div>
  );

  // --------------------------------------------------
  // MAIN PAGE
  // --------------------------------------------------

  return (
    <div className="ia people-module">
      <div className="people-heading">
        <div>
          <span className="people-eyebrow">INSTITUTION MANAGEMENT</span>

          <h1>People Management</h1>

          <p>
            Manage student and teacher accounts from one place.
          </p>
        </div>

        <div className="people-heading-icon">
          <Users size={27} />
        </div>
      </div>

      <div className="people-main-tabs">
        <button
          className={activePage === "students" ? "active" : ""}
          onClick={() => {
            setTool("");
            setActivePage("students");
          }}
        >
          <Users size={18} />
          Students
        </button>

        <button
          className={activePage === "teachers" ? "active" : ""}
          onClick={() => {
            setTool("");
            setActivePage("teachers");
          }}
        >
          <GraduationCap size={18} />
          Teachers
        </button>

        <button
          className={activePage === "removed" ? "active" : ""}
          onClick={() => {
            setTool("");
            setSearch("");
            setActivePage("removed");
          }}
        >
          <Trash2 size={18} />
          Removed People
        </button>

        <button
          className={activePage === "tools" ? "active" : ""}
          onClick={() => {
            setTool("");
            setActivePage("tools");
          }}
        >
          <Settings2 size={18} />
          Management Tools
        </button>
      </div>

      {message && (
        <div className={`people-message ${messageType}`}>
          {messageType === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}

          <span>{message}</span>

          <button onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {(activePage === "students" || activePage === "teachers") &&
        renderDirectory()}

      {activePage === "removed" && renderRemovedPeople()}

      {activePage === "tools" && (
        <>
          {!tool && (
            <>
              <div className="people-tools-intro">
                <h2>Management Tools</h2>

                <p>
                  Additional tools to manage institution accounts and
                  academic records.
                </p>
              </div>

              {renderToolsHome()}
            </>
          )}

          {(tool === "assign" || tool === "promotion") &&
            renderBulkTool()}

          {tool === "email" && renderEmailTool()}

          {tool === "history" && renderHistoryTool()}
        </>
      )}

      {renderAddModal()}
    </div>
  );
}
