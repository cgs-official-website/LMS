import { useEffect, useMemo, useState } from "react";

const CATEGORIES = ["Institution", "Student", "Instructor"];
const METHODS = ["UPI", "Credit Card", "Debit Card", "Net Banking", "Bank Transfer", "Cash"];
const STATUSES = ["Successful", "Pending", "Failed"];
const TABS = [["All", "All Payments"], ["Institution", "Institution Payments"], ["Student", "Student/User Payments"], ["Instructor", "Instructor Payments"]];

const rupees = (n) => "₹" + Number(n).toLocaleString("en-IN");
const niceDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const today = () => new Date().toLocaleDateString("en-CA");

// Dummy data: [id, category, name, email, course/institution, amount, method, date, status, remarks]
const DUMMY = [
  ["TXN-1001", "Institution", "Green Valley College", "accounts@greenvalley.edu", "Pro Plan (Annual)", 149990, "Bank Transfer", "2026-12-14", "Successful", "Annual subscription"],
  ["TXN-1002", "Student", "Rahul S", "rahul@greenvalley.edu", "Business Studies", 4500, "UPI", "2026-12-13", "Successful", ""],
  ["TXN-1003", "Instructor", "John Smith", "john@example.com", "React: The Complete Guide", 32000, "Bank Transfer", "2026-12-12", "Successful", "November payout"],
  ["TXN-1004", "Student", "Ananya G", "ananya@example.com", "Python for Beginners", 1999, "Credit Card", "2026-12-12", "Pending", "Awaiting bank confirmation"],
  ["TXN-1005", "Institution", "Sunrise Engineering College", "finance@sunrise.edu", "Starter Plan (Quarterly)", 39990, "Net Banking", "2026-12-10", "Pending", ""],
  ["TXN-1006", "Student", "Karthik V", "karthik@sunrise.edu", "Data Structures", 5200, "Debit Card", "2026-12-09", "Failed", "Card declined"],
  ["TXN-1007", "Instructor", "Emily Johnson", "emily@example.com", "Python for Beginners", 27500, "Bank Transfer", "2026-12-08", "Successful", "November payout"],
  ["TXN-1008", "Institution", "Hill View Medical College", "bursar@hillview.edu", "Enterprise Plan", 299990, "Bank Transfer", "2026-12-05", "Successful", ""],
  ["TXN-1009", "Student", "Deepa K", "deepa@example.com", "Digital Marketing Mastery", 2499, "UPI", "2026-12-04", "Successful", ""],
  ["TXN-1010", "Instructor", "Sarah Williams", "sarah@example.com", "Digital Marketing Mastery", 18400, "Bank Transfer", "2026-11-30", "Pending", "Processing payout"],
  ["TXN-1011", "Student", "Imran Khan", "imran@sunrise.edu", "Thermodynamics", 4800, "UPI", "2026-11-28", "Failed", "Payment timed out"],
  ["TXN-1012", "Institution", "Green Valley College", "accounts@greenvalley.edu", "Extra storage add-on", 9990, "Credit Card", "2026-11-22", "Successful", ""],
  ["TXN-1013", "Student", "Divya M", "divya@greenvalley.edu", "Marketing Basics", 3900, "Net Banking", "2026-11-18", "Successful", ""],
  ["TXN-1014", "Instructor", "Meena Raj", "meena@sunrise.edu", "Data Structures", 21000, "Bank Transfer", "2026-11-15", "Failed", "Account details rejected"],
].map(([id, category, name, email, item, amount, method, date, status, remarks]) => ({ id, category, name, email, item, amount, method, date, status, remarks }));

function csv(rows) {
  const cell = (x) => { let s = String(x ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replaceAll('"', '""')}"`; }; // blocks spreadsheet formula injection
  const head = ["Transaction ID", "Name", "Email", "Payment Type", "Course/Institution", "Amount (INR)", "Payment Method", "Date", "Status", "Remarks"];
  return [head, ...rows.map((r) => [r.id, r.name, r.email, r.category, r.item, r.amount, r.method, r.date, r.status, r.remarks])]
    .map((line) => line.map(cell).join(",")).join("\n");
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
        <div className="pm-head"><h2>{title}</h2><button type="button" aria-label="Close" onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  );
}

