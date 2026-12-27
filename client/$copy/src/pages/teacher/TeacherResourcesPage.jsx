import { useEffect, useMemo, useState } from "react";

import {
  BookOpenText,
  Upload,
  Search,
  FileText,
  Layers3,
  School,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  BookOpen,
  Brain,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/teacher/teacher-ai.css";
import "../../styles/teacher/teacher-enhanced.css";

const messageOf = (e) =>
  e.response?.data?.message || e.message || "Something went wrong";

export default function TeacherResourcesPage() {
  const [classes, setClasses] = useState([]);
  const [resources, setResources] = useState([]);

  const [resource, setResource] = useState({
    teachingId: "",
    title: "",
    text: "",
  });

  const [search, setSearch] = useState("");

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const [classRes, resourceRes] = await Promise.all([
      api.get("/teacher/classes"),
      api.get("/teacher/ai/resources"),
    ]);

    setClasses(classRes.data);
    setResources(resourceRes.data);

    const first = classRes.data[0]?.assignmentId || "";

    setResource((v) => ({
      ...v,
      teachingId: v.teachingId || first,
    }));
  }

  useEffect(() => {
    async function initialize() {
      try {
        setLoading(true);
        setError("");
        await load();
      } catch (e) {
        setError(messageOf(e));
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  async function saveResource(e) {
    e.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const { data } = await api.post(
        "/teacher/ai/resources",
        resource
      );

      setNotice(
        `Resource successfully indexed! ${data.chunks} searchable text chunks created.`
      );

      setResource((v) => ({
        ...v,
        title: "",
        text: "",
      }));

      await load();

    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  const totalChunks = useMemo(
    () =>
      resources.reduce(
        (total, item) => total + (Number(item.chunkCount) || 0),
        0
      ),
    [resources]
  );

  const totalClasses = useMemo(
    () =>
      new Set(
        resources.map(
          (item) => `${item.className}-${item.section}`
        )
      ).size,
    [resources]
  );

  const filteredResources = resources.filter((item) =>
    [
      item.title,
      item.subject,
      item.className,
      item.section,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="teacher-enhanced">

      {/* PAGE HEADER */}

      <header className="enhanced-page-header">

        <div>
          <span className="enhanced-eyebrow">
            TEACHING RESOURCES
          </span>

          <h1>Learning Resources</h1>

          <p>
            Organize your learning materials and empower
            EduAI with your teaching content.
          </p>
        </div>

        <div className="enhanced-header-icon">
          <BookOpenText size={32} />
        </div>

      </header>


      {/* STATISTICS */}

      <section className="resource-stat-grid">

        <div className="resource-stat-card">
          <div className="resource-stat-icon purple">
            <FileText size={23} />
          </div>

          <div>
            <span>Total Resources</span>
            <h2>{resources.length}</h2>
            <small>Available learning materials</small>
          </div>
        </div>

        <div className="resource-stat-card">
          <div className="resource-stat-icon blue">
            <Layers3 size={23} />
          </div>

          <div>
            <span>Indexed Chunks</span>
            <h2>{totalChunks}</h2>
            <small>Searchable text segments</small>
          </div>
        </div>

        <div className="resource-stat-card">
          <div className="resource-stat-icon berry">
            <School size={23} />
          </div>

          <div>
            <span>Classes Covered</span>
            <h2>{totalClasses}</h2>
            <small>Classes with resources</small>
          </div>
        </div>

        <div className="resource-stat-card">
          <div className="resource-stat-icon gold">
            <Brain size={23} />
          </div>

          <div>
            <span>AI Knowledge Base</span>
            <h2>{resources.length > 0 ? "Active" : "Ready"}</h2>
            <small>Resource indexing status</small>
          </div>
        </div>

      </section>


      {/* NOTIFICATIONS */}

      {error && (
        <div className="enhanced-alert error">
          <AlertCircle size={18} />
          <span>{error}</span>

          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {notice && (
        <div className="enhanced-alert success">
          <CheckCircle2 size={18} />
          <span>{notice}</span>

          <button onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}


      {/* RAG INFORMATION BANNER */}

      <section className="rag-information-banner">

        <div className="rag-banner-icon">
          <Sparkles size={25} />
        </div>

        <div>
          <h3>Power your EduAI Assistant</h3>

          <p>
            Add your teaching materials to help EduAI provide
            answers based on your uploaded learning content.
            Your text is divided into searchable chunks for RAG retrieval.
          </p>
        </div>

      </section>


      {/* ADD RESOURCE */}

      <section className="enhanced-card">

        <div className="enhanced-section-heading">

          <div className="enhanced-heading-icon">
            <Upload size={21} />
          </div>

          <div>
            <h2>Add Learning Resource</h2>

            <p>
              Add notes, textbook content and study materials.
            </p>
          </div>

        </div>


        {loading ? (

          <div className="enhanced-loading">
            <RefreshCw className="spin" size={23} />
            Loading your classes and resources...
          </div>

        ) : (

          <form
            className="enhanced-resource-form"
            onSubmit={saveResource}
          >

            <div className="enhanced-form-group">

              <label>
                Class and Subject
                <span>*</span>
              </label>

              <select
                required
                value={resource.teachingId}
                onChange={(e) =>
                  setResource({
                    ...resource,
                    teachingId: e.target.value,
                  })
                }
                disabled={!classes.length}
              >

                <option value="">
                  Select class and subject
                </option>

                {classes.map((c) => (
                  <option
                    key={c.assignmentId}
                    value={c.assignmentId}
                  >
                    {c.subject} · {c.className} {c.section}
                  </option>
                ))}

              </select>

            </div>


            <div className="enhanced-form-group">

              <label>
                Resource Title
                <span>*</span>
              </label>

              <input
                required
                value={resource.title}
                onChange={(e) =>
                  setResource({
                    ...resource,
                    title: e.target.value,
                  })
                }
                placeholder="Example: DBMS Unit 2 - Normalization"
              />

            </div>


            <div className="enhanced-form-group full-width">

              <div className="enhanced-label-row">

                <label>
                  Learning Material
                  <span>*</span>
                </label>

                <small>
                  Paste your extracted PDF or textbook content
                </small>

              </div>

              <textarea
                required
                rows="9"
                value={resource.text}
                onChange={(e) =>
                  setResource({
                    ...resource,
                    text: e.target.value,
                  })
                }
                placeholder="Paste your learning material here...

Example:

Unit 2 - Database Management Systems

Normalization is the process of organizing data
in a database to reduce redundancy..."
              />

              <div className="enhanced-text-footer">
                <span>
                  {resource.text.length} characters
                </span>

                <span>
                  Text will be processed for RAG indexing
                </span>
              </div>

            </div>


            {!classes.length && (
              <div className="enhanced-empty-inline">
                No assigned classes found. Assign a class before
                adding learning resources.
              </div>
            )}


            <div className="enhanced-form-actions">

              <button
                type="button"
                className="enhanced-secondary-button"
                disabled={busy}
                onClick={() =>
                  setResource((v) => ({
                    ...v,
                    title: "",
                    text: "",
                  }))
                }
              >
                Clear Form
              </button>

              <button
                type="submit"
                className="enhanced-primary-button"
                disabled={busy || !classes.length}
              >

                {busy ? (
                  <>
                    <RefreshCw className="spin" size={17} />
                    Processing...
                  </>
                ) : (
                  <>
                    <Upload size={17} />
                    Save & Index Resource
                  </>
                )}

              </button>

            </div>

          </form>

        )}

      </section>


      {/* RESOURCE LIBRARY */}

      <section className="enhanced-card resource-library">

        <div className="resource-library-heading">

          <div>
            <h2>Indexed Resources</h2>

            <p>
              Your available teaching materials and indexed content.
            </p>
          </div>

          <div className="resource-count">
            {resources.length} Resources
          </div>

        </div>


        <div className="resource-search">
          <Search size={19} />

          <input
            type="search"
            placeholder="Search by resource, subject or class..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

        </div>


        {loading ? (

          <div className="enhanced-loading">
            Loading resources...
          </div>

        ) : filteredResources.length === 0 ? (

          <div className="enhanced-empty-state">

            <div>
              <BookOpen size={35} />
            </div>

            <h3>
              {resources.length
                ? "No matching resources"
                : "No learning resources yet"}
            </h3>

            <p>
              {resources.length
                ? "Try searching with another keyword."
                : "Add your first learning resource to build your EduAI knowledge base."}
            </p>

          </div>

        ) : (

          <div className="enhanced-resource-list">

            {filteredResources.map((item) => (

              <article
                className="enhanced-resource-item"
                key={item.id}
              >

                <div className="resource-file-icon">
                  <FileText size={23} />
                </div>

                <div className="resource-item-details">

                  <h3>{item.title}</h3>

                  <p>
                    {item.subject} · {item.className} {item.section}
                  </p>

                  <div className="resource-item-meta">

                    <span>
                      <Layers3 size={13} />
                      {item.chunkCount || 0} chunks
                    </span>

                    <span className="indexed-status">
                      <CheckCircle2 size={13} />
                      Indexed
                    </span>

                  </div>

                </div>

              </article>

            ))}

          </div>

        )}

      </section>

    </main>
  );
}