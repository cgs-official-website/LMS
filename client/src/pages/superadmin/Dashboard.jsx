import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useNotifications } from "../../context/NotificationContext";
import { Stats, Table, money } from "./ui";

const niceDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "–";

const niceDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "–";

export default function Dashboard() {
  const navigate = useNavigate();
  const { notifications, unreadCount, liveTick, markAsRead } = useNotifications();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const res = await api.get("/superadmin/dashboard");
      setData(res.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load dashboard overview.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (liveTick > 0) {
      load({ silent: true });
    }
  }, [liveTick, load]);

  const say = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 5000);
  };

  const handleApproveInstitution = async (inst) => {
    setError("");
    setBusyId(inst.id);
    try {
      await api.patch(`/superadmin/organizations/${inst.id}/approve`);
      say(`${inst.name} has been approved and its admin account is now active.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to approve institution.");
    } finally {
      setBusyId("");
    }
  };

  const handleDeleteInstitution = async (inst) => {
    if (!window.confirm(`Delete pending institution request for "${inst.name}"?`)) return;
    setError("");
    setBusyId(inst.id);
    try {
      await api.delete(`/superadmin/organizations/${inst.id}`);
      say(`${inst.name} request was deleted.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to delete institution request.");
    } finally {
      setBusyId("");
    }
  };

  const summary = data?.summary;
  const pendingInstitutions = (data?.pendingInstitutions || []).map((inst) => {
    const admin = inst.admins?.[0]?.user;
    return {
      id: inst.id,
      name: inst.name,
      type: inst.type || "College",
      code: inst.code,
      email: inst.email || "–",
      adminContact: admin ? `${admin.name} (${admin.email})` : "–",
      plan: inst.subscriptions?.[0]?.plan?.name || "Standard",
      date: niceDate(inst.createdAt),
    };
  });

  const recentUsers = (data?.recentRegistrations?.users || []).map((u) => ({
    id: u.id,
    name: u.name,
    type: u.role,
    date: niceDate(u.createdAt),
  }));
  const recentInstitutions = (data?.recentRegistrations?.institutions || []).map((i) => ({
    id: i.id,
    name: i.name,
    type: i.type || "Organization",
    date: niceDate(i.createdAt),
  }));
  const recentSignups = [...recentInstitutions, ...recentUsers].slice(0, 10);

  const recentTransactions = (data?.recentTransactions || []).map((t) => ({
    id: t.id,
    code: t.transactionCode,
    party: t.institution?.name || t.user?.name || "Platform",
    type: t.type,
    amount: money(t.amount),
    status: t.status,
    date: niceDate(t.createdAt),
  }));

  return (
    <>
      <h1>Dashboard</h1>
      {toast && (
        <div className="card sa-toast-ok" role="status">
          {toast}
        </div>
      )}
      {error && (
        <div className="card" role="alert" style={{ color: "#b91c1c", background: "#fef2f2" }}>
          {error}
        </div>
      )}
      {loading && !data ? (
        <p style={{ color: "#64748b" }}>Loading dashboard statistics...</p>
      ) : (
        <>
          <Stats
            items={[
              ["Organizations", summary?.totalInstitutions ?? 0],
              ["Students", summary?.totalStudents ?? 0],
              ["Instructors", summary?.totalInstructors ?? 0],
              ["Courses", summary?.totalCourses ?? 0],
              ["Active Subscriptions", summary?.activeSubscriptions ?? 0],
              ["Revenue", money(summary?.totalRevenue ?? 0)],
            ]}
          />
          <h3>Pending Institution Requests ({pendingInstitutions.length})</h3>
          <Table
            cols={[
              ["name", "Institution"],
              ["type", "Type"],
              ["code", "Code"],
              ["email", "Official Email"],
              ["adminContact", "Primary Admin"],
              ["plan", "Plan"],
              ["date", "Submitted"],
              ["status", "Status", () => <span className="badge Pending">Pending</span>],
            ]}
            rows={pendingInstitutions}
            actions={(r) => (
              <>
                <button
                  type="button"
                  className="sa-approve"
                  disabled={busyId === r.id}
                  onClick={() => handleApproveInstitution(r)}
                >
                  {busyId === r.id ? "Please wait..." : "Approve"}
                </button>
                <button
                  type="button"
                  className="sa-del"
                  disabled={busyId === r.id}
                  onClick={() => handleDeleteInstitution(r)}
                >
                  Delete
                </button>
              </>
            )}
          />
          <div className="sa-live-head">
            <h3>Live Activity & Notifications ({unreadCount} unread)</h3>
            <button
              type="button"
              className="sa-live-all-btn"
              onClick={() => navigate("/superadmin/notifications")}
            >
              Open Notification History
            </button>
          </div>
          <div className="card sa-live-card">
            {notifications.length ? (
              notifications.slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  className={`sa-live-row${n.isRead ? "" : " unread"}`}
                  onClick={() => {
                    if (!n.isRead) markAsRead(n.id).catch(() => {});
                    if (n.actionUrl) navigate(n.actionUrl);
                  }}
                >
                  <div className="sa-live-row-left">
                    <span className={`nf-dot${n.isRead ? " read" : ""}`} />
                    <div>
                      <b>{n.title}</b>
                      <p>{n.message}</p>
                      <small>
                        {n.actorName || "System"}
                        {n.actorEmail ? ` (${n.actorEmail})` : ""}
                        {n.actorRole ? ` • ${String(n.actorRole).replace(/_/g, " ")}` : ""}
                      </small>
                    </div>
                  </div>
                  <div className="sa-live-row-right">
                    {n.requestStatus && (
                      <span className={`sa-notif-pill p-${String(n.requestStatus).toLowerCase()}`}>
                        {n.requestStatus}
                      </span>
                    )}
                    <time>{niceDateTime(n.createdAt)}</time>
                  </div>
                </div>
              ))
            ) : (
              <p className="sa-live-empty">No recent activity notifications.</p>
            )}
          </div>
          <h3>Recent sign-ups</h3>
          <Table
            cols={[
              ["name", "Name"],
              ["type", "Type"],
              ["date", "Date"],
            ]}
            rows={recentSignups}
          />
          <h3>Recent transactions</h3>
          <Table
            cols={[
              ["code", "Transaction ID"],
              ["party", "User / Institution"],
              ["type", "Type"],
              ["amount", "Amount"],
              ["status", "Status"],
              ["date", "Date"],
            ]}
            rows={recentTransactions}
          />
        </>
      )}
    </>
  );
}
