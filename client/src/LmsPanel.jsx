import { useEffect, useState } from "react";

const show = (v) => {
  if (Array.isArray(v)) return v.map((x, i) => <div key={i}>{show(x)}</div>);
  if (v?.key) return <a href={`http://localhost:4000/api/files/${v.key}`} target="_blank" rel="noreferrer">{v.name}</a>;
  if (v?.file) return <>{v.by}: {show(v.file)}</>;
  if (/^https?:\/\//.test(v)) return <a href={v} target="_blank" rel="noreferrer">Open</a>;
  return v === undefined || v === "" ? "-" : String(v);
};

function build(all) {
  const d = JSON.parse(all.lms3?.value || "{}");
  const courses = d.courses || [];
  const title = (id) => courses.find((c) => c.id === Number(id))?.title;
  const pages = {
    Courses: courses.map((c) => ({ Course: c.title, Category: c.cat, Fee: c.price ? `₹${c.price}` : "Free", Instructor: c.by, Status: c.status, PDF: c.notes, Files: c.files })),
    "Join Requests": (d.joins || []).map((j) => ({ Course: title(j.course), Status: j.status })),
    Assignments: (d.tasks || []).map((t) => ({ Course: title(t.course), Title: t.text, Question: t.pdf, Answers: t.answers })),
    "Live Classes": (d.live || []).map((l) => ({ Course: title(l.course), "Date & Time": l.time, Link: l.link })),
    Certificates: (d.done || []).filter((x) => x.startsWith("course-")).map((x) => ({ Course: title(x.slice(7)), Status: "Completed" })),
    Profile: Object.entries(d.profile || {}).map(([Role, p]) => ({ Role, ...p })),
  };
  for (const [key, item] of Object.entries(all)) {
    if (!key.startsWith("lms-")) continue;
    const value = JSON.parse(item.value);
    if (!Array.isArray(value)) continue;
    const cut = key.lastIndexOf("-");
    const name = key.slice(cut + 1);
    pages[name] = (pages[name] || []).concat(value.map((x) => ({ User: key.slice(4, cut), ...x.values })));
  }
  return { pages, msgs: [...(d.msgs || [])].reverse() };
}

export default function LmsPanel() {
  const [data, setData] = useState({ pages: {}, msgs: [] });
  const [view, setView] = useState("");
  const [tab, setTab] = useState("Courses");

  useEffect(() => {
    const load = () =>
      fetch("http://localhost:4000/api/data")
        .then((r) => r.json())
        .then((all) => setData(build(all)))
        .catch(() => {});
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);

  // left menu-la rendu buttons serkum
  useEffect(() => {
    const box = document.createElement("div");
    box.style.display = "contents";
    const add = () => {
      const root = document.getElementById("root");
      if (!root.innerText.includes("· Instructor")) return box.remove();
      const find = (s) => [...root.querySelectorAll(s)].find((el) => el !== box && !box.contains(el) && el.textContent.trim() === "My Profile");
      const anchor = find("button, a") || find("li");
      if (!anchor) return;
      if (!box.firstChild) {
        ["Records", "Approval Messages"].forEach((name) => {
          const b = document.createElement("button");
          b.textContent = name;
          b.onclick = () => setView(name);
          box.appendChild(b);
        });
      }
      [...box.children].forEach((b) => (b.className = anchor.className.replace(/\bactive\b/g, "")));
      if (!box.isConnected) anchor.after(box);
    };
    add();
    const timer = setInterval(add, 500);
    return () => {
      clearInterval(timer);
      box.remove();
    };
  }, []);

  if (!view) return null;

  const rows = data.pages[tab] || [];
  const cols = [...new Set(rows.flatMap(Object.keys))];
  const card = { background: "#fff", borderRadius: 14, padding: 20, overflow: "auto" };
  const cell = { padding: "12px 14px", borderBottom: "1px solid #e2e8f0", textAlign: "left", verticalAlign: "top" };
  const btn = (on) => ({ padding: "10px 16px", border: 0, borderRadius: 10, cursor: "pointer", textAlign: "left", fontWeight: 600, background: on ? "#4f46e5" : "#fff", color: on ? "#fff" : "#312e81" });

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, overflow: "auto", background: "#f5f3ff", color: "#0f172a", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ margin: 0 }}>{view}</h2>
        <button style={btn(true)} onClick={() => setView("")}>← Back to Dashboard</button>
      </div>

      {view === "Approval Messages" ? (
        <div style={card}>
          {data.msgs.length === 0 && <p>Innum message illa.</p>}
          {data.msgs.map((m, i) => <p key={i} style={{ ...cell, margin: 0 }}>{m.text}</p>)}
        </div>
      ) : (
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, width: 210, flexShrink: 0 }}>
            {Object.keys(data.pages).map((name) => (
              <button key={name} style={btn(name === tab)} onClick={() => setTab(name)}>
                {name} ({data.pages[name].length})
              </button>
            ))}
          </div>
          <div style={{ ...card, flex: 1 }}>
            <h3 style={{ marginTop: 0 }}>{tab}</h3>
            {rows.length === 0 ? (
              <p>Innum record illa.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr>{cols.map((c) => <th key={c} style={{ ...cell, background: "#eef2ff" }}>{c}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>{cols.map((c) => <td key={c} style={cell}>{show(r[c])}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}