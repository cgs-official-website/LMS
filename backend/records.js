import express from "express";
import fs from "fs";

const router = express.Router();
const FILE = new URL("./data.json", import.meta.url);
const MODULES = ["courses", "learners", "assignments", "liveclasses",
                 "exams", "results", "earnings", "profile"];

const load = () =>
  fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};

router.get("/:module", (req, res) => {
  res.json(load()[req.params.module] || []);
});

router.post("/:module", (req, res) => {
  const { module } = req.params;
  if (!MODULES.includes(module))
    return res.status(400).json({ error: "Unknown module" });

  const db = load();
  const record = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
  db[module] = [...(db[module] || []), record];
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
  res.status(201).json(record);
});

export default router;