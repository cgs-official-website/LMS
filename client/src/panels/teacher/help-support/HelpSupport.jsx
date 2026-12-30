import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LifeBuoy,
  Plus,
  Search,
  MessageCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  ArrowLeft,
  Paperclip,
  X,
  RefreshCw,
  Ticket,
  ChevronRight,
  Headphones,
  FileQuestion,
} from "lucide-react";

import api from "../../../services/api";
import "../../../styles/help-support.css";

const CATEGORIES = [
  "Technical Issue",
  "Course Management",
  "Live Classes",
  "Assessments",
  "Student Management",
  "Account & Profile",
  "Other",
];

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const STATUS_LABELS = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const formatDate = (date) =>
  new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const getAuthorName = (author) => {
  if (!author) return "User";

  return (
    author.name ||
    `${author.firstName || ""} ${author.lastName || ""}`.trim() ||
    "User"
  );
};

function HelpSupport() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    subject: "",
    category: "Technical Issue",
    priority: "MEDIUM",
    description: "",
  });

  const [replyMessage, setReplyMessage] = useState("");

  // Fetch teacher tickets.
  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/support/tickets");

      const fetchedTickets = response.data.tickets || [];

      setTickets(fetchedTickets);

      return fetchedTickets;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load support tickets."
      );

      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // Fetch individual ticket.
  const openTicket = async (ticketId) => {
    try {
      setError("");

      const response = await api.get(
        `/support/tickets/${ticketId}`
      );

      setSelectedTicket(response.data.ticket);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load ticket details."
      );
    }
  };

  // Create ticket.
  const handleCreateTicket = async (e) => {
    e.preventDefault();

    if (!form.subject.trim() || !form.description.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await api.post("/support/tickets", {
        subject: form.subject.trim(),
        category: form.category,
        priority: form.priority,
        description: form.description.trim(),
      });

      const newTicket = response.data.ticket;

      setTickets((prev) => [newTicket, ...prev]);

      setForm({
        subject: "",
        category: "Technical Issue",
        priority: "MEDIUM",
        description: "",
      });

      setShowCreateForm(false);
      setSelectedTicket(newTicket);

      setSuccess("Your support ticket was submitted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create your support ticket."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Send reply.
  const handleSendReply = async (e) => {
    e.preventDefault();

    if (!replyMessage.trim() || !selectedTicket) return;

    try {
      setSendingReply(true);
      setError("");

      await api.post(
        `/support/tickets/${selectedTicket.id}/replies`,
        {
          message: replyMessage.trim(),
        }
      );

      setReplyMessage("");

      await openTicket(selectedTicket.id);
      await fetchTickets();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send your reply."
      );
    } finally {
      setSendingReply(false);
    }
  };

  // Statistics.
  const statistics = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "OPEN").length,
      progress: tickets.filter(
        (t) => t.status === "IN_PROGRESS"
      ).length,
      resolved: tickets.filter(
        (t) => t.status === "RESOLVED"
      ).length,
    };
  }, [tickets]);

  // Search and filter.
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesSearch =
        ticket.subject.toLowerCase().includes(search.toLowerCase()) ||
        ticket.ticketNumber.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || ticket.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tickets, search, statusFilter]);

  const closeTicketDetails = () => {
    setSelectedTicket(null);
    setError("");
  };

  return (
    <div className="help-support-page">

      {/* Header */}
      <div className="hs-header">
        <div>
          <div className="hs-heading-icon">
            <LifeBuoy size={24} />
          </div>

          <div>
            <h1>Help & Support</h1>
            <p>
              Get assistance with your teaching activities and
              platform-related issues.
            </p>
          </div>
        </div>

        {!selectedTicket && (
          <button
            className="hs-primary-btn"
            onClick={() => {
              setShowCreateForm(true);
              setError("");
              setSuccess("");
            }}
          >
            <Plus size={18} />
            Create Ticket
          </button>
        )}
      </div>

      {/* Messages */}
      {error && (
        <div className="hs-alert hs-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="hs-alert hs-success">
          <CheckCircle2 size={18} />
          <span>{success}</span>
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Ticket Details */}
      {selectedTicket ? (
        <div className="hs-detail-view">

          <button
            className="hs-back-btn"
            onClick={closeTicketDetails}
          >
            <ArrowLeft size={17} />
            Back to My Tickets
          </button>

          <div className="hs-detail-card">
            <div className="hs-detail-header">
              <div>
                <span className="hs-ticket-number">
                  {selectedTicket.ticketNumber}
                </span>

                <h2>{selectedTicket.subject}</h2>

                <p>
                  Submitted on {formatDate(selectedTicket.createdAt)}
                </p>
              </div>

              <div className="hs-detail-badges">
                <span className={`hs-status ${selectedTicket.status}`}>
                  {STATUS_LABELS[selectedTicket.status]}
                </span>

                <span
                  className={`hs-priority ${selectedTicket.priority}`}
                >
                  {selectedTicket.priority}
                </span>
              </div>
            </div>

            <div className="hs-ticket-information">
              <div>
                <span>Category</span>
                <strong>{selectedTicket.category}</strong>
              </div>

              <div>
                <span>Priority</span>
                <strong>{selectedTicket.priority}</strong>
              </div>

              <div>
                <span>Last Updated</span>
                <strong>
                  {formatDate(selectedTicket.updatedAt)}
                </strong>
              </div>
            </div>

            <div className="hs-description">
              <h3>Issue Description</h3>
              <p>{selectedTicket.description}</p>
            </div>

            {/* Conversation */}
            <div className="hs-conversation">
              <div className="hs-section-heading">
                <MessageCircle size={19} />
                <h3>Conversation</h3>
              </div>

              {selectedTicket.replies?.length > 0 ? (
                <div className="hs-messages">
                  {selectedTicket.replies.map((reply) => {
                    const isSupport =
                      ["SUPPORT_ADMIN", "SUPER_ADMIN"].includes(
                        reply.author?.role
                      );

                    return (
                      <div
                        key={reply.id}
                        className={`hs-message ${
                          isSupport ? "support-message" : "teacher-message"
                        }`}
                      >
                        <div className="hs-message-meta">
                          <strong>
                            {getAuthorName(reply.author)}
                          </strong>

                          <span>
                            {isSupport
                              ? "Support Team"
                              : "You"}
                          </span>

                          <time>{formatDate(reply.createdAt)}</time>
                        </div>

                        <p>{reply.message}</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="hs-empty-conversation">
                  <MessageCircle size={28} />
                  <p>No replies yet.</p>
                  <span>
                    Our support team will respond to your ticket.
                  </span>
                </div>
              )}

              {/* Reply form */}
              {selectedTicket.status !== "CLOSED" && (
                <form
                  className="hs-reply-form"
                  onSubmit={handleSendReply}
                >
                  <textarea
                    placeholder="Write your message..."
                    value={replyMessage}
                    onChange={(e) =>
                      setReplyMessage(e.target.value)
                    }
                    rows={3}
                  />

                  <button
                    type="submit"
                    className="hs-primary-btn"
                    disabled={sendingReply || !replyMessage.trim()}
                  >
                    <Send size={16} />
                    {sendingReply ? "Sending..." : "Send Reply"}
                  </button>
                </form>
              )}

              {selectedTicket.status === "CLOSED" && (
                <div className="hs-closed-notice">
                  This ticket is closed. New replies are not allowed.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Statistics */}
          <div className="hs-stat-grid">

            <div className="hs-stat-card">
              <div className="hs-stat-icon purple">
                <Ticket size={21} />
              </div>

              <div>
                <span>Total Tickets</span>
                <strong>{statistics.total}</strong>
              </div>
            </div>

            <div className="hs-stat-card">
              <div className="hs-stat-icon orange">
                <Clock size={21} />
              </div>

              <div>
                <span>Open</span>
                <strong>{statistics.open}</strong>
              </div>
            </div>

            <div className="hs-stat-card">
              <div className="hs-stat-icon blue">
                <RefreshCw size={21} />
              </div>

              <div>
                <span>In Progress</span>
                <strong>{statistics.progress}</strong>
              </div>
            </div>

            <div className="hs-stat-card">
              <div className="hs-stat-icon green">
                <CheckCircle2 size={21} />
              </div>

              <div>
                <span>Resolved</span>
                <strong>{statistics.resolved}</strong>
              </div>
            </div>

          </div>

          {/* Support Information */}
          <div className="hs-info-banner">
            <div className="hs-info-icon">
              <Headphones size={25} />
            </div>

            <div>
              <h3>We're here to help!</h3>
              <p>
                Facing an issue with courses, assessments, live classes
                or other teaching activities? Submit a ticket and our
                support team will assist you.
              </p>
            </div>
          </div>

          {/* Ticket List */}
          <div className="hs-ticket-section">

            <div className="hs-ticket-section-header">
              <div>
                <h2>My Support Tickets</h2>
                <p>Track and manage your support requests.</p>
              </div>

              <button
                className="hs-refresh-btn"
                onClick={fetchTickets}
                disabled={loading}
                title="Refresh tickets"
              >
                <RefreshCw size={17} />
              </button>
            </div>

            <div className="hs-toolbar">
              <div className="hs-search">
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search ticket number or subject..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Status</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            {loading ? (
              <div className="hs-loading">
                <RefreshCw size={25} className="hs-spinner" />
                <p>Loading your tickets...</p>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="hs-empty">
                <div className="hs-empty-icon">
                  <FileQuestion size={34} />
                </div>

                <h3>No support tickets found</h3>

                <p>
                  {tickets.length === 0
                    ? "You haven't submitted any support tickets yet."
                    : "Try changing your search or status filter."}
                </p>

                {tickets.length === 0 && (
                  <button
                    className="hs-primary-btn"
                    onClick={() => setShowCreateForm(true)}
                  >
                    <Plus size={17} />
                    Create Your First Ticket
                  </button>
                )}
              </div>
            ) : (
              <div className="hs-ticket-list">
                {filteredTickets.map((ticket) => (
                  <button
                    key={ticket.id}
                    className="hs-ticket-row"
                    onClick={() => openTicket(ticket.id)}
                  >
                    <div className="hs-ticket-main">
                      <div className="hs-ticket-icon">
                        <MessageCircle size={20} />
                      </div>

                      <div className="hs-ticket-content">
                        <div className="hs-ticket-title">
                          <strong>{ticket.subject}</strong>

                          <span className={`hs-status ${ticket.status}`}>
                            {STATUS_LABELS[ticket.status]}
                          </span>
                        </div>

                        <div className="hs-ticket-meta">
                          <span>{ticket.ticketNumber}</span>
                          <span>{ticket.category}</span>
                          <span>{formatDate(ticket.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="hs-ticket-end">
                      <span
                        className={`hs-priority ${ticket.priority}`}
                      >
                        {ticket.priority}
                      </span>

                      <span className="hs-reply-count">
                        <MessageCircle size={15} />
                        {ticket.replies?.length || 0}
                      </span>

                      <ChevronRight size={19} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Create Ticket Modal */}
      {showCreateForm && (
        <div
          className="hs-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowCreateForm(false);
            }
          }}
        >
          <div className="hs-modal">

            <div className="hs-modal-header">
              <div>
                <h2>Create Support Ticket</h2>
                <p>Describe your issue so our team can help.</p>
              </div>

              <button
                className="hs-close-btn"
                onClick={() => setShowCreateForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="hs-create-form"
              onSubmit={handleCreateTicket}
            >
              <label>
                Subject <span>*</span>

                <input
                  type="text"
                  placeholder="Enter a short issue title"
                  value={form.subject}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      subject: e.target.value,
                    })
                  }
                  maxLength={200}
                  required
                />
              </label>

              <div className="hs-form-row">
                <label>
                  Category <span>*</span>

                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value,
                      })
                    }
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Priority

                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        priority: e.target.value,
                      })
                    }
                  >
                    {PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Description <span>*</span>

                <textarea
                  rows={6}
                  placeholder="Explain your issue in detail..."
                  value={form.description}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description: e.target.value,
                    })
                  }
                  maxLength={10000}
                  required
                />

                <small>
                  {form.description.length}/10000 characters
                </small>
              </label>

              <div className="hs-form-note">
                <Paperclip size={16} />
                File attachments will be supported when the upload
                integration is implemented.
              </div>

              <div className="hs-modal-actions">
                <button
                  type="button"
                  className="hs-secondary-btn"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hs-primary-btn"
                  disabled={submitting}
                >
                  <Send size={16} />
                  {submitting ? "Submitting..." : "Submit Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default HelpSupport;