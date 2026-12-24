export const ROLES = ["CLASS_TEACHER", "SUBJECT_TEACHER"];
export const MODULES = ["students", "courses", "liveClasses", "attendance", "assessments", "marks", "announcements"];
export const ACTIONS = ["view", "add", "edit", "delete"];

const all = { view: true, add: true, edit: true, delete: true };
const read = { view: true, add: false, edit: false, delete: false };
const work = { view: true, add: true, edit: true, delete: false };

const build = (pick) => Object.fromEntries(MODULES.map((m) => [m, pick(m)]));

export const DEFAULTS = {
  CLASS_TEACHER: build(() => all),
  SUBJECT_TEACHER: build((m) =>
    m === "students" ? read : m === "announcements" ? { ...read, add: true } : work
  ),
};