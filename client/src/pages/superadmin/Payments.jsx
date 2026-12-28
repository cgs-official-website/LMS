import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../services/api";

const TYPES = [
  { value: "INSTITUTION_SUBSCRIPTION", label: "Institution" },
  { value: "INSTRUCTOR_SUBSCRIPTION", label: "Instructor Plan" },
  { value: "COURSE_PURCHASE", label: "Student" },
  { value: "INSTRUCTOR_PAYOUT", label: "Instructor Payout" },
];
const TYPE_LABEL = Object.fromEntries(TYPES.map((t) => [t.value, t.label]));
const METHODS = ["UPI", "CARD", "NETBANKING", "Credit Card", "Debit Card", "Net Banking", "Bank Transfer", "Cash"];
const STATUSES = [
  { value: "SUCCESSFUL", label: "Successful" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];
const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));
const TABS = [
  ["All", "All Payments"],
  ["INSTITUTION_SUBSCRIPTION", "Institution Payments"],
  ["INSTRUCTOR_SUBSCRIPTION", "Instructor Plan Payments"],
  ["COURSE_PURCHASE", "Student/User Payments"],
  ["INSTRUCTOR_PAYOUT", "Instructor Payouts"],
];

const rupees = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const niceDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "–";
const today = () => new Date().toLocaleDateString("en-CA");

function mapPayment(t) {
  return {
    id: t.id,
    transactionCode: t.transactionCode,
    rawType: t.type,
    category: TYPE_LABEL[t.type] || t.type,
    name: t.institution?.name || t.user?.name || "Platform",
    email: t.user?.email || "–",
    item:
      t.course?.title ||
      (t.instructorSubscriptionId
        ? "Instructor Subscription"
        : t.subscriptionId
        ? "Institution Subscription"
        : t.remarks || "Transaction"),
    amount: Number(t.amount || 0),
    method: t.method,
    gatewayName: t.gatewayName || "",
    gatewayRef: t.gatewayRef || "",
    date: (t.paidAt || t.createdAt) ? String(t.paidAt || t.createdAt).slice(0, 10) : "",
    rawStatus: t.status,
    status: STATUS_LABEL[t.status] || t.status,
    remarks: t.remarks || "",
  };
}

