module.exports = (app, { collect, esc, cell }) => {
  const show = (col, v) => {
    if (v === undefined || v === "") return "-";
    if (col === "Video" && /^[\w-]{11}$/.test(v)) return `<a href="https://youtu.be/${esc(v)}" target="_blank">Watch</a>`;
    if (typeof v === "string" && /^https?:\/\//.test(v)) return `<a href="${esc(v)}" target="_blank">Open</a>`;
    if (col === "Status") return `<span class="tag">${esc(v)}</span>`;
    return cell(v) || "-";
  };

  const table = (rows) => {
    if (!rows.length) return `<p class="empty">Innum record illa.</p>`;
    const cols = [...new Set(rows.flatMap(Object.keys))];
    return `<table><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${rows
      .map((r) => `<tr>${cols.map((c) => `<td>${show(c, r[c])}</td>`).join("")}</tr>`)
      .join("")}</table>`;
  };

  app.get("/records", (req, res) => {
    const all = collect();
    const stats = all.Dashboard[0] || {};
    delete all.Dashboard;
    const list = Object.entries(all).sort((a, b) => Boolean(b[1].length) - Boolean(a[1].length));

    res.send(`<!doctype html><meta charset="utf-8"><title>LMS Records</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:'Segoe UI',sans-serif;background:#f5f3ff;color:#0f172a;display:flex}
  nav{width:250px;height:100vh;position:sticky;top:0;overflow:auto;background:#312e81;padding:16px}
  nav h2{color:#fff;margin:4px 8px 16px}
  nav button{display:flex;justify-content:space-between;width:100%;border:0;background:none;color:#e0e7ff;padding:10px 12px;border-radius:8px;cursor:pointer;text-align:left;font-size:14px}
  nav button.on{background:#6366f1;color:#fff}
  main{flex:1;padding:24px;min-width:0}
  .stats{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:20px}
  .stat{flex:1;min-width:130px;background:#fff;border-radius:14px;padding:16px;border-top:4px solid #4f46e5}
  .stat b{display:block;font-size:26px}
  section{display:none;background:#fff;border-radius:14px;padding:20px;overflow:auto}
  section.on{display:block}
  h3{margin:0 0 14px}
  table{width:100%;border-collapse:collapse;font-size:14px}
  th{background:#eef2ff;color:#312e81}
  th,td{padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;vertical-align:top}
  tr:hover td{background:#fafaff}
  a{color:#4f46e5;font-weight:600}
  .tag{background:#ccfbf1;color:#0f766e;padding:3px 10px;border-radius:20px;font-weight:600}
  .empty{color:#64748b}
</style>
<nav><h2>LMS Records</h2>${list
      .map(([name, rows]) => `<button><span>${esc(name)}</span><span>${rows.length}</span></button>`)
      .join("")}</nav>
<main>
  <div class="stats">${Object.entries(stats)
    .map(([k, v]) => `<div class="stat"><b>${esc(v)}</b>${esc(k)}</div>`)
    .join("")}</div>
  ${list.map(([name, rows]) => `<section><h3>${esc(name)}</h3>${table(rows)}</section>`).join("")}
</main>
<script>
  const buttons = document.querySelectorAll("nav button");
  const sections = document.querySelectorAll("section");
  const open = (i) => {
    buttons.forEach((b, n) => b.classList.toggle("on", n === i));
    sections.forEach((s, n) => s.classList.toggle("on", n === i));
    location.hash = i;
  };
  buttons.forEach((b, i) => (b.onclick = () => open(i)));
  open(Number(location.hash.slice(1)) || 0);
</script>`);
  });
};