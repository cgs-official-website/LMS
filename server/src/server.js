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

// ---------- Records page ----------
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cell = (v) => {
  if (Array.isArray(v)) return v.map(cell).join("<br>");
  if (v?.key) return `<a href="/api/files/${esc(v.key)}" target="_blank">${esc(v.name)}</a>`;
  if (v?.file) return `${esc(v.by)}: ${cell(v.file)}`;
  return esc(v);
};
const table = (title, rows) => {
  if (!rows.length) return "";
  const cols = [...new Set(rows.flatMap(Object.keys))].filter((c) => c !== "image");
  return `<h2>${esc(title)} (${rows.length})</h2><table><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${rows.map((r) => `<tr>${cols.map((c) => `<td>${cell(r[c])}</td>`).join("")}</tr>`).join("")}</table>`;
};

app.get("/records", (req, res) => {
  let html = "";
  for (const [key, item] of Object.entries(store.data)) {
    const value = JSON.parse(item.value);
    if (key === "lms3") {
      for (const name of ["courses", "joins", "tasks", "live", "msgs"]) html += table(name, value[name] || []);
      html += table("profiles", Object.entries(value.profile || {}).map(([role, p]) => ({ role, ...p })));
    } else if (Array.isArray(value)) {
      html += table(key.replace("lms-", ""), value.map((x) => x.values || x));
    }
  }
  res.send(`<meta charset="utf-8"><title>LMS Records</title><style>body{font-family:sans-serif;padding:20px}table{border-collapse:collapse;width:100%}th{background:#312e81;color:#fff}td,th{border:1px solid #ccc;padding:6px;text-align:left;vertical-align:top}</style><h1>LMS Records</h1>${html || "Innum records illa."}`);
});

app.listen(4000, "127.0.0.1", () => console.log("Records: http://localhost:4000/records"));