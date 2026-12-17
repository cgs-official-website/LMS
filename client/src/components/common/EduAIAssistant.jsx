import { useEffect, useRef, useState } from "react";
import { Bot, X, Send, Sparkles, FileText, HelpCircle, ListChecks, MessageCircle, Paperclip, LoaderCircle } from "lucide-react";
import api from "../../services/api";
import "../../styles/teacher/eduai-assistant.css";

const actions = [
  { title: "Generate Notes", description: "Notes and explanations.", icon: FileText, prompt: "Create clear notes on " },
  { title: "Generate Questions", description: "Questions with answers.", icon: HelpCircle, prompt: "Create questions with answers on " },
  { title: "Summarize Material", description: "Summaries and key points.", icon: ListChecks, prompt: "Summarize the attached file." },
  { title: "Ask AI", description: "Ask anything.", icon: MessageCircle, prompt: "" },
];

const TYPES = {
  pdf: "application/pdf",
  txt: "text/plain",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};
const MAX_BYTES = 10 * 1024 * 1024;

function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(new Error("Unable to read the file."));
    reader.readAsDataURL(file);
  });
}

export default function EduAIAssistant({ role = "TEACHER" }) {
  const isTeacher = role.toUpperCase() === "TEACHER";

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [classes, setClasses] = useState([]);
const [teachingId, setTeachingId] = useState("");

useEffect(() => {
  if (open && isTeacher) {
    api.get("/teacher/classes").then(({ data }) => setClasses(data)).catch(() => {});
  }
}, [open, isTeacher]);

  const fileRef = useRef(null);
  const inputRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, loading, open]);

  function addMessage(sender, text) {
    setMessages((previous) => [...previous, { id: `${Date.now()}-${Math.random()}`, sender, text }]);
  }

  async function pickFile(event) {
    const picked = event.target.files[0];
    event.target.value = "";
    if (!picked) return;

    const mimeType = TYPES[picked.name.split(".").pop().toLowerCase()];
    if (!mimeType) return setError("Choose a PDF, TXT, PNG, JPG or WEBP file.");
    if (picked.size > MAX_BYTES) return setError("File must be 10 MB or smaller.");

    try {
      const data = await readAsBase64(picked);
      setFile({ name: picked.name, mimeType, data });
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setError("");
    setInput("");
    addMessage("user", file ? `${text}\n📎 ${file.name}` : text);

    if (!isTeacher) {
      addMessage("ai", "Student learning assistance will be added in the next stage.");
      return;
    }

    setLoading(true);
    try {
      const { data } = teachingId
  ? await api.post("/teacher/ai/generate", { teachingId, topic: text, contentType: "qa" })
  : await api.post("/teacher/ai/chat", {
      message: text,
      history: messages.map(({ sender, text }) => ({ sender, text })),
      file: file && { mimeType: file.mimeType, data: file.data },
    });
      addMessage("ai", data.content);
    } catch (err) {
      setError(err.response?.data?.message || "AI request failed. Please try again.");
      setInput(text);
    } finally {
      setLoading(false);
    }
  }

  function useAction(prompt) {
    setInput(prompt);
    inputRef.current?.focus();
  }

  return (
    <>
      <button
        className={`eduai-launcher ${open ? "launcher-active" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label="Open EduAI Assistant"
      >
        {open ? <X size={25} /> : <img src="/eduai-robot.png" alt="" className="eduai-robot" />}
        {!open && <span className="eduai-online-dot" />}
      </button>

      {open && (
        <section className="eduai-panel">
          <header className="eduai-header">
            <div className="eduai-header-brand">
              <div className="eduai-avatar"><img src="/eduai-robot.png" alt="" className="eduai-robot" /></div>
              <div>
                <h3>EduAI Assistant</h3>
                <span><i className="eduai-status-dot" />Online · Ready to help</span>
              </div>
            </div>
            <button className="eduai-close" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X size={21} />
            </button>
          </header>

          <div className="eduai-chat">
            {messages.length === 0 && (
              <div className="eduai-welcome">
                <div className="eduai-welcome-icon"><Sparkles size={27} /></div>
                <h2>Hello! 👋</h2>
                <p>What would you like to do today?</p>
                {isTeacher && (
                  <div className="eduai-actions">
                    {actions.map(({ title, description, icon: Icon, prompt }) => (
                      <button key={title} className="eduai-action-card" onClick={() => useAction(prompt)}>
                        <span className="eduai-action-icon"><Icon size={19} /></span>
                        <span className="eduai-action-text">
                          <strong>{title}</strong>
                          <small>{description}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`eduai-message ${message.sender === "user" ? "user-message" : "assistant-message"}`}
              >
                <div className="eduai-message-bubble">
                  <p className="eduai-text">{message.text}</p>
                  {message.sender === "ai" && (
                    <button type="button" className="eduai-chip" onClick={() => navigator.clipboard.writeText(message.text)}>
                      Copy
                    </button>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="eduai-loading">
                <LoaderCircle size={19} className="eduai-spinner" />
                <span>EduAI is thinking...</span>
              </div>
            )}
            <div className="eduai-error">{error}</div>
            <div ref={endRef} />
          </div>

          {file && (
            <div className="eduai-file">
              <span>📎 {file.name}</span>
              <button type="button" className="eduai-chip" onClick={() => setFile(null)}>Remove</button>
            </div>
          )}

          {isTeacher && (
  <select value={teachingId} onChange={(e) => setTeachingId(e.target.value)}>
    <option value="">General chat</option>
    {classes.map((c) => (
      <option key={c.assignmentId} value={c.assignmentId}>
        Use resources: {c.subject} - {c.className} {c.section}
      </option>
    ))}
  </select>
)}

          <form className="eduai-input-area" onSubmit={handleSubmit}>
            {isTeacher && (
              <>
                <input ref={fileRef} type="file" accept=".pdf,.txt,.png,.jpg,.jpeg,.webp" onChange={pickFile} hidden />
                <button type="button" onClick={() => fileRef.current.click()} disabled={loading} aria-label="Attach file">
                  <Paperclip size={19} />
                </button>
              </>
            )}
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask me anything..."
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Send message">
              <Send size={19} />
            </button>
          </form>

          <footer className="eduai-footer">EduAI · Your intelligent learning companion</footer>
        </section>
      )}
    </>
  );
}