function PaymentForm({ payment, existingIds, nextId, onClose, onSave }) {
  const editing = Boolean(payment);
  const [d, setD] = useState(payment || { id: nextId, category: "", name: "", email: "", item: "", amount: "", method: "", date: today(), status: "Pending", remarks: "" });
  const [err, setErr] = useState({});
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const f = {}, id = d.id.trim();
    if (!id) f.id = "Transaction ID is required";
    else if (!editing && existingIds.includes(id.toLowerCase())) f.id = "This Transaction ID already exists";
    if (!d.category) f.category = "Select a category";
    if (d.name.trim().length < 2) f.name = "Enter the name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) f.email = "Enter a valid email";
    if (!d.item.trim()) f.item = "Enter the course or institution name";
    if (!(Number(d.amount) > 0) || Number(d.amount) > 10000000) f.amount = "Enter an amount between 1 and 1,00,00,000";
    if (!d.method) f.method = "Select a payment method";
    if (!d.date) f.date = "Select a date";
    if (d.remarks.length > 200) f.remarks = "Use 200 characters or fewer";
    setErr(f);
    const first = Object.keys(f)[0];
    if (first) return document.getElementById("pm-" + first)?.focus();
    onSave({ ...d, id, name: d.name.trim(), email: d.email.trim(), item: d.item.trim(), amount: Number(d.amount), remarks: d.remarks.trim() });
  };

  const input = (k, label, props = {}) => (
    <label htmlFor={"pm-" + k}>{label}
      <input id={"pm-" + k} value={d[k]} onChange={set(k)} {...props} />
      {err[k] && <span className="pm-err" role="alert">{err[k]}</span>}
    </label>
  );
  const select = (k, label, options) => (
    <label htmlFor={"pm-" + k}>{label}
      <select id={"pm-" + k} value={d[k]} onChange={set(k)}>
        <option value="">Select</option>{options.map((o) => <option key={o}>{o}</option>)}
      </select>
      {err[k] && <span className="pm-err" role="alert">{err[k]}</span>}
    </label>
  );

  return (
    <Modal title={editing ? "Edit Payment" : "Add Payment"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="pm-body">
          <div className="pm-form">
            {input("id", "Transaction ID *", { readOnly: editing, autoFocus: !editing })}
            {select("category", "Payment Category *", CATEGORIES)}
            {input("name", "Name *")}
            {input("email", "Email *", { type: "email" })}
            {input("item", "Course / Institution Name *")}
            {input("amount", "Amount (₹) *", { type: "number", min: "1", step: "0.01" })}
            {select("method", "Payment Method *", METHODS)}
            {input("date", "Date *", { type: "date" })}
            {select("status", "Status *", STATUSES)}
            <label className="wide" htmlFor="pm-remarks">Remarks
              <textarea id="pm-remarks" rows="3" value={d.remarks} onChange={set("remarks")} />
              {err.remarks && <span className="pm-err" role="alert">{err.remarks}</span>}
            </label>
          </div>
        </div>
        <div className="pm-modal-foot">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="pm-primary">{editing ? "Save Changes" : "Add Payment"}</button>
        </div>
      </form>
    </Modal>
  );
}

