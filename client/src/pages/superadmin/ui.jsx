import { useState } from "react";

export const money = (n) => "₹" + Number(n).toLocaleString("en-IN");
export const Badge = ({ children }) => <span className="badge">{children}</span>;
// Returns a copy of the list with one row changed
export const patch = (list, id, changes) => list.map((r) => (r.id === id ? { ...r, ...changes } : r));

export function Stats({ items }) {
  return (
    <div className="stats">
      {items.map(([label, value, subtext, Icon, tone = "violet"]) => (
        <div className={`card sa-stat-card tone-${tone}`} key={label}>
          {Icon && (
            <div className="sa-stat-top">
              <div className="sa-stat-icon">
                <Icon size={20} />
              </div>
            </div>
          )}
          <b>{value}</b>
          <div className="sa-stat-label">{label}</div>
          {subtext && <div className="sa-stat-sub">{subtext}</div>}
        </div>
      ))}
    </div>
  );
}

export function Table({ cols, rows, actions }) {
  return (
    <div className="card">
      <table>
        <thead><tr>{cols.map(([k, label]) => <th key={k}>{label}</th>)}{actions && <th>Actions</th>}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {cols.map(([k, , render]) => <td key={k}>{render ? render(r[k], r) : r[k]}</td>)}
              {actions && <td>{actions(r)}</td>}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={cols.length + 1}>Nothing to show.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// fields: [name, label, type or array of options]
export function Form({ fields, initial = {}, onSave, submit = "Save" }) {
  const [data, setData] = useState(initial);
  const set = (k) => (e) => setData({ ...data, [k]: e.target.value });
  return (
    <form className="card form" onSubmit={(e) => { e.preventDefault(); onSave(data); }}>
      {fields.map(([k, label, type = "text"]) => (
        <label key={k}>{label}
          {Array.isArray(type)
            ? <select required value={data[k] || ""} onChange={set(k)}><option value="">Select</option>{type.map((o) => <option key={o}>{o}</option>)}</select>
            : <input required type={type} value={data[k] || ""} onChange={set(k)} />}
        </label>
      ))}
      <div><button className="primary">{submit}</button></div>
    </form>
  );
}

export function download(name, rows) {
  const text = rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
