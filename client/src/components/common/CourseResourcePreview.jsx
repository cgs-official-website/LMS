import { useEffect, useState } from "react";
import { ExternalLink, FileText } from "lucide-react";
import api, { resolveAssetUrl } from "../../services/api";

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i;
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif)(\?|#|$)/i;
const PDF_EXT_RE = /\.pdf(\?|#|$)/i;
const DOC_EXT_RE = /\.(docx?|pptx?|xlsx?|txt|csv|log|json|md)(\?|#|$)/i;

export function getEmbedVideoUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith("/embed/")) return url;
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.replace("/", "");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function isVideoAsset(item) {
  const type = String(item?.fileType || item?.type || "").toLowerCase();
  const url = String(item?.fileUrl || item?.videoUrl || "").toLowerCase();
  return (
    type.includes("video") ||
    type.startsWith("video/") ||
    VIDEO_EXT_RE.test(url) ||
    url.includes("youtube.com") ||
    url.includes("youtu.be") ||
    url.includes("vimeo.com")
  );
}

/**
 * Shared inline resource preview for Videos, PDFs, DOC/DOCX/Office docs, Images,
 * Assessments (instructions + questions), and Quizzes (questions + options + marks).
 */
export default function CourseResourcePreview({ item, theme = "instructor" }) {
  const rawUrl = item?.fileUrl || item?.videoUrl || item?.attachmentUrl || "";
  const url = resolveAssetUrl(rawUrl);
  const type = String(item?.fileType || item?.type || "").toLowerCase();
  const embedUrl = item?.kind === "video" || isVideoAsset(item) ? getEmbedVideoUrl(url) : null;
  const isImage =
    type.startsWith("image/") || IMAGE_EXT_RE.test(url) || url.startsWith("data:image/");
  const isPdf =
    type === "pdf" ||
    type === "application/pdf" ||
    type.includes("pdf") ||
    PDF_EXT_RE.test(url) ||
    url.startsWith("data:application/pdf");
  const isDirectVideo = item?.kind === "video" || isVideoAsset(item);
  const isOfficeOrTextDoc =
    !isPdf &&
    !isDirectVideo &&
    !isImage &&
    (DOC_EXT_RE.test(url) ||
      type.includes("doc") ||
      type.includes("word") ||
      type.includes("ppt") ||
      type.includes("xls") ||
      type.includes("txt") ||
      type.includes("csv") ||
      type.includes("json") ||
      type.includes("log") ||
      type.startsWith("text/"));

  const [docPreview, setDocPreview] = useState(null);
  const [loadingDoc, setLoadingDoc] = useState(false);

  useEffect(() => {
    setDocPreview(null);
    if (!item || !isOfficeOrTextDoc || !rawUrl) return;
    const match = String(rawUrl).match(/\/(course-files|support-files)\/([^/?#]+)/i);
    if (!match) return;

    let active = true;
    setLoadingDoc(true);
    api
      .get(`/public/${match[1]}/${match[2]}/preview`)
      .then((res) => {
        if (active) setDocPreview(res.data || null);
      })
      .catch(() => {
        if (active) {
          setDocPreview({
            kind: "download",
            message: "Unable to render inline document preview. Use Open / Download above.",
          });
        }
      })
      .finally(() => {
        if (active) setLoadingDoc(false);
      });

    return () => {
      active = false;
    };
  }, [item, isOfficeOrTextDoc, rawUrl]);

  if (!item) return null;

  if (item.kind === "assessment" && item.assessment) {
    const a = item.assessment;
    return (
      <div className="crp-box" data-theme={theme}>
        <div className="crp-bar">
          <div>
            <b>Preview Assessment: {a.title}</b>
            <small>
              Max {a.maxMarks ?? a.points ?? 100} marks
              {a.dueDate ? ` · Due ${String(a.dueDate).slice(0, 10)}` : ""}
            </small>
          </div>
          {url && (
            <a href={url} target="_blank" rel="noreferrer" className="crp-link">
              <ExternalLink size={14} /> Open Brief
            </a>
          )}
        </div>
        <div className="crp-body">
          {a.description && (
            <div className="crp-section">
              <strong>Instructions</strong>
              <p>{a.description}</p>
            </div>
          )}
          <div className="crp-section">
            <strong>Questions ({(a.questions || []).length})</strong>
            {(a.questions || []).length ? (
              <ol className="crp-list">
                {a.questions.map((q, idx) => (
                  <li key={q.id || idx}>
                    <div className="crp-qhead">
                      <b>{q.question}</b>
                      <span className="crp-pill">{q.marks ?? 5} marks</span>
                    </div>
                    {q.instructions && <p className="crp-qnote">{q.instructions}</p>}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="crp-muted">No individual questions added (instructions-based assessment).</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (item.kind === "quiz" && item.quiz) {
    const qz = item.quiz;
    const qs = qz.questions || [];
    const computedMarks = qs.reduce((s, qq) => s + (Number(qq.marks) || 1), 0);
    return (
      <div className="crp-box" data-theme={theme}>
        <div className="crp-bar">
          <div>
            <b>Preview Quiz: {qz.title}</b>
            <small>
              {qs.length} questions · {computedMarks || qz.totalMarks || 0} marks ·{" "}
              {qz.durationMinutes || 15} min · Pass {qz.passingPercent || 60}%
            </small>
          </div>
        </div>
        <div className="crp-body">
          {qz.description && (
            <div className="crp-section">
              <strong>Instructions</strong>
              <p>{qz.description}</p>
            </div>
          )}
          {qs.length ? (
            <ol className="crp-list">
              {qs.map((qq, idx) => (
                <li key={qq.id || idx}>
                  <div className="crp-qhead">
                    <b>{qq.question}</b>
                    <span className="crp-pill">
                      {qq.type || "MCQ"} · {qq.marks ?? 1} mark{(qq.marks ?? 1) === 1 ? "" : "s"}
                    </span>
                  </div>
                  {(qq.options || []).length > 0 && (
                    <div className="crp-opts">
                      {qq.options.map((opt, oIdx) => (
                        <span
                          key={`${opt}-${oIdx}`}
                          className={`crp-opt ${qq.correctAnswer === opt ? "correct" : ""}`}
                        >
                          {opt}
                        </span>
                      ))}
                    </div>
                  )}
                  {qq.correctAnswer && (
                    <small className="crp-ans">Correct Answer: {qq.correctAnswer}</small>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="crp-muted">No questions added to this quiz yet.</p>
          )}
        </div>
      </div>
    );
  }

  if (!url) {
    return (
      <div className="crp-box" data-theme={theme}>
        <div className="crp-bar">
          <b>Preview: {item.name}</b>
          <small>{item.fileType || item.kind}</small>
        </div>
        <p className="crp-muted" style={{ padding: 14 }}>
          No file URL is attached to this resource.
        </p>
      </div>
    );
  }

  return (
    <div className="crp-box" data-theme={theme}>
      <div className="crp-bar">
        <div>
          <b>Preview: {item.name}</b>
          <small>{item.subtitle || item.fileType || item.kind}</small>
        </div>
        <a href={url} target="_blank" rel="noreferrer" className="crp-link">
          <ExternalLink size={14} /> Open / Download
        </a>
      </div>

      {embedUrl ? (
        <iframe title={item.name} src={embedUrl} className="crp-frame" allowFullScreen />
      ) : isDirectVideo ? (
        <video controls preload="metadata" src={url} className="crp-video" />
      ) : isImage ? (
        <img src={url} alt={item.name} className="crp-img" />
      ) : isOfficeOrTextDoc ? (
        <div className="crp-doc-wrap">
          {loadingDoc ? (
            <p className="crp-muted" style={{ padding: 18 }}>
              Rendering document preview...
            </p>
          ) : docPreview?.kind === "html" ? (
            <div
              className="crp-doc-html"
              dangerouslySetInnerHTML={{ __html: docPreview.html || "<p>Empty document.</p>" }}
            />
          ) : docPreview?.kind === "text" ? (
            <pre className="crp-doc-text">{docPreview.text || "Empty document."}</pre>
          ) : (
            <div style={{ padding: 18, display: "flex", alignItems: "center", gap: 10 }}>
              <FileText size={18} />
              <span>
                {docPreview?.message || "Click Open / Download above to inspect this document."}
              </span>
            </div>
          )}
        </div>
      ) : isPdf || url.startsWith("http") || url.startsWith("/") || url.startsWith("data:") ? (
        <iframe title={item.name} src={url} className="crp-frame" />
      ) : (
        <p className="crp-muted" style={{ padding: 14 }}>
          Use the Open / Download button above to inspect {item.name}.
        </p>
      )}
    </div>
  );
}
