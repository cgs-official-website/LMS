const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();
const FILE = path.join(__dirname, "records-data.json");
const MODULES = ["courses", "learners", "assignments", "liveclasses",
                 "exams", "results", "earnings", "profile"];

const load = () =>
  fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};

router.get("/:module", (req, res) => {
  res.json(load()[req.params.module] || []);
});

router.post("/:module", (req, res) => {
  const { module: name } = req.params;
  if (!MODULES.includes(name))
    return res.status(400).json({ error: "Unknown module" });

  const db = load();
  const record = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
  db[name] = [...(db[name] || []), record];
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
  res.status(201).json(record);
});

module.exports = router;