function csv(rows) {
  const cell = (x) => {
    let s = String(x ?? "");
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return `"${s.replaceAll('"', '""')}"`;
  };
  const head = ["Transaction ID", "Name", "Email", "Payment Type", "Course/Institution", "Amount (INR)", "Payment Method", "Gateway Ref", "Date", "Status", "Remarks"];
  return [head, ...rows.map((r) => [r.transactionCode, r.name, r.email, r.category, r.item, r.amount, r.method, r.gatewayRef, r.date, r.status, r.remarks])]
    .map((line) => line.map(cell).join(","))
    .join("\n");
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="pm-overlay">
      <div className="pm-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="pm-head">
          <h2>{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PaymentForm({ payment, nextCode, onClose, onSave }) {
  const editing = Boolean(payment);
  const [d, setD] = useState(
    payment
      ? {
          id: payment.id,
          transactionCode: payment.transactionCode,
          type: payment.rawType,
          amount: String(payment.amount),
          method: payment.method,
          gatewayName: payment.gatewayName,
          gatewayRef: payment.gatewayRef,
          status: payment.rawStatus,
          remarks: payment.remarks,
        }
      : {
          transactionCode: nextCode,
          type: "",
          amount: "",
          method: "",
          gatewayName: "",
          gatewayRef: "",
          status: "PENDING",
          remarks: "",
        }
  );
  const [err, setErr] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const f = {};
    if (!d.transactionCode.trim()) f.transactionCode = "Transaction code is required";
    if (!d.type) f.type = "Select a payment type";
    if (!(Number(d.amount) > 0)) f.amount = "Enter an amount greater than 0";
    if (!d.method) f.method = "Select a payment method";
    if (d.status === "SUCCESSFUL" && (!d.gatewayName.trim() || !d.gatewayRef.trim())) {
      f.gatewayRef = "Verified gatewayName and gatewayRef are required for SUCCESSFUL transactions";
    }
    setErr(f);
    if (Object.keys(f).length) return;

    setSaving(true);
    try {
      await onSave({ ...d, amount: Number(d.amount) });
    } catch (ex) {
      setErr({ form: ex.response?.data?.message || ex.message || "Failed to save transaction." });
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? "Edit Payment" : "Record Gateway Payment"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="pm-body">
          {err.form && <span className="pm-err" role="alert" style={{ marginBottom: 12 }}>{err.form}</span>}
          <div className="pm-form">
            <label htmlFor="pm-code">
              Transaction ID *
              <input id="pm-code" readOnly={editing} value={d.transactionCode} onChange={set("transactionCode")} />
              {err.transactionCode && <span className="pm-err">{err.transactionCode}</span>}
            </label>
            <label htmlFor="pm-type">
              Payment Type *
              <select id="pm-type" value={d.type} onChange={set("type")}>
                <option value="">Select</option>
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
              {err.type && <span className="pm-err">{err.type}</span>}
            </label>
            <label htmlFor="pm-amount">
              Amount (₹) *
              <input id="pm-amount" type="number" min="1" step="0.01" value={d.amount} onChange={set("amount")} />
              {err.amount && <span className="pm-err">{err.amount}</span>}
            </label>
            <label htmlFor="pm-method">
              Payment Method *
              <select id="pm-method" value={d.method} onChange={set("method")}>
                <option value="">Select</option>
                {METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              {err.method && <span className="pm-err">{err.method}</span>}
            </label>
            <label htmlFor="pm-gw">
              Payment Gateway
              <input id="pm-gw" placeholder="e.g. Razorpay / Stripe" value={d.gatewayName} onChange={set("gatewayName")} />
            </label>
            <label htmlFor="pm-ref">
              Gateway Reference
              <input id="pm-ref" placeholder="Gateway txn ref" value={d.gatewayRef} onChange={set("gatewayRef")} />
              {err.gatewayRef && <span className="pm-err">{err.gatewayRef}</span>}
            </label>
            <label htmlFor="pm-status">
              Status *
              <select id="pm-status" value={d.status} onChange={set("status")}>
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
            <label className="wide" htmlFor="pm-remarks">
              Remarks
              <textarea id="pm-remarks" rows="3" value={d.remarks} onChange={set("remarks")} />
            </label>
          </div>
        </div>
        <div className="pm-modal-foot">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="pm-primary" disabled={saving}>{saving ? "Saving..." : editing ? "Save Changes" : "Record Payment"}</button>
        </div>
      </form>
    </Modal>
  );
}

function Details({ p, onClose, onEdit }) {
  const rows = [
    ["Transaction ID", p.transactionCode],
    ["Payment Type", p.category],
    ["Name", p.name],
    ["Email", p.email],
    ["Course / Institution", p.item],
    ["Amount", rupees(p.amount)],
    ["Payment Method", p.method],
    ["Gateway Ref", p.gatewayRef || "–"],
    ["Date", niceDate(p.date)],
  ];
  return (
    <Modal title="Payment Details" onClose={onClose}>
      <div className="pm-body">
        <dl className="pm-details">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div>
            <dt>Status</dt>
            <dd><span className={`pm-badge ${p.status}`}>{p.status}</span></dd>
          </div>
          <div className="wide">
            <dt>Remarks</dt>
            <dd>{p.remarks || "–"}</dd>
          </div>
        </dl>
      </div>
      <div className="pm-modal-foot">
        <button onClick={onClose}>Close</button>
        <button className="pm-primary" onClick={onEdit}>Edit</button>
      </div>
    </Modal>
  );
}

const EMPTY = { q: "", status: "", from: "", to: "" };

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("All");
  const [f, setF] = useState(EMPTY);
  const [modal, setModal] = useState(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/superadmin/payments", { params: { limit: 100 } });
      setPayments((res.data?.data || []).map(mapPayment));
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load payments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const sum = (list) => list.reduce((t, p) => t + p.amount, 0);
  const cards = useMemo(() => {
    const by = (fn) => payments.filter(fn);
    const card = (label, list, cls = "") => ({ label, count: list.length, amount: sum(list), cls });
    return [
      card("Total Payments", payments),
      card("Institution Payments", by((p) => p.rawType === "INSTITUTION_SUBSCRIPTION")),
      card("Student Payments", by((p) => p.rawType === "COURSE_PURCHASE")),
      card("Instructor Payments", by((p) => p.rawType === "INSTRUCTOR_PAYOUT")),
      card("Successful", by((p) => p.rawStatus === "SUCCESSFUL"), "ok"),
      card("Pending", by((p) => p.rawStatus === "PENDING"), "wait"),
      card("Failed", by((p) => p.rawStatus === "FAILED"), "bad"),
    ];
  }, [payments]);

  const shown = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return payments.filter(
      (p) =>
        (tab === "All" || p.rawType === tab) &&
        (!f.status || p.status === f.status) &&
        (!f.from || p.date >= f.from) &&
        (!f.to || p.date <= f.to) &&
        (!q || `${p.transactionCode} ${p.name} ${p.email} ${p.item}`.toLowerCase().includes(q))
    );
  }, [payments, tab, f]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const nextCode = `TXN-${1001 + payments.length}`;

  const save = async (d) => {
    if (d.id) {
      await api.put(`/superadmin/payments/${d.id}`, {
        type: d.type,
        amount: d.amount,
        method: d.method,
        gatewayName: d.gatewayName,
        gatewayRef: d.gatewayRef,
        status: d.status,
        remarks: d.remarks,
      });
    } else {
      await api.post("/superadmin/payments", d);
    }
    setModal(null);
    await loadPayments();
  };

  const exportCsv = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv(shown)], { type: "text/csv" }));
    a.download = `payments-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="pm">
      <div className="pm-top">
        <div>
          <h1>Payment Management</h1>
          <p className="pm-sub">Track institution, student and instructor transactions from PostgreSQL.</p>
        </div>
        <button className="pm-primary" onClick={() => setModal({ type: "add" })}>+ Add Payment</button>
      </div>

      {error && (
        <div className="pm-panel" role="alert" style={{ padding: 14, marginBottom: 16, color: "#b91c1c", background: "#fef2f2" }}>
          {error}
        </div>
      )}

      <div className="pm-cards">
        {cards.map((c) => (
          <div key={c.label} className={`pm-card ${c.cls}`}>
            <span>{c.label}</span>
            <b>{rupees(c.amount)}</b>
            <small>{c.count} transaction{c.count === 1 ? "" : "s"}</small>
          </div>
        ))}
      </div>

      <div className="pm-tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={`pm-tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
            {label}
            <em>{key === "All" ? payments.length : payments.filter((p) => p.rawType === key).length}</em>
          </button>
        ))}
      </div>

      <div className="pm-panel">
        <div className="pm-filters">
          <label className="pm-search">Search<input placeholder="Transaction ID, name, email or course..." value={f.q} onChange={set("q")} /></label>
          <label>Status<select value={f.status} onChange={set("status")}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s.value}>{s.label}</option>)}</select></label>
          <label>From<input type="date" value={f.from} max={f.to || undefined} onChange={set("from")} /></label>
          <label>To<input type="date" value={f.to} min={f.from || undefined} onChange={set("to")} /></label>
          <button onClick={() => setF(EMPTY)}>Clear</button>
          <button onClick={exportCsv} disabled={!shown.length}>Export CSV</button>
        </div>

        <div className="pm-scroll">
          {loading && !payments.length ? (
            <div className="pm-empty">Loading payment transactions...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  {["Transaction ID", "User / Institution", "Payment Type", "Amount", "Payment Method", "Date", "Status", "Actions"].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.id}>
                    <td><b>{p.transactionCode}</b></td>
                    <td>{p.name}<small>{p.item}</small></td>
                    <td><span className="pm-type">{p.category}</span></td>
                    <td><b>{rupees(p.amount)}</b></td>
                    <td>{p.method}</td>
                    <td>{niceDate(p.date)}</td>
                    <td><span className={`pm-badge ${p.status}`}>{p.status}</span></td>
                    <td className="pm-actions">
                      <button onClick={() => setModal({ type: "view", payment: p })}>View</button>
                      <button onClick={() => setModal({ type: "edit", payment: p })}>Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && !shown.length && <div className="pm-empty">No payments match your filters.</div>}
        </div>
        <div className="pm-foot">Showing {shown.length} of {payments.length} payments</div>
      </div>

      {modal?.type === "view" && <Details p={modal.payment} onClose={() => setModal(null)} onEdit={() => setModal({ type: "edit", payment: modal.payment })} />}
      {(modal?.type === "add" || modal?.type === "edit") && (
        <PaymentForm key={modal.payment?.id || "new"} payment={modal.payment} nextCode={nextCode} onClose={() => setModal(null)} onSave={save} />
      )}
    </div>
  );
}
