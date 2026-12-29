import openNotes from "./notesPdf.js";
export const msgColor = (t = "") => (/approved/i.test(t) ? "green" : "red");

const colors = { Pending: "#dc2626", Approved: "#16a34a", Rejected: "#6b7280" };

export default function Records({ courses }) {
  const rows = [...courses].sort((a, b) => (b.status === "Pending") - (a.status === "Pending"));
  return (
    <div className="box" style={{ overflowX: "auto" }}>
      <h3>Records</h3>
      <table>
        <thead>
          <tr>{["Course", "Category", "Fee", "Instructor", "Status", "About", "Video", "PDF"].map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td>{c.title}</td>
              <td>{c.cat}</td>
              <td>{Number(c.price) ? "₹" + c.price : "Free"}</td>
              <td>{c.by}</td>
              <td><b style={{ color: "#fff", background: colors[c.status], padding: "4px 10px", borderRadius: 12 }}>{c.status}</b></td>
              <td>{c.about}</td>
              <td>{c.yt ? <a href={c.yt.startsWith("http") ? c.yt : "https://youtu.be/" + c.yt} target="_blank" rel="noreferrer">Watch</a> : "-"}</td>
              <td>{/^https?:/.test(c.notes || "") ? <a href={c.notes} target="_blank" rel="noreferrer">Open</a> : <a href="#" onClick={(e) => { e.preventDefault(); openNotes(c); }}>Open</a>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
