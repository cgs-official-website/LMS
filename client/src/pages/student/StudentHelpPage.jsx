import { useEffect, useState } from "react";
import {
  LifeBuoy,
  Plus,
  RefreshCw,
  MessageCircle,
  Send,
  Ticket,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/student/student-help.css";

const INITIAL_FORM = {
  subject: "",
  category: "GENERAL",
  priority: "MEDIUM",
  description: "",
};

export default function StudentHelpPage() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [reply, setReply] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadTickets() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/support/tickets");

      setTickets(response.data.tickets || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load support tickets."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTickets();
  }, []);

  async function createTicket(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await api.post("/support/tickets", form);

      setForm(INITIAL_FORM);
      setShowForm(false);

      setMessage("Your support ticket has been submitted.");

      await loadTickets();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit your support ticket."
      );
    } finally {
      setSaving(false);
    }
  }

  async function openTicket(ticketId) {
    try {
      setError("");

      const response = await api.get(
        `/support/tickets/${ticketId}`
      );

      setSelectedTicket(response.data.ticket);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to open this ticket."
      );
    }
  }

  async function sendReply(event) {
    event.preventDefault();

    if (!selectedTicket || !reply.trim()) return;

    try {
      setSaving(true);
      setError("");

      await api.post(
        `/support/tickets/${selectedTicket.id}/replies`,
        { message: reply }
      );

      setReply("");

      await openTicket(selectedTicket.id);
      await loadTickets();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to send your reply."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="student-help-page">

      <header className="student-help-header">
        <div>
          <span>WE ARE HERE TO HELP</span>
          <h1>Support & Help</h1>
          <p>
            Contact the support team and track your requests.
          </p>
        </div>

        <div className="student-help-header-icon">
          <LifeBuoy size={29} />
        </div>
      </header>

      {error && (
        <div className="student-help-alert error">
          {error}
        </div>
      )}

      {message && (
        <div className="student-help-alert success">
          {message}
        </div>
      )}

      <div className="student-help-actions">
        <div>
          <h2>My Support Requests</h2>
          <p>View your submitted tickets and support replies.</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedTicket(null);
            setShowForm((value) => !value);
          }}
        >
          <Plus size={17} />
          Create Ticket
        </button>
      </div>

      {showForm && (
        <form
          className="student-help-form"
          onSubmit={createTicket}
        >
          <h2>Create a Support Ticket</h2>

          <label>
            Subject

            <input
              required
              maxLength={200}
              value={form.subject}
              onChange={(event) =>
                setForm({
                  ...form,
                  subject: event.target.value,
                })
              }
              placeholder="Enter your issue"
            />
          </label>

          <div className="student-help-form-grid">
            <label>
              Category

              <select
                value={form.category}
                onChange={(event) =>
                  setForm({
                    ...form,
                    category: event.target.value,
                  })
                }
              >
                <option value="GENERAL">General</option>
                <option value="ACCOUNT">Account</option>
                <option value="COURSES">Courses</option>
                <option value="TECHNICAL">Technical Issue</option>
                <option value="PAYMENT">Payment</option>
              </select>
            </label>

            <label>
              Priority

              <select
                value={form.priority}
                onChange={(event) =>
                  setForm({
                    ...form,
                    priority: event.target.value,
                  })
                }
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </label>
          </div>

          <label>
            Description

            <textarea
              required
              maxLength={10000}
              rows={5}
              value={form.description}
              onChange={(event) =>
                setForm({
                  ...form,
                  description: event.target.value,
                })
              }
              placeholder="Explain your issue in detail..."
            />
          </label>

          <div className="student-help-form-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
            >
              <Send size={16} />
              {saving ? "Submitting..." : "Submit Ticket"}
            </button>
          </div>
        </form>
      )}

      <div className="student-help-layout">

        <section className="student-ticket-list">

          {loading ? (
            <div className="student-help-loading">
              <RefreshCw size={22} />
              Loading tickets...
            </div>
          ) : tickets.length === 0 ? (
            <div className="student-help-empty">
              <Ticket size={35} />
              <h3>No support tickets yet</h3>
              <p>
                Create a ticket if you need help with your account
                or learning experience.
              </p>
            </div>
          ) : (
            tickets.map((ticket) => (
              <button
                type="button"
                key={ticket.id}
                className={
                  selectedTicket?.id === ticket.id
                    ? "student-ticket-item active"
                    : "student-ticket-item"
                }
                onClick={() => openTicket(ticket.id)}
              >
                <div>
                  <strong>{ticket.subject}</strong>
                  <span>{ticket.ticketNumber}</span>
                </div>

                <span className="student-ticket-status">
                  {ticket.status?.replace("_", " ")}
                </span>
              </button>
            ))
          )}

        </section>

        <section className="student-ticket-details">

          {selectedTicket ? (
            <>
              <div className="student-ticket-detail-heading">
                <div>
                  <span>{selectedTicket.ticketNumber}</span>
                  <h2>{selectedTicket.subject}</h2>
                </div>

                <span className="student-ticket-status">
                  {selectedTicket.status?.replace("_", " ")}
                </span>
              </div>

              <div className="student-ticket-description">
                <strong>Your request</strong>
                <p>{selectedTicket.description}</p>
              </div>

              <div className="student-ticket-conversation">
                <h3>
                  <MessageCircle size={18} />
                  Conversation
                </h3>

                {(selectedTicket.replies || []).length === 0 ? (
                  <p className="student-ticket-no-replies">
                    No replies yet. The support team will respond here.
                  </p>
                ) : (
                  selectedTicket.replies.map((item) => (
                    <div
                      key={item.id}
                      className="student-ticket-reply"
                    >
                      <strong>
                        {item.author?.name || "Support Team"}
                      </strong>

                      <p>{item.message}</p>

                      <small>
                        {new Date(item.createdAt).toLocaleString("en-IN")}
                      </small>
                    </div>
                  ))
                )}
              </div>

              {selectedTicket.status !== "CLOSED" && (
                <form
                  className="student-ticket-reply-form"
                  onSubmit={sendReply}
                >
                  <textarea
                    rows={3}
                    value={reply}
                    onChange={(event) =>
                      setReply(event.target.value)
                    }
                    placeholder="Write a reply..."
                    required
                  />

                  <button
                    type="submit"
                    disabled={saving || !reply.trim()}
                  >
                    <Send size={16} />
                    Send Reply
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="student-ticket-placeholder">
              <MessageCircle size={38} />
              <h3>Select a support ticket</h3>
              <p>
                Choose one of your requests to view its details
                and replies.
              </p>
            </div>
          )}

        </section>

      </div>

    </main>
  );
}