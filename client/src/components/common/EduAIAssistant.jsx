import { useEffect, useRef, useState } from "react";

import {
  Bot,
  X,
  Send,
  Sparkles,
  FileText,
  HelpCircle,
  ListChecks,
  MessageCircle,
  Paperclip,
  LoaderCircle,
  BookOpen,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/teacher/eduai-assistant.css";

const teacherActions = [
  {
    title: "Generate Notes",
    description: "Notes and explanations.",
    icon: FileText,
    prompt: "Create clear notes on ",
  },
  {
    title: "Generate Questions",
    description: "Questions with answers.",
    icon: HelpCircle,
    prompt: "Create questions with answers on ",
  },
  {
    title: "Summarize Material",
    description: "Summaries and key points.",
    icon: ListChecks,
    prompt: "Summarize the attached file.",
  },
  {
    title: "Ask AI",
    description: "Ask anything.",
    icon: MessageCircle,
    prompt: "",
  },
];

const studentActions = [
  {
    title: "Understand a Concept",
    description: "Get a simple step-by-step explanation.",
    icon: BookOpen,
    prompt: "Explain this concept in simple words: ",
  },
  {
    title: "Summarize My Materials",
    description: "Summarize my uploaded class resources.",
    icon: FileText,
    prompt: "Summarize the important topics from my uploaded class learning materials.",
  },
  {
    title: "Prepare for Exams",
    description: "Get help preparing for examinations.",
    icon: GraduationCapIcon,
    prompt: "Help me prepare for my examination. Give me important topics and explanations based on my class learning materials.",
  },
  {
    title: "Practice Questions",
    description: "Generate questions to test your knowledge.",
    icon: HelpCircle,
    prompt: "Generate practice questions from my class learning materials with answers and explanations.",
  },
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

function GraduationCapIcon(props) {
  return <BookOpen {...props} />;
}

function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () =>
      resolve(reader.result.split(",")[1]);

    reader.onerror = () =>
      reject(new Error("Unable to read the file."));

    reader.readAsDataURL(file);
  });
}

