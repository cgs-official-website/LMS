import { useEffect, useMemo, useState } from "react";

import {
  BookOpen,
  Search,
  Download,
  FileText,
  FileImage,
  FileSpreadsheet,
  Presentation,
  File,
  CalendarDays,
  UserRound,
  FolderOpen,
  RefreshCw,
  AlertCircle,
  X,
  Filter,
  HardDrive,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/student/student-resources.css";

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  "Unable to load learning resources. Please try again.";

function formatDate(value) {
  if (!value) return "Date unavailable";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatFileSize(bytes) {
  if (bytes == null) return "File size unavailable";

  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileType(mimeType, fileName) {
  const extension = fileName?.split(".").pop()?.toLowerCase();

  if (mimeType?.includes("pdf") || extension === "pdf") {
    return { label: "PDF", icon: FileText, className: "pdf" };
  }

  if (
    mimeType?.includes("word") ||
    mimeType?.includes("document") ||
    ["doc", "docx"].includes(extension)
  ) {
    return {
      label: "Word Document",
      icon: FileText,
      className: "word",
    };
  }

  if (
    mimeType?.includes("spreadsheet") ||
    mimeType?.includes("excel") ||
    ["xls", "xlsx", "csv"].includes(extension)
  ) {
    return {
      label: "Spreadsheet",
      icon: FileSpreadsheet,
      className: "excel",
    };
  }

  if (
    mimeType?.includes("presentation") ||
    ["ppt", "pptx"].includes(extension)
  ) {
    return {
      label: "Presentation",
      icon: Presentation,
      className: "ppt",
    };
  }

  if (
    mimeType?.startsWith("image/") ||
    ["png", "jpg", "jpeg", "webp"].includes(extension)
  ) {
    return {
      label: "Image",
      icon: FileImage,
      className: "image",
    };
  }

  if (mimeType?.startsWith("text/") || extension === "txt") {
    return {
      label: "Text File",
      icon: FileText,
      className: "text",
    };
  }

  return {
    label: "Learning Material",
    icon: File,
    className: "other",
  };
}

function EmptyState({ search }) {
  return (
    <div className="student-resource-empty">
      <div className="student-resource-empty-icon">
        <FolderOpen size={32} />
      </div>

      <h3>
        {search
          ? "No matching resources"
          : "No learning resources yet"}
      </h3>

      <p>
        {search
          ? "Try another search term or select a different subject."
          : "Your teachers have not uploaded any learning materials for your class yet."}
      </p>
    </div>
  );
}

export default function StudentResourcesPage() {
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState("");

  async function loadResources() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/student/resources");

      setResources(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadResources();
  }, []);

  const subjects = useMemo(() => {
    return [
      ...new Set(
        resources
          .map((resource) => resource.subject)
          .filter(Boolean)
      ),
    ].sort();
  }, [resources]);

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesSearch = [
        resource.title,
        resource.description,
        resource.subject,
        resource.teacher,
        resource.originalName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesSubject =
        selectedSubject === "ALL" ||
        resource.subject === selectedSubject;

      return matchesSearch && matchesSubject;
    });
  }, [resources, search, selectedSubject]);

  async function downloadResource(resource) {
    try {
      setDownloadingId(resource.id);
      setDownloadError("");

      const response = await api.get(
        `/student/resources/${resource.id}/download`,
        { responseType: "blob" }
      );

      const blobUrl = window.URL.createObjectURL(response.data);
      const anchor = document.createElement("a");

      anchor.href = blobUrl;
      anchor.download =
        resource.originalName ||
        resource.title ||
        "learning-resource";

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 1000);
    } catch (err) {
      setDownloadError(
        err.response?.data?.message ||
          "Unable to download this resource. Please try again."
      );
    } finally {
      setDownloadingId(null);
    }
  }

  const totalAvailable = resources.length;

  return (
    <main className="student-resources-page">
      <header className="student-resources-header">
        <div>
          <span className="student-resources-eyebrow">
            YOUR LEARNING LIBRARY
          </span>

          <h1>Learning Resources</h1>

          <p>
            Access study materials and learning files shared by your
            teachers.
          </p>
        </div>

        <div className="student-resources-header-icon">
          <BookOpen size={32} />
        </div>
      </header>

      <section className="student-resources-stats">
        <article className="student-resource-stat">
          <div className="student-resource-stat-icon purple">
            <FolderOpen size={22} />
          </div>

          <div>
            <span>Total Resources</span>
            <strong>{resources.length}</strong>
          </div>
        </article>

        <article className="student-resource-stat">
          <div className="student-resource-stat-icon berry">
            <Download size={22} />
          </div>

          <div>
            <span>Available Files</span>
            <strong>{totalAvailable}</strong>
          </div>
        </article>

        <article className="student-resource-stat">
          <div className="student-resource-stat-icon navy">
            <BookOpen size={22} />
          </div>

          <div>
            <span>Subjects</span>
            <strong>{subjects.length}</strong>
          </div>
        </article>
      </section>

      {error && (
        <div className="student-resource-alert error">
          <AlertCircle size={18} />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Close error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {downloadError && (
        <div className="student-resource-alert error">
          <AlertCircle size={18} />
          <span>{downloadError}</span>

          <button
            type="button"
            onClick={() => setDownloadError("")}
            aria-label="Close download error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="student-resource-toolbar">
        <div className="student-resource-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by title, subject or teacher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="student-resource-filter">
          <Filter size={17} />

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
          >
            <option value="ALL">All Subjects</option>

            {subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="student-resource-refresh"
          onClick={loadResources}
          disabled={loading}
          title="Refresh resources"
        >
          <RefreshCw
            size={18}
            className={loading ? "resource-spinning" : ""}
          />
        </button>
      </section>

      <div className="student-resource-results-heading">
        <div>
          <h2>Available Materials</h2>

          <p>
            {filteredResources.length} resource
            {filteredResources.length !== 1 ? "s" : ""} found
          </p>
        </div>
      </div>

      {loading ? (
        <div className="student-resource-loading">
          <RefreshCw size={25} className="resource-spinning" />
          <p>Loading your learning resources...</p>
        </div>
      ) : filteredResources.length === 0 ? (
        <EmptyState
          search={search || selectedSubject !== "ALL"}
        />
      ) : (
        <section className="student-resource-grid">
          {filteredResources.map((resource) => {
            const file = getFileType(
              resource.mimeType,
              resource.originalName
            );

            const FileIcon = file.icon;

            return (
              <article
                className="student-resource-card"
                key={resource.id}
              >
                <div className="student-resource-card-top">
                  <div
                    className={`student-resource-file-icon ${file.className}`}
                  >
                    <FileIcon size={26} />
                  </div>

                  <span className="student-resource-file-type">
                    {file.label}
                  </span>
                </div>

                <div className="student-resource-card-content">
                  <h3>{resource.title}</h3>

                  {resource.description && (
                    <p className="student-resource-description">
                      {resource.description}
                    </p>
                  )}

                  <div className="student-resource-subject">
                    <BookOpen size={15} />
                    <span>{resource.subject || "General"}</span>
                  </div>

                  <div className="student-resource-meta">
                    <span>
                      <UserRound size={14} />
                      {resource.teacher || "Teacher"}
                    </span>

                    <span>
                      <CalendarDays size={14} />
                      {formatDate(resource.createdAt)}
                    </span>
                  </div>

                  <div className="student-resource-file-info">
                    <span>
                      <HardDrive size={13} />
                      {formatFileSize(resource.fileSize)}
                    </span>

                    <span className="resource-available">
                      Available
                    </span>
                  </div>
                </div>

                <div className="student-resource-card-footer">
                  <span className="student-resource-filename">
                    {resource.originalName || "Learning material"}
                  </span>

                  <button
                    type="button"
                    className="student-resource-download"
                    disabled={downloadingId === resource.id}
                    onClick={() => downloadResource(resource)}
                  >
                    {downloadingId === resource.id ? (
                      <>
                        <RefreshCw
                          size={16}
                          className="resource-spinning"
                        />
                        Downloading
                      </>
                    ) : (
                      <>
                        <Download size={16} />
                        Download
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}