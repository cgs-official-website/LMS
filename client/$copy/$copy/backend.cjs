const fs = require("fs");
let app = fs.readFileSync("src/App.jsx", "utf8");
let main = fs.readFileSync("src/main.jsx", "utf8");

app = app.replace(/^const putFile = .*$/m, () => 'const putFile = async (key, file) => { const body = new FormData(); body.append("file", file); const r = await fetch(`http://localhost:4000/api/files/${key}`, { method: "PUT", body }); if (!r.ok) throw new Error("Upload failed"); };');
app = app.replace(/^const getFile = .*$/m, () => 'const getFile = async (key) => { const r = await fetch(`http://localhost:4000/api/files/${key}`); return r.ok ? r.blob() : undefined; };');

// Super Admin request-la video, PDF open aaga
if (!app.includes("<Lesson key={f.key} f={f} />")) app = app.replace("<CourseDetails c={c} />", "<CourseDetails c={c} />{c.files.map((f) => <Lesson key={f.key} f={f} />)}");

if (!main.includes("./sync.js")) main = 'import "./sync.js";\n' + main;
fs.writeFileSync("src/App.jsx", app);
fs.writeFileSync("src/main.jsx", main);
console.log("Backend connected!");