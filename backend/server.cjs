const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const DB = path.join(__dirname, "data.json");
const UPLOADS = path.join(__dirname, "uploads");
fs.mkdirSync(UPLOADS, { recursive: true });
const store = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, "utf8")) : { data: {}, types: {} };
const save = () => fs.writeFileSync(DB, JSON.stringify(store, null, 2));
const safe = (k) => /^[\w.-]+$/.test(k) && !k.includes("..");

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json({ limit: "20mb" }));

app.get("/api/data", (req, res) => res.json(store.data));
app.put("/api/data/:key", (req, res) => {
  const { key } = req.params;
  const current = store.data[key]?.version || 0;
  if (req.body.version !== current) return res.sendStatus(409);
  store.data[key] = { value: req.body.value, version: current + 1 };
  save();
  res.json({ version: current + 1 });
});

const upload = multer({ dest: UPLOADS, limits: { fileSize: 500 * 1024 * 1024 } });
app.put("/api/files/:key", upload.single("file"), (req, res) => {
  const { key } = req.params;
  const f = req.file;
  if (!f || !safe(key) || !(f.mimetype === "application/pdf" || f.mimetype.startsWith("video/"))) return res.sendStatus(400);
  fs.renameSync(f.path, path.join(UPLOADS, key));
  store.types[key] = f.mimetype;
  save();
  res.json({ ok: true });
});
app.get("/api/files/:key", (req, res) => {
  const { key } = req.params;
  if (!safe(key) || !store.types[key]) return res.sendStatus(404);
  res.type(store.types[key]).sendFile(path.join(UPLOADS, key));
});

// ---------- Records: ella modules ----------
const MODULES = ["Dashboard", "My Profile", "Courses", "My Learners", "Join Requests", "Assignments", "Live Classes", "Certificates", "Earnings", "Notifications", "Wishlist", "My Skills & Competencies", "Learning Goals & Milestones", "Examinations", "Results & Progress", "Personal Study Planner", "My Packages", "Payment History", "Feedback & Suggestions", "Help & Support", "Account Settings", "Notification Preferences", "Learning Preferences", "Privacy Settings"];

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cell = (v) => {
  if (Array.isArray(v)) return v.map(cell).join("<br>");
  if (v?.key) return `<a href="/api/files/${esc(v.key)}" target="_blank">${esc(v.name)}</a>`;
  if (v?.file) return `${esc(v.by)}: ${cell(v.file)}`;
  return esc(v);
};

function collect() {
  const all = Object.fromEntries(MODULES.map((m) => [m, []]));
  for (const [key, item] of Object.entries(store.data)) {
    const value = JSON.parse(item.value);
    if (key === "lms3") {
      const find = (id) => value.courses.find((c) => c.id === Number(id)) || {};
      const approved = value.joins.filter((j) => j.status === "Approved");
      const total = approved.reduce((n, j) => n + Number(find(j.course).price || 0), 0);
      all["Dashboard"] = [{ Courses: value.courses.length, "Live classes": value.live.length, Assignments: value.tasks.length, Students: approved.length, Earnings: total }];
      all["My Profile"] = Object.entries(value.profile || {}).map(([Role, p]) => ({ Role, ...p }));
      all["Courses"] = value.courses.map((c) => ({ Course: c.title, Category: c.cat, Fee: c.price, Instructor: c.by, Status: c.status, About: c.about, Video: c.yt, PDF: c.notes, Files: c.files }));
      all["My Learners"] = approved.map((j) => ({ Course: find(j.course).title, Status: j.status }));
      all["Join Requests"] = value.joins.map((j) => ({ Course: find(j.course).title, Status: j.status }));
      all["Assignments"] = value.tasks.map((t) => ({ Course: find(t.course).title, Title: t.text, Question: t.pdf, Answers: t.answers }));
      all["Live Classes"] = value.live.map((l) => ({ Course: find(l.course).title, Time: l.time, Link: l.link }));
      all["Certificates"] = value.done.filter((d) => d.startsWith("course-")).map((d) => ({ Course: find(d.slice(7)).title, Status: "Completed" }));
      all["Earnings"] = approved.map((j) => ({ Course: find(j.course).title, Amount: find(j.course).price }));
      all["Notifications"] = value.msgs.map((m) => ({ To: m.to, Message: m.text }));
    } else if (key.startsWith("lms-") && Array.isArray(value)) {
      const cut = key.lastIndexOf("-");
      const name = key.slice(cut + 1);
      const User = key.slice(4, cut);
      all[name] = (all[name] || []).concat(value.map((x) => ({ User, ...x.values, "Saved on": new Date(x.id).toLocaleString("en-IN") })));
    }
  }
  return all;
}

