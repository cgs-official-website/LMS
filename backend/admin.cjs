const express = require("express");

module.exports = (app, { store, save, esc, cell }) => {
  const read = () => JSON.parse(store.data.lms3?.value || '{"courses":[],"msgs":[]}');
  const link = (url) => /^https?:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank">Watch video</a>` : cell(url);

  app.get("/admin", (req, res) => {
    const pending = read().courses.filter((c) => !["Approved", "Rejected"].includes(c.status));
    const cards = pending.map((c) => `
      <div class="card">
        <h2>${esc(c.title)}</h2>
        <p><b>Instructor:</b> ${esc(c.by)}</p>
        <p><b>Category:</b> ${esc(c.cat)} | <b>Fee:</b> ₹${esc(c.price || 0)}</p>
        <p>${esc(c.about)}</p>
        <p><b>Intro video:</b> ${link(c.yt)}</p>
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
    if (origin && origin !== "http://localhost:4000") return res.sendStatus(403);

    const value = read();
    const course = value.courses.find((c) => String(c.id) === req.params.id);
    const { status } = req.body;
    if (!course || !["Approved", "Rejected"].includes(status)) return res.sendStatus(400);

    course.status = status;
    value.msgs.push({ to: course.by, text: `Unga "${course.title}" course ${status} aayiduchu.` });
    store.data.lms3 = { value: JSON.stringify(value), version: store.data.lms3.version + 1 };
    save();
    res.redirect("/admin");
  });
};