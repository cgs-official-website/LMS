// Frontend-only data layer: same functions and response shapes as the real API (usersApi.real.js).
// Data lives in memory and is saved to localStorage so it survives a refresh.
const KEY = "users_module_sample_v1";
const ROLE_CODES = ["institution_admin", "teacher", "student", "public_instructor", "public_learner"];

function seed() {
  const institutions = ["Green Valley College", "Sunrise Engineering College", "Hill View Medical College"].map((name, i) => ({ id: i + 1, name }));
  const courseRows = [["Business Studies", 1], ["Marketing Basics", 1], ["Data Structures", 2], ["Thermodynamics", 2], ["Anatomy I", 3], ["Physiology", 3],
    ["React: The Complete Guide", null], ["Python for Beginners", null], ["Digital Marketing Mastery", null], ["Data Science with Python", null]];
  const courses = courseRows.map(([title, institutionId], i) => ({ id: i + 1, title, institutionId }));
  const rows = [
    ["Rajesh Menon", "rajesh@greenvalley.edu", "institution_admin", 1, null, "Active", 120], ["Anita Das", "anita@sunrise.edu", "institution_admin", 2, null, "Active", 95],
    ["Kavya Iyer", "kavya@hillview.edu", "institution_admin", 3, null, "Active", 80], ["Arun Kumar", "arun@greenvalley.edu", "teacher", 1, "Business Studies", "Active", 70],
    ["Meena Raj", "meena@sunrise.edu", "teacher", 2, "Data Structures", "Active", 66], ["Suresh Babu", "suresh@sunrise.edu", "teacher", 2, "Thermodynamics", "Active", 60],
    ["Priya Nair", "priya@hillview.edu", "teacher", 3, "Anatomy I", "Inactive", 55], ["Rahul S", "rahul@greenvalley.edu", "student", 1, "Business Studies", "Active", 40],
    ["Divya M", "divya@greenvalley.edu", "student", 1, "Marketing Basics", "Active", 38], ["Lakshmi T", "lakshmi@greenvalley.edu", "student", 1, "Marketing Basics", "Inactive", 35],
    ["Karthik V", "karthik@sunrise.edu", "student", 2, "Data Structures", "Active", 30], ["Nisha P", "nisha@sunrise.edu", "student", 2, "Thermodynamics", "Active", 28],
    ["Imran Khan", "imran@sunrise.edu", "student", 2, "Data Structures", "Suspended", 25], ["Vikram R", "vikram@hillview.edu", "student", 3, "Anatomy I", "Active", 20],
    ["Sneha L", "sneha@hillview.edu", "student", 3, "Physiology", "Active", 18], ["John Smith", "john@example.com", "public_instructor", null, "React: The Complete Guide", "Active", 90],
    ["Emily Johnson", "emily@example.com", "public_instructor", null, "Python for Beginners", "Active", 85], ["Sarah Williams", "sarah@example.com", "public_instructor", null, "Digital Marketing Mastery", "Active", 50],
    ["Ananya G", "ananya@example.com", "public_learner", null, "Python for Beginners", "Active", 15], ["Mohammed A", "mohammed@example.com", "public_learner", null, "React: The Complete Guide", "Active", 10],
    ["Deepa K", "deepa@example.com", "public_learner", null, "Digital Marketing Mastery", "Active", 6], ["Rohit J", "rohit@example.com", "public_learner", null, "Python for Beginners", "Suspended", 3],
  ];
  const users = rows.map(([fullName, email, role, institutionId, course, status, ago], i) => ({
    id: i + 1, fullName, email, phone: `98765${String(i + 1).padStart(5, "0")}`, role, institutionId, status, photo: "",
    joinedAt: new Date(Date.now() - ago * 864e5).toISOString(),
    courseIds: course ? [courses.find((c) => c.title === course && c.institutionId === institutionId).id] : [],
  }));
  return { nextId: users.length + 1, institutions, courses, users };
}

let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
db = db?.users ? db : seed();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked */ } };

