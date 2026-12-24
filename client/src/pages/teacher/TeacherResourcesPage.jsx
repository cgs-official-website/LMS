import { useEffect, useState } from "react";

import {
  Upload,
  FileText,
  Download,
  Trash2,
  BookOpen,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  File,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/teacher-resources.css";

const messageOf = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Something went wrong.";

const formatSize = (bytes) => {
  if (!bytes) return "0 KB";

  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;
};

const formatDate = (date) =>
  new Date(date).toLocaleDateString();

export default function TeacherResourcesPage() {
  const [classes, setClasses] = useState([]);
  const [resources, setResources] = useState([]);

  const [form, setForm] = useState({
    teachingId: "",
    title: "",
    description: "",
  });

  const [file, setFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadData() {
    const [classResponse, resourceResponse] =
      await Promise.all([
        api.get("/teacher/classes"),
        api.get("/teacher/ai/resources"),
      ]);

    setClasses(classResponse.data);
    setResources(resourceResponse.data);

    setForm((previous) => ({
      ...previous,
      teachingId:
        previous.teachingId ||
        classResponse.data[0]?.assignmentId ||
        "",
    }));
  }

  useEffect(() => {
    async function initialize() {
      try {
        await loadData();
      } catch (error) {
        setError(messageOf(error));
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  async function handleUpload(event) {
    event.preventDefault();

    setError("");
    setNotice("");

    if (!file) {
      setError("Please select a resource file.");
      return;
    }

    if (!form.teachingId) {
      setError("Please select your assigned class.");
      return;
    }

    const data = new FormData();

    data.append("file", file);
    data.append("teachingId", form.teachingId);
    data.append("title", form.title);
    data.append("description", form.description);

    try {
      setUploading(true);

      await api.post(
        "/teacher/ai/resources/upload",
        data
      );

      setNotice("Resource uploaded successfully.");

      setFile(null);

      setForm((previous) => ({
        ...previous,
        title: "",
        description: "",
      }));

      event.target.reset();

      await loadData();
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setUploading(false);
    }
  }

  async function downloadResource(resource) {
    try {
      const response = await api.get(
        `/teacher/ai/resources/${resource.id}/download`,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(
        new Blob([response.data])
      );

      const link = document.createElement("a");

      link.href = url;
      link.download = resource.originalName;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      setError(messageOf(error));
    }
  }

  async function deleteResource(resource) {
    const confirmed = window.confirm(
      `Delete "${resource.title}"?`
    );

    if (!confirmed) return;

    try {
      await api.delete(
        `/teacher/ai/resources/${resource.id}`
      );

      setNotice("Resource deleted successfully.");

      await loadData();
    } catch (error) {
      setError(messageOf(error));
    }
  }

  if (loading) {
    return (
      <div className="resource-loading">
        <RefreshCw className="spin" size={22} />
        Loading resources...
      </div>
    );
  }

  return (
    <main className="teacher-resources-page">

      <header className="resources-heading">
        <div>
          <span className="resources-eyebrow">
            TEACHING MATERIALS
          </span>

          <h1>Learning Resources</h1>

          <p>
            Upload and manage learning materials
            for your assigned classes.
          </p>
        </div>

        <div className="resources-heading-icon">
          <BookOpen size={28} />
        </div>
      </header>

      {error && (
        <div className="resource-alert error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {notice && (
        <div className="resource-alert success">
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}

      <section className="resource-upload-card">

        <div className="resource-section-heading">
          <div>
            <h2>Upload New Resource</h2>
            <p>
              Share study materials with students
              in your assigned class.
            </p>
          </div>

          <Upload size={23} />
        </div>

        <form onSubmit={handleUpload}>

          <div className="resource-form-grid">

            <div className="resource-field">
              <label>Subject and Class</label>

              <select
                value={form.teachingId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    teachingId: event.target.value,
                  })
                }
                required
              >
                <option value="">
                  Select assigned class
                </option>

                {classes.map((item) => (
                  <option
                    key={item.assignmentId}
                    value={item.assignmentId}
                  >
                    {item.subject} · {item.className}{" "}
                    {item.section}
                  </option>
                ))}
              </select>
            </div>

            <div className="resource-field">
              <label>Resource Title</label>

              <input
                type="text"
                placeholder="Example: Chapter 1 Notes"
                value={form.title}
                onChange={(event) =>
                  setForm({
                    ...form,
                    title: event.target.value,
                  })
                }
                required
              />
            </div>

          </div>

          <div className="resource-field">
            <label>Description (Optional)</label>

            <textarea
              rows="3"
              placeholder="Add a short description..."
              value={form.description}
              onChange={(event) =>
                setForm({
                  ...form,
                  description: event.target.value,
                })
              }
            />
          </div>

          <div className="resource-file-picker">
            <input
              id="resource-file"
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.jpg,.jpeg,.png"
              onChange={(event) =>
                setFile(event.target.files[0] || null)
              }
              required
            />

            <label htmlFor="resource-file">
              <Upload size={25} />

              <strong>
                {file
                  ? file.name
                  : "Choose a file to upload"}
              </strong>

              <span>
                PDF, Word, PowerPoint, Excel, TXT and images ·
                Maximum 20 MB
              </span>
            </label>
          </div>

          <button
            type="submit"
            className="resource-upload-button"
            disabled={uploading}
          >
            {uploading ? (
              <>
                <RefreshCw size={17} className="spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload size={17} />
                Upload Resource
              </>
            )}
          </button>

        </form>
      </section>

      <section className="resource-list-section">

        <div className="resource-section-heading">
          <div>
            <h2>My Uploaded Resources</h2>
            <p>
              Files shared with your assigned students.
            </p>
          </div>

          <span className="resource-count">
            {resources.length} Files
          </span>
        </div>

        {resources.length === 0 ? (
          <div className="resource-empty">
            <FileText size={40} />

            <h3>No resources uploaded yet</h3>

            <p>
              Upload your first learning material
              using the form above.
            </p>
          </div>
        ) : (
          <div className="resource-card-grid">

            {resources.map((resource) => (
              <article
                className="teacher-resource-card"
                key={resource.id}
              >

                <div className="resource-card-top">
                  <div className="resource-file-icon">
                    <File size={24} />
                  </div>

                  <span className="resource-file-type">
                    {resource.originalName
                      ?.split(".")
                      .pop()
                      ?.toUpperCase()}
                  </span>
                </div>

                <h3>{resource.title}</h3>

                <p className="resource-description">
                  {resource.description ||
                    resource.originalName}
                </p>

                <div className="resource-metadata">
                  <span>
                    {resource.subject}
                  </span>

                  <span>
                    {resource.className} {resource.section}
                  </span>
                </div>

                <div className="resource-file-details">
                  <span>{formatSize(resource.fileSize)}</span>

                  <span>
                    {formatDate(resource.createdAt)}
                  </span>
                </div>

                <div className="resource-card-actions">

                  <button
                    type="button"
                    onClick={() =>
                      downloadResource(resource)
                    }
                  >
                    <Download size={16} />
                    Download
                  </button>

                  <button
                    type="button"
                    className="resource-delete-button"
                    onClick={() =>
                      deleteResource(resource)
                    }
                    aria-label="Delete resource"
                  >
                    <Trash2 size={17} />
                  </button>

                </div>

              </article>
            ))}

          </div>
        )}

      </section>

    </main>
  );
}