
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  User,
  X,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/institution-support.css";

const STATUS_OPTIONS = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
];

const formatStatus = (status) =>
  ({
    OPEN: "Open",
    IN_PROGRESS: "In Progress",
    RESOLVED: "Resolved",
    CLOSED: "Closed",
  })[status] || status || "Open";

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getRequesterName = (requester) => {
  if (!requester) return "Unknown user";

  return (
    requester.name ||
    `${requester.firstName || ""} ${requester.lastName || ""}`.trim() ||
    requester.email ||
    "Unknown user"
  );
};

const getRole = (ticket) =>
  String(ticket?.requester?.role || "").toUpperCase();

const getRoleLabel = (ticket) => {
  const role = getRole(ticket);

  if (role === "STUDENT") return "Student";
  if (role === "TEACHER") return "Teacher";

  return role || "User";
};

export default function InstitutionSupport() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [replyMessage, setReplyMessage] = useState("");
  const [escalationNote, setEscalationNote] = useState("");
  const [forwarding, setForwarding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const showToast = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 4000);
  };

  // Load all tickets belonging to this institution.
  const loadTickets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/support/tickets");

      const receivedTickets = response.data?.tickets || [];

      setTickets(receivedTickets);

      // Refresh the selected ticket from the latest result.
      setSelectedTicket((current) => {
        if (!current) return null;

        return (
          receivedTickets.find(
            (ticket) => ticket.id === current.id
          ) || current
        );
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load support tickets."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  // Load complete ticket details and conversation.
  const openTicket = async (ticket) => {
    try {
      setDetailLoading(true);
      setSelectedTicket(ticket);

      const response = await api.get(
        `/support/tickets/${ticket.id}`
      );

      setSelectedTicket(response.data?.ticket || ticket);
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Unable to load ticket details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  // Separate Student and Teacher tickets.
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const role = getRole(ticket);

      const matchesTab =
        activeTab === "ALL" ||
        (activeTab === "STUDENT" && role === "STUDENT") ||
        (activeTab === "TEACHER" && role === "TEACHER");

      const matchesStatus =
        statusFilter === "ALL" ||
        ticket.status === statusFilter;

      const searchText = [
        ticket.ticketNumber,
        ticket.subject,
        ticket.category,
        getRequesterName(ticket.requester),
        ticket.requester?.email,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        search.trim().toLowerCase()
      );

      return matchesTab && matchesStatus && matchesSearch;
    });
  }, [tickets, activeTab, statusFilter, search]);

  const counts = useMemo(() => ({
    all: tickets.length,
    students: tickets.filter(
      (ticket) => getRole(ticket) === "STUDENT"
    ).length,
    teachers: tickets.filter(
      (ticket) => getRole(ticket) === "TEACHER"
    ).length,
    open: tickets.filter(
      (ticket) => ticket.status === "OPEN"
    ).length,
    progress: tickets.filter(
      (ticket) => ticket.status === "IN_PROGRESS"
    ).length,
    resolved: tickets.filter(
      (ticket) =>
        ["RESOLVED", "CLOSED"].includes(ticket.status)
    ).length,
  }), [tickets]);

  // Send an Institution Admin reply.
  const handleReply = async (event) => {
    event.preventDefault();

    if (!selectedTicket || !replyMessage.trim()) return;

    try {
      setSendingReply(true);

      await api.post(
        `/support/tickets/${selectedTicket.id}/replies`,
        { message: replyMessage.trim() }
      );

      setReplyMessage("");

      const response = await api.get(
        `/support/tickets/${selectedTicket.id}`
      );

      setSelectedTicket(response.data?.ticket || null);

      await loadTickets();

      showToast("Reply sent successfully.");
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Unable to send your reply."
      );
    } finally {
      setSendingReply(false);
    }
  };

  // Update ticket status.
  const handleStatusChange = async (status) => {
    if (!selectedTicket || !status) return;

    try {
      setUpdating(true);

      const response = await api.patch(
        `/support/tickets/${selectedTicket.id}/status`,
        { status }
      );

      const updatedTicket = response.data?.ticket;

      if (updatedTicket) {
        setSelectedTicket(updatedTicket);
      }

      await loadTickets();

      showToast("Ticket status updated.");
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Unable to update ticket status."
      );
    } finally {
      setUpdating(false);
    }
  };

  // Update ticket priority.
  const handlePriorityChange = async (priority) => {
    if (!selectedTicket || !priority) return;

    try {
      setUpdating(true);

      const response = await api.patch(
        `/support/tickets/${selectedTicket.id}/priority`,
        { priority }
      );

      const updatedTicket = response.data?.ticket;

      if (updatedTicket) {
        setSelectedTicket(updatedTicket);
      }

      await loadTickets();

      showToast("Ticket priority updated.");
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Unable to update ticket priority."
      );
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="institution-support ia-ticket-page">
      <div className="is-page-header">
        <div>
          <span className="is-eyebrow">
            INSTITUTION ADMINISTRATION
          </span>
          <h1>Support Tickets</h1>
          <p>
            Manage support requests raised by your students
            and teachers.
          </p>
        </div>

        <button
          type="button"
          className="ia-refresh-btn"
          onClick={loadTickets}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {toast && (
        <div className="ia-toast">
          <CheckCircle2 size={17} />
          {toast}
          <button
            type="button"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="ia-error">
          <AlertCircle size={18} />
          {error}
          <button type="button" onClick={loadTickets}>
            Try again
          </button>
        </div>
      )}

      {/* SUMMARY */}
      <div className="ia-summary-grid">
        <div className="ia-summary-card">
          <FileText />
          <div>
            <span>All Tickets</span>
            <strong>{counts.all}</strong>
          </div>
        </div>

        <div className="ia-summary-card">
          <User />
          <div>
            <span>Student Tickets</span>
            <strong>{counts.students}</strong>
          </div>
        </div>

        <div className="ia-summary-card">
          <MessageSquare />
          <div>
            <span>Teacher Tickets</span>
            <strong>{counts.teachers}</strong>
          </div>
        </div>

        <div className="ia-summary-card">
          <Clock />
          <div>
            <span>Open Tickets</span>
            <strong>{counts.open}</strong>
          </div>
        </div>
      </div>

      {/* TICKET INBOX */}
      <section className="ia-ticket-card">
        <div className="ia-ticket-heading">
          <div>
            <h2>Ticket Inbox</h2>
            <p>
              View and respond to student and teacher support requests.
            </p>
          </div>

          <span className="ia-total-count">
            {filteredTickets.length} Tickets
          </span>
        </div>

        {/* TABS */}
        <div className="ia-ticket-tabs">
          <button
            type="button"
            className={activeTab === "ALL" ? "active" : ""}
            onClick={() => setActiveTab("ALL")}
          >
            All Tickets ({counts.all})
          </button>

          <button
            type="button"
            className={activeTab === "STUDENT" ? "active" : ""}
            onClick={() => setActiveTab("STUDENT")}
          >
            Student Tickets ({counts.students})
          </button>

          <button
            type="button"
            className={activeTab === "TEACHER" ? "active" : ""}
            onClick={() => setActiveTab("TEACHER")}
          >
            Teacher Tickets ({counts.teachers})
          </button>
        </div>

        {/* FILTERS */}
        <div className="ia-ticket-toolbar">
          <div className="ia-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search ticket, requester or subject..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
          >
            <option value="ALL">All Status</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {formatStatus(status)}
              </option>
            ))}
          </select>
        </div>

        {/* TICKET LIST */}
        {loading ? (
          <div className="ia-empty">
            Loading support tickets...
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="ia-empty">
            <MessageSquare size={35} />
            <h3>No tickets found</h3>
            <p>
              Tickets raised by students and teachers will
              appear here.
            </p>
          </div>
        ) : (
          <div className="ia-ticket-list">
            {filteredTickets.map((ticket) => (
              <button
                type="button"
                key={ticket.id}
                className={`ia-ticket-row ${
                  selectedTicket?.id === ticket.id ? "selected" : ""
                }`}
                onClick={() => openTicket(ticket)}
              >
                <div className="ia-ticket-icon">
                  <FileText size={20} />
                </div>

                <div className="ia-ticket-info">
                  <div className="ia-ticket-title">
                    <strong>{ticket.subject}</strong>
                    <span
                      className={`ia-status ${String(
                        ticket.status
                      ).toLowerCase()}`}
                    >
                      {formatStatus(ticket.status)}
                    </span>
                  </div>

                  <div className="ia-ticket-meta">
                    <span>{ticket.ticketNumber}</span>
                    <span>{getRequesterName(ticket.requester)}</span>
                    <span>{ticket.category}</span>
                    <span>{formatDate(ticket.createdAt)}</span>
                  </div>
                </div>

                <span
                  className={`ia-role ${
                    getRole(ticket).toLowerCase()
                  }`}
                >
                  {getRoleLabel(ticket)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* TICKET DETAILS */}
      {selectedTicket && (
        <div
          className="ia-detail-overlay"
          onClick={() => setSelectedTicket(null)}
        >
          <section
            className="ia-detail-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ia-detail-header">
              <div>
                <span>SUPPORT TICKET</span>
                <h2>{selectedTicket.subject}</h2>
                <small>{selectedTicket.ticketNumber}</small>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                aria-label="Close ticket details"
              >
                <X size={21} />
              </button>
            </div>

            {detailLoading ? (
              <div className="ia-empty">
                Loading ticket details...
              </div>
            ) : (
              <div className="ia-detail-content">
                <div className="ia-requester-card">
                  <div className="ia-avatar">
                    <User size={21} />
                  </div>
                  <div>
                    <strong>
                      {getRequesterName(selectedTicket.requester)}
                    </strong>
                    <span>
                      {getRoleLabel(selectedTicket)} ·{" "}
                      {selectedTicket.requester?.email || "No email"}
                    </span>
                  </div>
                </div>

                <div className="ia-detail-grid">
                  <div>
                    <span>Category</span>
                    <strong>{selectedTicket.category}</strong>
                  </div>

                  <div>
                    <span>Priority</span>
                    <strong>{selectedTicket.priority}</strong>
                  </div>

                  <div>
                    <span>Status</span>
                    <strong>
                      {formatStatus(selectedTicket.status)}
                    </strong>
                  </div>

                  <div>
                    <span>Created</span>
                    <strong>
                      {formatDate(selectedTicket.createdAt)}
                    </strong>
                  </div>
                </div>

                <div className="ia-description">
                  <h3>Ticket Description</h3>
                  <p>{selectedTicket.description}</p>
                </div>

                {Array.isArray(selectedTicket.attachments) &&
                  selectedTicket.attachments.length > 0 && (
                    <div className="ia-attachments">
                      <h3>Attachments</h3>
                      {selectedTicket.attachments.map((file, index) => (
                        <div key={file.id || index}>
                          <FileText size={16} />
                          {file.name || file.fileName || `Attachment ${index + 1}`}
                          {file.fileUrl && (
                            <a
                              href={file.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              View
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                {/* ADMIN CONTROLS */}
                <div className="ia-admin-controls">
                  <label>
                    Update Status
                    <select
                      value={selectedTicket.status}
                      disabled={updating}
                      onChange={(event) =>
                        handleStatusChange(event.target.value)
                      }
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {formatStatus(status)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Update Priority
                    <select
                      value={selectedTicket.priority}
                      disabled={updating}
                      onChange={(event) =>
                        handlePriorityChange(event.target.value)
                      }
                    >
                      {["LOW", "MEDIUM", "HIGH", "URGENT"].map(
                        (priority) => (
                          <option key={priority} value={priority}>
                            {priority}
                          </option>
                        )
                      )}
                    </select>
                  </label>
                </div>

                {/* CONVERSATION */}
                <div className="ia-conversation">
                  <h3>
                    <MessageSquare size={18} />
                    Conversation
                  </h3>

                  <div className="ia-message original">
                    <strong>
                      {getRequesterName(selectedTicket.requester)}
                    </strong>
                    <small>
                      {formatDate(selectedTicket.createdAt)}
                    </small>
                    <p>{selectedTicket.description}</p>
                  </div>

                  {(selectedTicket.replies || []).map((reply) => (
                    <div
                      className={`ia-message ${
                        reply.authorId === selectedTicket.requesterId
                          ? "requester"
                          : "admin"
                      }`}
                      key={reply.id}
                    >
                      <strong>
                        {getRequesterName(reply.author)}
                      </strong>
                      <small>{formatDate(reply.createdAt)}</small>
                      <p>{reply.message}</p>
                    </div>
                  ))}

                  {selectedTicket.status !== "CLOSED" ? (
                    <form
                      className="ia-reply-form"
                      onSubmit={handleReply}
                    >
                      <textarea
                        rows="3"
                        value={replyMessage}
                        onChange={(event) =>
                          setReplyMessage(event.target.value)
                        }
                        placeholder="Write your reply to the student or teacher..."
                      />

                      <button
                        type="submit"
                        disabled={
                          sendingReply || !replyMessage.trim()
                        }
                      >
                        <Send size={16} />
                        {sendingReply ? "Sending..." : "Send Reply"}
                      </button>
                    </form>
                  ) : (
                    <div className="ia-closed-note">
                      This ticket is closed. Reopen it to continue the conversation.
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