export default function EduAIAssistant({ role = "TEACHER" }) {
  const isTeacher = role.toUpperCase() === "TEACHER";
  const isStudent = role.toUpperCase() === "STUDENT";

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [classes, setClasses] = useState([]);
  const [teachingId, setTeachingId] = useState("");

  const fileRef = useRef(null);
  const inputRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (open && isTeacher) {
      api
        .get("/teacher/classes")
        .then(({ data }) => setClasses(data))
        .catch(() => {});
    }
  }, [open, isTeacher]);

  useEffect(() => {
    endRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [messages, loading, open]);

  function addMessage(sender, text, sources = [], grounded = null) {
    setMessages((previous) => [
      ...previous,
      {
        id: `${Date.now()}-${Math.random()}`,
        sender,
        text,
        sources,
        grounded,
      },
    ]);
  }

  async function pickFile(event) {
    const picked = event.target.files[0];

    event.target.value = "";

    if (!picked) return;

    const mimeType =
      TYPES[picked.name.split(".").pop().toLowerCase()];

    if (!mimeType) {
      setError("Choose a PDF, TXT, PNG, JPG or WEBP file.");
      return;
    }

    if (picked.size > MAX_BYTES) {
      setError("File must be 10 MB or smaller.");
      return;
    }

    try {
      const data = await readAsBase64(picked);

      setFile({
        name: picked.name,
        mimeType,
        data,
      });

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

    addMessage(
      "user",
      file ? `${text}\n📎 ${file.name}` : text
    );

    setLoading(true);

    try {
      let data;

      if (isStudent) {
        // STUDENT RAG CHAT
        const response = await api.post(
          "/student/ai/chat",
          {
            message: text,

            history: messages
              .slice(-8)
              .map(({ sender, text }) => ({
                sender,
                text,
              })),
          }
        );

        data = response.data;

        addMessage(
          "ai",
          data.content,
          data.sources || [],
          data.grounded
        );
      } else if (isTeacher) {
        // EXISTING TEACHER AI FUNCTIONALITY
        const response = teachingId
          ? await api.post(
              "/teacher/ai/generate",
              {
                teachingId,
                topic: text,
                contentType: "qa",
              }
            )
          : await api.post(
              "/teacher/ai/chat",
              {
                message: text,

                history: messages
                  .slice(-8)
                  .map(({ sender, text }) => ({
                    sender,
                    text,
                  })),

                file:
                  file && {
                    mimeType: file.mimeType,
                    data: file.data,
                  },
              }
            );

        data = response.data;

        addMessage(
          "ai",
          data.content,
          data.sources || []
        );

        setFile(null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "AI request failed. Please try again."
      );

      setInput(text);
    } finally {
      setLoading(false);
    }
  }

  function useAction(prompt) {
    setInput(prompt);
    inputRef.current?.focus();
  }

  function clearConversation() {
    setMessages([]);
    setInput("");
    setError("");
    setFile(null);
  }

  return (
    <>
      {/* FLOATING ROBOT LAUNCHER */}

      <button
        className={`eduai-launcher ${
          open ? "launcher-active" : ""
        }`}
        onClick={() => setOpen((value) => !value)}
        aria-label="Open EduAI Assistant"
      >
        {open ? (
          <X size={25} />
        ) : (
          <img
            src="/eduai-robot.png"
            alt=""
            className="eduai-robot"
          />
        )}

        {!open && <span className="eduai-online-dot" />}
      </button>

      {/* CHAT PANEL */}

      {open && (
        <section className="eduai-panel">
          <header className="eduai-header">
            <div className="eduai-header-brand">
              <div className="eduai-avatar">
                <img
                  src="/eduai-robot.png"
                  alt=""
                  className="eduai-robot"
                />
              </div>

              <div>
                <h3>EduAI Assistant</h3>

                <span>
                  <i className="eduai-status-dot" />

                  {isStudent
                    ? "Your personal learning assistant"
                    : "Online · Ready to help"}
                </span>
              </div>
            </div>

            <div className="eduai-header-actions">
              <button
                type="button"
                className="eduai-reset"
                onClick={clearConversation}
                title="Clear conversation"
              >
                Clear
              </button>

              <button
                className="eduai-close"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
              >
                <X size={21} />
              </button>
            </div>
          </header>

          {/* CHAT MESSAGES */}

          <div className="eduai-chat">
            {messages.length === 0 && (
              <div className="eduai-welcome">
                <div className="eduai-welcome-icon">
                  <Sparkles size={27} />
                </div>

                <h2>
                  Hello! 👋
                </h2>

                <p>
                  {isStudent
                    ? "I'm here to help you understand your lessons and prepare for exams."
                    : "What would you like to do today?"}
                </p>

                {isTeacher && (
                  <div className="eduai-actions">
                    {teacherActions.map(
                      ({ title, description, icon: Icon, prompt }) => (
                        <button
                          key={title}
                          className="eduai-action-card"
                          onClick={() => useAction(prompt)}
                        >
                          <span className="eduai-action-icon">
                            <Icon size={19} />
                          </span>

                          <span className="eduai-action-text">
                            <strong>{title}</strong>
                            <small>{description}</small>
                          </span>
                        </button>
                      )
                    )}
                  </div>
                )}

                {isStudent && (
                  <div className="eduai-student-welcome">
                    <h3>What can I help you with?</h3>

                    <div className="eduai-actions">
                      {studentActions.map(
                        ({ title, description, icon: Icon, prompt }) => (
                          <button
                            key={title}
                            className="eduai-action-card"
                            onClick={() => useAction(prompt)}
                          >
                            <span className="eduai-action-icon">
                              <Icon size={19} />
                            </span>

                            <span className="eduai-action-text">
                              <strong>{title}</strong>
                              <small>{description}</small>
                            </span>
                          </button>
                        )
                      )}
                    </div>

                    <div className="eduai-resource-info">
                      <BookOpen size={17} />

                      <span>
                        I can use your assigned class learning materials.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CONVERSATION */}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`eduai-message ${
                  message.sender === "user"
                    ? "user-message"
                    : "assistant-message"
                }`}
              >
                <div className="eduai-message-bubble">
                  <p className="eduai-text">
                    {message.text}
                  </p>

                  {message.sender === "ai" &&
                    message.sources?.length > 0 && (
                      <div className="eduai-sources">
                        <strong>
                          Learning materials used
                        </strong>

                        {message.sources.map((source, index) => (
                          <div key={`${source.title}-${index}`}>
                            <FileText size={14} />

                            <span>
                              {source.title}
                              {source.subject
                                ? ` · ${source.subject}`
                                : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                  {message.sender === "ai" &&
                    isStudent &&
                    message.grounded === false && (
                      <div className="eduai-general-notice">
                        This explanation is based on general knowledge,
                        not your uploaded class resources.
                      </div>
                    )}

                  {message.sender === "ai" && (
                    <button
                      type="button"
                      className="eduai-chip"
                      onClick={() =>
                        navigator.clipboard.writeText(message.text)
                      }
                    >
                      Copy
                    </button>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="eduai-loading">
                <LoaderCircle
                  size={19}
                  className="eduai-spinner"
                />

                <span>
                  EduAI is thinking...
                </span>
              </div>
            )}

            <div className="eduai-error">
              {error}
            </div>

            <div ref={endRef} />
          </div>

          {/* TEACHER RESOURCE SELECTOR */}

          {isTeacher && (
            <div className="eduai-context">
              <label>Learning resource context</label>

              <div className="eduai-select-wrapper">
                <BookOpen size={17} />

                <select
                  value={teachingId}
                  onChange={(event) =>
                    setTeachingId(event.target.value)
                  }
                >
                  <option value="">
                    General chat
                  </option>

                  {classes.map((item) => (
                    <option
                      key={item.assignmentId}
                      value={item.assignmentId}
                    >
                      {item.subject} - {item.className}{" "}
                      {item.section}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* TEACHER FILE ATTACHMENT */}

          {isTeacher && file && (
            <div className="eduai-file">
              <span>📎 {file.name}</span>

              <button
                type="button"
                className="eduai-chip"
                onClick={() => setFile(null)}
              >
                Remove
              </button>
            </div>
          )}

          {/* INPUT */}

          <form
            className="eduai-input-area"
            onSubmit={handleSubmit}
          >
            {isTeacher && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.txt,.png,.jpg,.jpeg,.webp"
                  onChange={pickFile}
                  hidden
                />

                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={loading}
                  aria-label="Attach file"
                >
                  <Paperclip size={19} />
                </button>
              </>
            )}

            <input
              ref={inputRef}
              value={input}
              onChange={(event) =>
                setInput(event.target.value)
              }
              placeholder={
                isStudent
                  ? "Ask your learning question..."
                  : "Ask me anything..."
              }
              disabled={loading}
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              <Send size={19} />
            </button>
          </form>

          <footer className="eduai-footer">
            EduAI · Your intelligent learning companion
          </footer>
        </section>
      )}
    </>
  );
}