const table = (rows) => {
  if (!rows.length) return "<p>Innum record illa.</p>";
  const cols = [...new Set(rows.flatMap(Object.keys))];
  return `<table><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${rows.map((r) => `<tr>${cols.map((c) => `<td>${cell(r[c])}</td>`).join("")}</tr>`).join("")}</table>`;
};

require(`./neat.cjs`)(app, { collect, esc, cell });
app.get("/records", (req, res) => {
  const all = Object.entries(collect());
  const menu = all.map(([name, rows], i) => `<a class="chip" href="#m${i}">${esc(name)} (${rows.length})</a>`).join("");
  const sections = all.map(([name, rows], i) => `<h2 id="m${i}">${esc(name)}</h2>${table(rows)}`).join("");
  res.send(`<meta charset="utf-8"><title>LMS Records</title><style>body{font-family:sans-serif;padding:20px;background:#f5f3ff}table{border-collapse:collapse;width:100%;background:#fff}th{background:#312e81;color:#fff}td,th{border:1px solid #ccc;padding:8px;text-align:left;vertical-align:top}h2{margin-top:32px;color:#312e81}.chip{display:inline-block;margin:4px;padding:6px 12px;background:#e0e7ff;border-radius:20px;text-decoration:none;color:#312e81}</style><h1>LMS Records</h1>${menu}${sections}`);
});

// ---------- Super Admin: course approval ----------
const readLms = () => JSON.parse(store.data.lms3?.value || '{"courses":[],"msgs":[]}');
const video = (url) => /^https?:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank">Watch video</a>` : cell(url);

app.get("/admin", (req, res) => {
  const pending = readLms().courses.filter((c) => !["Approved", "Rejected"].includes(c.status));
  const cards = pending.map((c) => `
    <div class="card">
      <h2>${esc(c.title)}</h2>
      <p><b>Instructor:</b> ${esc(c.by)}</p>
      <p><b>Category:</b> ${esc(c.cat)} | <b>Fee:</b> ₹${esc(c.price || 0)}</p>
      <p>${esc(c.about)}</p>
      <p><b>Intro video:</b> ${video(c.yt)}</p>
      <p><b>PDF:</b> ${cell(c.notes)}</p>
      <p><b>Files:</b> ${cell(c.files)}</p>
      <form method="post" action="/admin/${esc(c.id)}">
        <button name="status" value="Approved">Approve</button>
        <button name="status" value="Rejected" class="no">Reject</button>
      </form>
    </div>`).join("");

  res.send(`<meta charset="utf-8"><title>Super Admin</title>
    <style>
      body{font-family:sans-serif;background:#f5f3ff;padding:24px;max-width:760px;margin:auto;color:#1e1b4b}
      .card{background:#fff;padding:20px;border-radius:14px;margin-bottom:16px;border-top:4px solid #4f46e5}
      button{padding:10px 20px;border:0;border-radius:8px;background:#0f766e;color:#fff;cursor:pointer}
      .no{background:#be185d}
    </style>
    <h1>Course Requests (${pending.length})</h1>
    ${cards || "<p>Pending request edhuvum illa.</p>"}`);
});

app.post("/admin/:id", express.urlencoded({ extended: false }), (req, res) => {
  const origin = req.get("origin");
  if (origin && !["http://localhost:4000", "http://127.0.0.1:4000"].includes(origin)) return res.sendStatus(403);

  const value = readLms();
  const course = value.courses.find((c) => String(c.id) === req.params.id);
  const { status } = req.body;
  if (!course || !["Approved", "Rejected"].includes(status)) return res.sendStatus(400);

  course.status = status;
  value.msgs.push({ to: course.by, text: `Unga "${course.title}" course ${status} aayiduchu.` });
  store.data.lms3 = { value: JSON.stringify(value), version: store.data.lms3.version + 1 };
  save();
  res.redirect("/admin");
});

app.listen(4000, "127.0.0.1", () => console.log("Records: http://localhost:4000/records\nAdmin:   http://localhost:4000/admin"));