function Details({ p, onClose, onEdit }) {
  const rows = [["Transaction ID", p.id], ["Payment Type", p.category], ["Name", p.name], ["Email", p.email],
    ["Course / Institution", p.item], ["Amount", rupees(p.amount)], ["Payment Method", p.method], ["Date", niceDate(p.date)]];
  return (
    <Modal title="Payment Details" onClose={onClose}>
      <div className="pm-body">
        <dl className="pm-details">
          {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          <div><dt>Status</dt><dd><span className={`pm-badge ${p.status}`}>{p.status}</span></dd></div>
          <div className="wide"><dt>Remarks</dt><dd>{p.remarks || "–"}</dd></div>
        </dl>
      </div>
      <div className="pm-modal-foot"><button onClick={onClose}>Close</button><button className="pm-primary" onClick={onEdit}>Edit</button></div>
    </Modal>
  );
}

const EMPTY = { q: "", status: "", from: "", to: "" };

export default function Payments() {
  const [payments, setPayments] = useState(DUMMY);
  const [tab, setTab] = useState("All");
  const [f, setF] = useState(EMPTY);
  const [modal, setModal] = useState(null); // { type: "add" | "edit" | "view", payment }

  const sum = (list) => list.reduce((t, p) => t + p.amount, 0);
  const cards = useMemo(() => {
    const by = (fn) => payments.filter(fn);
    const card = (label, list, cls = "") => ({ label, count: list.length, amount: sum(list), cls });
    return [card("Total Payments", payments), card("Institution Payments", by((p) => p.category === "Institution")),
      card("Student Payments", by((p) => p.category === "Student")), card("Instructor Payments", by((p) => p.category === "Instructor")),
      card("Successful", by((p) => p.status === "Successful"), "ok"), card("Pending", by((p) => p.status === "Pending"), "wait"), card("Failed", by((p) => p.status === "Failed"), "bad")];
  }, [payments]);

  const shown = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return payments
      .filter((p) => (tab === "All" || p.category === tab) && (!f.status || p.status === f.status) &&
        (!f.from || p.date >= f.from) && (!f.to || p.date <= f.to) &&
        (!q || `${p.id} ${p.name} ${p.email} ${p.item}`.toLowerCase().includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [payments, tab, f]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const nextId = "TXN-" + (Math.max(1000, ...payments.map((p) => parseInt(p.id.replace(/\D/g, ""), 10) || 0)) + 1);
  const save = (d) => {
    setPayments((list) => (modal.type === "edit" ? list.map((p) => (p.id === d.id ? d : p)) : [d, ...list]));
    setModal(null);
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
        <div><h1>Payment Management</h1><p className="pm-sub">Track institution, student and instructor transactions.</p></div>
        <button className="pm-primary" onClick={() => setModal({ type: "add" })}>+ Add Payment</button>
      </div>

      <div className="pm-cards">
        {cards.map((c) => <div key={c.label} className={`pm-card ${c.cls}`}><span>{c.label}</span><b>{rupees(c.amount)}</b><small>{c.count} transaction{c.count === 1 ? "" : "s"}</small></div>)}
      </div>

      <div className="pm-tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={`pm-tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
            {label}<em>{key === "All" ? payments.length : payments.filter((p) => p.category === key).length}</em>
          </button>
        ))}
      </div>

      <div className="pm-panel">
        <div className="pm-filters">
          <label className="pm-search">Search<input placeholder="Transaction ID, name, email or course..." value={f.q} onChange={set("q")} /></label>
          <label>Status<select value={f.status} onChange={set("status")}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label>From<input type="date" value={f.from} max={f.to || undefined} onChange={set("from")} /></label>
          <label>To<input type="date" value={f.to} min={f.from || undefined} onChange={set("to")} /></label>
          <button onClick={() => setF(EMPTY)}>Clear</button>
          <button onClick={exportCsv} disabled={!shown.length}>Export CSV</button>
        </div>

        <div className="pm-scroll">
          <table>
            <thead><tr>{["Transaction ID", "User / Institution", "Payment Type", "Amount", "Payment Method", "Date", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.id}</b></td>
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
          {!shown.length && <div className="pm-empty">No payments match your filters.</div>}
        </div>
        <div className="pm-foot">Showing {shown.length} of {payments.length} payments</div>
      </div>

      {modal?.type === "view" && <Details p={modal.payment} onClose={() => setModal(null)} onEdit={() => setModal({ type: "edit", payment: modal.payment })} />}
      {(modal?.type === "add" || modal?.type === "edit") && (
        <PaymentForm key={modal.payment?.id || "new"} payment={modal.payment} nextId={nextId} existingIds={payments.map((p) => p.id.toLowerCase())} onClose={() => setModal(null)} onSave={save} />
      )}
    </div>
  );
}