const wait = (value) => new Promise((ok) => setTimeout(() => ok(structuredClone(value)), 150));
const fail = (message, errors = {}, status = 400) => Promise.reject(Object.assign(new Error(message), { status, errors }));
const view = (u) => ({
  id: u.id, userCode: `USR-${String(u.id).padStart(4, "0")}`, fullName: u.fullName, email: u.email, phone: u.phone, role: u.role,
  institutionId: u.institutionId, institution: db.institutions.find((i) => i.id === u.institutionId)?.name || null,
  status: u.status, photo: u.photo, joinedAt: u.joinedAt,
  courses: u.courseIds.map((id) => db.courses.find((c) => c.id === id)).filter(Boolean).map(({ id, title }) => ({ id, title })),
});
const inRoles = db.users && ((u) => ROLE_CODES.includes(u.role));

function filtered(f) {
  const q = (f.q || "").trim().toLowerCase();
  return db.users.filter(inRoles).map(view).filter((u) =>
    (!q || `${u.fullName} ${u.email} ${u.userCode}`.toLowerCase().includes(q)) &&
    (!f.role || u.role === f.role) && (!f.institution || u.institutionId === Number(f.institution)) && (!f.status || u.status === f.status) &&
    (!f.from || u.joinedAt.slice(0, 10) >= f.from) && (!f.to || u.joinedAt.slice(0, 10) <= f.to))
    .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt) || b.id - a.id);
}

function prepare(d, id) {
  const email = d.email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === email && u.id !== id)) return { error: ["Email is already registered.", { email: "Email is already registered." }] };
  const needsInst = ["institution_admin", "teacher", "student"].includes(d.role);
  return { value: {
    fullName: d.fullName.trim(), email, phone: d.phone || "", role: d.role, status: d.status || "Active", photo: d.photo || "",
    institutionId: needsInst ? Number(d.institutionId) : null, courseIds: d.role === "institution_admin" ? [] : [...new Set(d.courseIds || [])],
  } };
}

export const mockApi = {
  list: (f) => {
    const all = filtered(f), limit = Math.min(50, Number(f.limit) || 10), page = Math.max(1, Number(f.page) || 1);
    return wait({ data: all.slice((page - 1) * limit, page * limit), total: all.length, page, pages: Math.max(1, Math.ceil(all.length / limit)) });
  },
  summary: () => {
    const n = (role) => db.users.filter((u) => u.role === role).length;
    return wait({ total: db.users.filter(inRoles).length, institutionAdmins: n("institution_admin"), teachers: n("teacher"),
      students: n("student"), publicInstructors: n("public_instructor"), publicLearners: n("public_learner") });
  },
  meta: () => wait({ institutions: db.institutions, courses: db.courses }),
  create: (d) => {
    const { error, value } = prepare(d);
    if (error) return fail(...error);
    const user = { id: db.nextId++, ...value, joinedAt: new Date().toISOString() };
    db.users.push(user); persist();
    return wait(view(user));
  },
  update: (id, d) => {
    const user = db.users.find((u) => u.id === id);
    if (!user) return fail("User not found.", {}, 404);
    const { error, value } = prepare(d, id);
    if (error) return fail(...error);
    Object.assign(user, value); persist();
    return wait(view(user));
  },
  setStatus: (id, status) => {
    const user = db.users.find((u) => u.id === id);
    if (!user) return fail("User not found.", {}, 404);
    user.status = status; persist();
    return wait(view(user));
  },
  remove: (id) => {
    db.users = db.users.filter((u) => u.id !== id); persist();
    return wait({ deleted: true });
  },
  exportCsv: (f) => {
    const cell = (x) => { let s = String(x ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replaceAll('"', '""')}"`; }; // blocks spreadsheet formula injection
    const lines = [["User ID", "Name", "Email", "Phone", "Role", "Institution", "Courses", "Status", "Joined"].map(cell).join(",")];
    filtered(f).forEach((u) => lines.push([u.userCode, u.fullName, u.email, u.phone, u.role, u.institution, u.courses.map((c) => c.title).join("; "), u.status, u.joinedAt.slice(0, 10)].map(cell).join(",")));
    return wait(new Blob([lines.join("\n")], { type: "text/csv" }));
  },
};
