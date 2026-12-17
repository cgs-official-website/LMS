import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  GraduationCap,
  IndianRupee,
  Plus,
  RotateCcw,
  Users,
} from "lucide-react";

const NAVY = "#0b1d3a";
const NAVY2 = "#1d3a6b";
const SLATE = "#475569";
const MUTED = "#64748b";
const LINE = "#e2e8f3";

const PIE_TYPE_COLORS = [NAVY, "#64748b"];
const PIE_STATUS_COLORS = {
  Successful: "#15803d",
  Pending: "#d97706",
  Failed: "#dc2626",
};

const INSTITUTIONS = [
  "Green Valley College",
  "Sunrise Engineering College",
  "Hill View Medical College",
  "Metro Tech Academy",
  "St. Xavier's Institute",
  "Public / Individual",
];

// Monthly activity across 2026 per institution (drives Registrations, Monthly Revenue, Enrollments & Top Institutions)
const MONTHLY_RAW = [
  // Jul 2026
  ["2026-07-01", "Jul 2026", "Green Valley College", 68, 12, 145, 98000],
  ["2026-07-01", "Jul 2026", "Sunrise Engineering College", 84, 14, 178, 134000],
  ["2026-07-01", "Jul 2026", "Hill View Medical College", 52, 9, 112, 118000],
  ["2026-07-01", "Jul 2026", "Metro Tech Academy", 49, 8, 96, 72000],
  ["2026-07-01", "Jul 2026", "St. Xavier's Institute", 41, 7, 88, 64000],
  ["2026-07-01", "Jul 2026", "Public / Individual", 132, 11, 210, 89000],
  // Aug 2026
  ["2026-08-01", "Aug 2026", "Green Valley College", 74, 10, 162, 112000],
  ["2026-08-01", "Aug 2026", "Sunrise Engineering College", 91, 15, 198, 152000],
  ["2026-08-01", "Aug 2026", "Hill View Medical College", 60, 11, 130, 138000],
  ["2026-08-01", "Aug 2026", "Metro Tech Academy", 58, 9, 118, 86000],
  ["2026-08-01", "Aug 2026", "St. Xavier's Institute", 48, 8, 102, 74000],
  ["2026-08-01", "Aug 2026", "Public / Individual", 156, 13, 248, 104000],
  // Sep 2026
  ["2026-09-01", "Sep 2026", "Green Valley College", 86, 12, 189, 129000],
  ["2026-09-01", "Sep 2026", "Sunrise Engineering College", 108, 16, 232, 176000],
  ["2026-09-01", "Sep 2026", "Hill View Medical College", 71, 10, 154, 162000],
  ["2026-09-01", "Sep 2026", "Metro Tech Academy", 67, 11, 141, 99000],
  ["2026-09-01", "Sep 2026", "St. Xavier's Institute", 59, 9, 126, 88000],
  ["2026-09-01", "Sep 2026", "Public / Individual", 184, 15, 294, 126000],
  // Oct 2026
  ["2026-10-01", "Oct 2026", "Green Valley College", 95, 14, 210, 148000],
  ["2026-10-01", "Oct 2026", "Sunrise Engineering College", 122, 18, 265, 198000],
  ["2026-10-01", "Oct 2026", "Hill View Medical College", 82, 12, 176, 184000],
  ["2026-10-01", "Oct 2026", "Metro Tech Academy", 79, 12, 164, 114000],
  ["2026-10-01", "Oct 2026", "St. Xavier's Institute", 66, 10, 140, 96000],
  ["2026-10-01", "Oct 2026", "Public / Individual", 214, 17, 338, 146000],
  // Nov 2026
  ["2026-11-01", "Nov 2026", "Green Valley College", 104, 13, 236, 164000],
  ["2026-11-01", "Nov 2026", "Sunrise Engineering College", 136, 19, 298, 226000],
  ["2026-11-01", "Nov 2026", "Hill View Medical College", 94, 14, 198, 208000],
  ["2026-11-01", "Nov 2026", "Metro Tech Academy", 88, 11, 182, 128000],
  ["2026-11-01", "Nov 2026", "St. Xavier's Institute", 75, 11, 158, 109000],
  ["2026-11-01", "Nov 2026", "Public / Individual", 248, 19, 390, 169000],
  // Dec 2026
  ["2026-12-01", "Dec 2026", "Green Valley College", 118, 15, 264, 182000],
  ["2026-12-01", "Dec 2026", "Sunrise Engineering College", 149, 21, 326, 248000],
  ["2026-12-01", "Dec 2026", "Hill View Medical College", 106, 15, 224, 232000],
  ["2026-12-01", "Dec 2026", "Metro Tech Academy", 96, 13, 205, 144000],
  ["2026-12-01", "Dec 2026", "St. Xavier's Institute", 84, 12, 176, 122000],
  ["2026-12-01", "Dec 2026", "Public / Individual", 276, 22, 434, 192000],
].map(([date, month, institution, students, instructors, enrollments, revenue]) => ({
  date,
  month,
  institution,
  students,
  instructors,
  registrations: students + instructors,
  enrollments,
  revenue,
}));

// Courses catalog (drives Courses count, Courses by Type, and Course Categories)
const COURSES_RAW = [
  ["Business Studies", "Green Valley College", "Management", "Paid", 4500, "2026-07-10"],
  ["Marketing Basics", "Green Valley College", "Marketing", "Free", 0, "2026-08-02"],
  ["Financial Accounting", "Green Valley College", "Management", "Paid", 3800, "2026-09-14"],
  ["Corporate Communication", "Green Valley College", "Management", "Free", 0, "2026-11-05"],
  ["Data Structures & Algorithms", "Sunrise Engineering College", "Programming", "Paid", 5200, "2026-07-18"],
  ["Applied Thermodynamics", "Sunrise Engineering College", "Engineering", "Paid", 4800, "2026-08-25"],
  ["Embedded Systems Lab", "Sunrise Engineering College", "Engineering", "Paid", 5600, "2026-10-08"],
  ["Engineering Mathematics", "Sunrise Engineering College", "Engineering", "Free", 0, "2026-09-19"],
  ["Full-Stack Web Engineering", "Sunrise Engineering College", "Web Development", "Paid", 6200, "2026-12-02"],
  ["Human Anatomy I", "Hill View Medical College", "Medicine", "Paid", 6500, "2026-07-11"],
  ["Clinical Physiology", "Hill View Medical College", "Medicine", "Paid", 6500, "2026-09-28"],
  ["Medical Ethics & Care", "Hill View Medical College", "Medicine", "Free", 0, "2026-10-20"],
  ["Pharmacology Foundations", "Hill View Medical College", "Medicine", "Paid", 5900, "2026-12-04"],
  ["Cloud & DevOps Practice", "Metro Tech Academy", "Programming", "Paid", 4999, "2026-08-12"],
  ["React & TypeScript Bootcamp", "Metro Tech Academy", "Web Development", "Paid", 4200, "2026-09-21"],
  ["UI/UX Prototyping", "Metro Tech Academy", "Design", "Free", 0, "2026-11-11"],
  ["Data Science with Python", "Metro Tech Academy", "Data Science", "Paid", 5400, "2026-12-01"],
  ["Applied Statistics", "St. Xavier's Institute", "Data Science", "Free", 0, "2026-07-22"],
  ["Digital Brand Strategy", "St. Xavier's Institute", "Marketing", "Paid", 3200, "2026-10-14"],
  ["Operations & Supply Chain", "St. Xavier's Institute", "Management", "Paid", 4100, "2026-11-24"],
  ["Python for Beginners", "Public / Individual", "Programming", "Paid", 1999, "2026-07-05"],
  ["React: The Complete Guide", "Public / Individual", "Web Development", "Paid", 3499, "2026-08-16"],
  ["Intro to Statistics", "Public / Individual", "Data Science", "Free", 0, "2026-09-09"],
  ["UI/UX Design Essentials", "Public / Individual", "Design", "Free", 0, "2026-10-11"],
  ["Digital Marketing Mastery", "Public / Individual", "Marketing", "Paid", 2499, "2026-11-18"],
  ["Machine Learning Primer", "Public / Individual", "Data Science", "Paid", 3999, "2026-12-07"],
].map(([title, institution, category, type, price, createdAt], idx) => ({
  id: idx + 1,
  title,
  institution,
  category,
  type,
  price,
  createdAt,
}));

// Recent Enrollments & Payment Status records
const ENROLLMENTS_RAW = [
  ["ENR-4021", "Aarav Sharma", "aarav.s@sunrise.edu", "Full-Stack Web Engineering", "Sunrise Engineering College", "Paid", 6200, "Successful", "2026-12-15"],
  ["ENR-4020", "Diya Menon", "diya.m@hillview.edu", "Pharmacology Foundations", "Hill View Medical College", "Paid", 5900, "Successful", "2026-12-14"],
  ["ENR-4019", "Rohan Verma", "rohan.v@gmail.com", "Machine Learning Primer", "Public / Individual", "Paid", 3999, "Pending", "2026-12-13"],
  ["ENR-4018", "Sneha Iyer", "sneha@greenvalley.edu", "Financial Accounting", "Green Valley College", "Paid", 3800, "Successful", "2026-12-12"],
  ["ENR-4017", "Vikram Joshi", "vikram@metrotech.edu", "UI/UX Prototyping", "Metro Tech Academy", "Free", 0, "Successful", "2026-12-11"],
  ["ENR-4016", "Meera Nair", "meera.n@xaviers.edu", "Operations & Supply Chain", "St. Xavier's Institute", "Paid", 4100, "Failed", "2026-12-10"],
  ["ENR-4015", "Kabir Khan", "kabir@gmail.com", "Digital Marketing Mastery", "Public / Individual", "Paid", 2499, "Successful", "2026-12-08"],
  ["ENR-4014", "Ananya Gupta", "ananya@metrotech.edu", "Data Science with Python", "Metro Tech Academy", "Paid", 5400, "Successful", "2026-12-05"],
  ["ENR-4013", "Karthik Vel", "karthik@sunrise.edu", "Data Structures & Algorithms", "Sunrise Engineering College", "Paid", 5200, "Failed", "2026-11-29"],
  ["ENR-4012", "Pooja Reddy", "pooja@hillview.edu", "Human Anatomy I", "Hill View Medical College", "Paid", 6500, "Successful", "2026-11-26"],
  ["ENR-4011", "Siddharth Rao", "sid@greenvalley.edu", "Corporate Communication", "Green Valley College", "Free", 0, "Successful", "2026-11-21"],
  ["ENR-4010", "Neha Kulkarni", "neha@xaviers.edu", "Digital Brand Strategy", "St. Xavier's Institute", "Paid", 3200, "Pending", "2026-11-18"],
  ["ENR-4009", "Arjun Das", "arjun@gmail.com", "React: The Complete Guide", "Public / Individual", "Paid", 3499, "Successful", "2026-11-12"],
  ["ENR-4008", "Divya Krishnan", "divya@metrotech.edu", "React & TypeScript Bootcamp", "Metro Tech Academy", "Paid", 4200, "Successful", "2026-10-28"],
  ["ENR-4007", "Pranav Nair", "pranav@sunrise.edu", "Embedded Systems Lab", "Sunrise Engineering College", "Paid", 5600, "Pending", "2026-10-19"],
  ["ENR-4006", "Lakshmi Bhat", "lakshmi@hillview.edu", "Medical Ethics & Care", "Hill View Medical College", "Free", 0, "Successful", "2026-10-14"],
  ["ENR-4005", "Harish Patel", "harish@greenvalley.edu", "Business Studies", "Green Valley College", "Paid", 4500, "Successful", "2026-09-25"],
  ["ENR-4004", "Tara Singh", "tara@gmail.com", "Intro to Statistics", "Public / Individual", "Free", 0, "Successful", "2026-09-16"],
  ["ENR-4003", "Nikhil Jain", "nikhil@metrotech.edu", "Cloud & DevOps Practice", "Metro Tech Academy", "Paid", 4999, "Failed", "2026-08-24"],
  ["ENR-4002", "Swati Mishra", "swati@xaviers.edu", "Applied Statistics", "St. Xavier's Institute", "Free", 0, "Successful", "2026-08-09"],
  ["ENR-4001", "Aditya Bose", "aditya@sunrise.edu", "Applied Thermodynamics", "Sunrise Engineering College", "Paid", 4800, "Successful", "2026-07-22"],
].map(([id, student, email, course, institution, type, amount, status, date]) => ({
  id,
  student,
  email,
  course,
  institution,
  type,
  amount,
  status,
  date,
}));

const INITIAL_REPORTS = [
  {
    id: "RPT-2026-014",
    title: "Monthly Revenue & Enrollments Overview",
    format: "PDF",
    scope: "All Institutions · Jul 2026 – Dec 2026",
    createdAt: "15 Dec 2026, 11:20 AM",
    status: "Downloaded",
    downloads: 4,
    snapshot: null,
  },
  {
    id: "RPT-2026-013",
    title: "Institution Performance & Payout Audit",
    format: "Excel",
    scope: "All Institutions · Oct 2026 – Dec 2026",
    createdAt: "12 Dec 2026, 04:05 PM",
    status: "Downloaded",
    downloads: 2,
    snapshot: null,
  },
  {
    id: "RPT-2026-012",
    title: "Sunrise Engineering College Activity Export",
    format: "CSV",
    scope: "Sunrise Engineering College · Jul 2026 – Dec 2026",
    createdAt: "09 Dec 2026, 10:42 AM",
    status: "Generated",
    downloads: 0,
    snapshot: null,
  },
  {
    id: "RPT-2026-011",
    title: "Course Categories & Payment Status Summary",
    format: "PDF",
    scope: "All Institutions · Sep 2026 – Dec 2026",
    createdAt: "02 Dec 2026, 02:15 PM",
    status: "Downloaded",
    downloads: 1,
    snapshot: null,
  },
];

const PRESETS = [
  { id: "6m", label: "Last 6 Months", from: "2026-07-01", to: "2026-12-31" },
  { id: "q4", label: "Q4 2026", from: "2026-10-01", to: "2026-12-31" },
  { id: "30d", label: "Last 30 Days", from: "2026-11-16", to: "2026-12-31" },
  { id: "custom", label: "Custom", from: "", to: "" },
];

const rupees = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");
const pdfRupees = (n) => "INR " + Math.round(Number(n) || 0).toLocaleString("en-IN");
const shortRupees = (n) => {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
};
const niceDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const monthOverlap = (monthStart, from, to) => {
  const [y, m] = monthStart.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const monthEnd = `${monthStart.slice(0, 7)}-${String(lastDay).padStart(2, "0")}`;
  return (!from || monthEnd >= from) && (!to || monthStart <= to);
};

function safeCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replaceAll('"', '""')}"`;
}

function escapeHtml(v) {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function triggerDownload(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Minimal valid PDF 1.4 generator with automatic pagination (Helvetica, ASCII safe)
function buildPdfBlob(lines) {
  const clean = (s) =>
    String(s ?? "")
      .replaceAll("₹", "INR ")
      .replace(/[^\x20-\x7E]/g, "-")
      .replaceAll("\\", "\\\\")
      .replaceAll("(", "\\(")
      .replaceAll(")", "\\)");

  const perPage = 44;
  const pages = [];
  for (let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage));
  if (!pages.length) pages.push(["Unified LMS - Reports Overview"]);

  const objects = [];
  const pageObjIds = [];
  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(""); // placeholder for Pages
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  let nextId = 5;
  pages.forEach((chunk) => {
    const contentId = nextId++;
    const pageId = nextId++;
    pageObjIds.push(pageId);

    const streamLines = ["BT", "/F2 14 Tf", "48 790 Td"];
    chunk.forEach((line, idx) => {
      const isHeading = line.startsWith("## ");
      const text = isHeading ? line.slice(3) : line;
      if (idx === 0 && !isHeading) {
        streamLines.push(`/F2 14 Tf`);
        streamLines.push(`(${clean(text)}) Tj`);
        streamLines.push("/F1 10 Tf");
      } else {
        streamLines.push(isHeading ? "/F2 11 Tf" : "/F1 9.5 Tf");
        streamLines.push("0 -16 Td");
        streamLines.push(`(${clean(text)}) Tj`);
      }
    });
    streamLines.push("ET");
    const stream = streamLines.join("\n");
    objects.push(`${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`);
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
  });

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>\nendobj\n`;

  const enc = new TextEncoder();
  const parts = ["%PDF-1.4\n"];
  let byteLen = enc.encode(parts[0]).length;
  const offsets = [0];

  for (const obj of objects) {
    offsets.push(byteLen);
    parts.push(obj);
    byteLen += enc.encode(obj).length;
  }

  const xrefStart = byteLen;
  const xref = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i < offsets.length; i++) {
    xref.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  xref.push(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);
  parts.push(xref.join(""));

  return new Blob(parts, { type: "application/pdf" });
}

function buildReportSnapshot({ scopeLabel, kpis, monthlySeries, topInstitutions, recentEnrollments }) {
  return { scopeLabel, kpis, monthlySeries, topInstitutions, recentEnrollments };
}

function exportSnapshot(format, snap) {
  const stamp = new Date().toLocaleDateString("en-CA");
  const { scopeLabel, kpis, monthlySeries, topInstitutions, recentEnrollments } = snap;

  if (format === "CSV") {
    const rows = [
      ["Unified LMS - Reports Overview", scopeLabel],
      [],
      ["Summary Metric", "Value"],
      ["Total Users", kpis.users],
      ["Institutions", kpis.institutions],
      ["Courses", kpis.courses],
      ["Enrollments", kpis.enrollments],
      ["Revenue (INR)", kpis.revenue],
      [],
      ["Month", "Registrations", "Enrollments", "Revenue (INR)"],
      ...monthlySeries.map((m) => [m.month, m.registrations, m.enrollments, m.revenue]),
      [],
      ["Top Institutions", "Courses", "Users", "Enrollments", "Revenue (INR)"],
      ...topInstitutions.map((t) => [t.institution, t.courses, t.users, t.enrollments, t.revenue]),
      [],
      ["Enrollment ID", "Student", "Course", "Institution", "Type", "Amount (INR)", "Status", "Date"],
      ...recentEnrollments.map((e) => [e.id, e.student, e.course, e.institution, e.type, e.amount, e.status, e.date]),
    ];
    const csvText = rows.map((r) => r.map(safeCell).join(",")).join("\n");
    triggerDownload(`lms-reports-${stamp}.csv`, new Blob([csvText], { type: "text/csv;charset=utf-8;" }));
    return;
  }

  if (format === "Excel") {
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="utf-8" /></head>
      <body>
        <h2>Unified LMS - Reports Overview (${escapeHtml(scopeLabel)})</h2>
        <table border="1">
          <tr><th>Total Users</th><th>Institutions</th><th>Courses</th><th>Enrollments</th><th>Revenue (INR)</th></tr>
          <tr><td>${kpis.users}</td><td>${kpis.institutions}</td><td>${kpis.courses}</td><td>${kpis.enrollments}</td><td>${kpis.revenue}</td></tr>
        </table>
        <h3>Monthly Performance</h3>
        <table border="1">
          <tr><th>Month</th><th>Registrations</th><th>Enrollments</th><th>Revenue (INR)</th></tr>
          ${monthlySeries.map((m) => `<tr><td>${escapeHtml(m.month)}</td><td>${m.registrations}</td><td>${m.enrollments}</td><td>${m.revenue}</td></tr>`).join("")}
        </table>
        <h3>Top Institutions</h3>
        <table border="1">
          <tr><th>Institution</th><th>Courses</th><th>Users</th><th>Enrollments</th><th>Revenue (INR)</th></tr>
          ${topInstitutions.map((t) => `<tr><td>${escapeHtml(t.institution)}</td><td>${t.courses}</td><td>${t.users}</td><td>${t.enrollments}</td><td>${t.revenue}</td></tr>`).join("")}
        </table>
        <h3>Recent Enrollments</h3>
        <table border="1">
          <tr><th>ID</th><th>Student</th><th>Course</th><th>Institution</th><th>Type</th><th>Amount (INR)</th><th>Status</th><th>Date</th></tr>
          ${recentEnrollments.map((e) => `<tr><td>${escapeHtml(e.id)}</td><td>${escapeHtml(e.student)}</td><td>${escapeHtml(e.course)}</td><td>${escapeHtml(e.institution)}</td><td>${escapeHtml(e.type)}</td><td>${e.amount}</td><td>${escapeHtml(e.status)}</td><td>${escapeHtml(e.date)}</td></tr>`).join("")}
        </table>
      </body></html>`;
    triggerDownload(`lms-reports-${stamp}.xls`, new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" }));
    return;
  }

  // PDF
  const lines = [
    "Unified LMS - Super Admin Reports Overview",
    `Scope: ${scopeLabel}`,
    `Generated: ${new Date().toLocaleString("en-IN")}`,
    "## Summary Metrics",
    `Total Users: ${kpis.users.toLocaleString("en-IN")} | Institutions: ${kpis.institutions} | Courses: ${kpis.courses}`,
    `Total Enrollments: ${kpis.enrollments.toLocaleString("en-IN")} | Total Revenue: ${pdfRupees(kpis.revenue)}`,
    "## Monthly Registrations & Revenue",
    ...monthlySeries.map((m) => `${m.month}: ${m.registrations} registrations, ${m.enrollments} enrollments, ${pdfRupees(m.revenue)}`),
    "## Top Institutions",
    ...topInstitutions.map((t, i) => `${i + 1}. ${t.institution} - ${t.courses} courses, ${t.users} users, ${t.enrollments} enrollments, ${pdfRupees(t.revenue)}`),
    "## Recent Enrollments",
    ...recentEnrollments.slice(0, 12).map((e) => `${e.id} | ${e.student} | ${e.course} | ${e.status} | ${e.amount ? pdfRupees(e.amount) : "Free"} | ${e.date}`),
  ];
  triggerDownload(`lms-reports-${stamp}.pdf`, buildPdfBlob(lines));
}

export default function Reports() {
  const [preset, setPreset] = useState("6m");
  const [dateFrom, setDateFrom] = useState("2026-07-01");
  const [dateTo, setDateTo] = useState("2026-12-31");
  const [institution, setInstitution] = useState("All");
  const [reportsLog, setReportsLog] = useState(INITIAL_REPORTS);
  const [toast, setToast] = useState("");

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4500);
  };

  const applyPreset = (id) => {
    setPreset(id);
    const p = PRESETS.find((x) => x.id === id);
    if (p && p.from) {
      setDateFrom(p.from);
      setDateTo(p.to);
    }
  };

  const resetFilters = () => {
    setPreset("6m");
    setDateFrom("2026-07-01");
    setDateTo("2026-12-31");
    setInstitution("All");
  };

  // Filtered monthly rows
  const filteredMonthly = useMemo(
    () =>
      MONTHLY_RAW.filter(
        (r) =>
          (institution === "All" || r.institution === institution) &&
          monthOverlap(r.date, dateFrom, dateTo)
      ),
    [institution, dateFrom, dateTo]
  );

  // Filtered courses (courses active/created up to dateTo and within range when dateFrom is set)
  const filteredCourses = useMemo(
    () =>
      COURSES_RAW.filter(
        (c) =>
          (institution === "All" || c.institution === institution) &&
          (!dateFrom || c.createdAt >= dateFrom) &&
          (!dateTo || c.createdAt <= dateTo)
      ),
    [institution, dateFrom, dateTo]
  );

  // Filtered enrollments
  const filteredEnrollments = useMemo(
    () =>
      ENROLLMENTS_RAW.filter(
        (e) =>
          (institution === "All" || e.institution === institution) &&
          (!dateFrom || e.date >= dateFrom) &&
          (!dateTo || e.date <= dateTo)
      ),
    [institution, dateFrom, dateTo]
  );

  // Summary KPIs
  const kpis = useMemo(() => {
    const users = filteredMonthly.reduce((s, r) => s + r.registrations, 0);
    const enrollments = filteredMonthly.reduce((s, r) => s + r.enrollments, 0);
    const revenue = filteredMonthly.reduce((s, r) => s + r.revenue, 0);
    const instSet = new Set(
      filteredMonthly.filter((r) => r.institution !== "Public / Individual").map((r) => r.institution)
    );
    return {
      users,
      institutions: instSet.size,
      courses: filteredCourses.length,
      enrollments,
      revenue,
    };
  }, [filteredMonthly, filteredCourses]);

  // Chart 1 & 3: Monthly User Registrations & Monthly Revenue
  const monthlySeries = useMemo(() => {
    const byMonth = new Map();
    for (const r of filteredMonthly) {
      const cur = byMonth.get(r.month) || {
        date: r.date,
        month: r.month,
        students: 0,
        instructors: 0,
        registrations: 0,
        enrollments: 0,
        revenue: 0,
      };
      cur.students += r.students;
      cur.instructors += r.instructors;
      cur.registrations += r.registrations;
      cur.enrollments += r.enrollments;
      cur.revenue += r.revenue;
      byMonth.set(r.month, cur);
    }
    return [...byMonth.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredMonthly]);

  // Chart 2: Courses by Type (Paid vs Free)
  const coursesByType = useMemo(() => {
    const paid = filteredCourses.filter((c) => c.type === "Paid").length;
    const free = filteredCourses.filter((c) => c.type === "Free").length;
    return [
      { name: "Paid Courses", value: paid },
      { name: "Free Courses", value: free },
    ].filter((d) => d.value > 0);
  }, [filteredCourses]);

  // Chart 4: Course Categories
  const categorySeries = useMemo(() => {
    const map = new Map();
    for (const c of filteredCourses) {
      const cur = map.get(c.category) || { category: c.category, courses: 0, paid: 0, free: 0 };
      cur.courses += 1;
      if (c.type === "Paid") cur.paid += 1;
      else cur.free += 1;
      map.set(c.category, cur);
    }
    return [...map.values()].sort((a, b) => b.courses - a.courses);
  }, [filteredCourses]);

  // Chart 5: Payment Status (from filtered enrollments with payments or all enrollments)
  const paymentStatusData = useMemo(() => {
    const counts = { Successful: 0, Pending: 0, Failed: 0 };
    const amounts = { Successful: 0, Pending: 0, Failed: 0 };
    for (const e of filteredEnrollments) {
      counts[e.status] = (counts[e.status] || 0) + 1;
      amounts[e.status] = (amounts[e.status] || 0) + e.amount;
    }
    return ["Successful", "Pending", "Failed"]
      .map((name) => ({ name, value: counts[name], amount: amounts[name] }))
      .filter((d) => d.value > 0);
  }, [filteredEnrollments]);

  // Table 2: Top Institutions
  const topInstitutions = useMemo(() => {
    const map = new Map();
    for (const r of filteredMonthly) {
      const cur = map.get(r.institution) || {
        institution: r.institution,
        users: 0,
        enrollments: 0,
        revenue: 0,
        courses: 0,
      };
      cur.users += r.registrations;
      cur.enrollments += r.enrollments;
      cur.revenue += r.revenue;
      map.set(r.institution, cur);
    }
    for (const c of filteredCourses) {
      const cur = map.get(c.institution) || {
        institution: c.institution,
        users: 0,
        enrollments: 0,
        revenue: 0,
        courses: 0,
      };
      cur.courses += 1;
      map.set(c.institution, cur);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [filteredMonthly, filteredCourses]);

  const maxInstRevenue = useMemo(
    () => Math.max(1, ...topInstitutions.map((t) => t.revenue)),
    [topInstitutions]
  );

  const scopeLabel = `${institution === "All" ? "All Institutions" : institution} · ${
    dateFrom ? niceDate(dateFrom) : "Start"
  } – ${dateTo ? niceDate(dateTo) : "Now"}`;

  const currentSnapshot = useMemo(
    () =>
      buildReportSnapshot({
        scopeLabel,
        kpis,
        monthlySeries,
        topInstitutions,
        recentEnrollments: filteredEnrollments,
      }),
    [scopeLabel, kpis, monthlySeries, topInstitutions, filteredEnrollments]
  );

  const handleExport = (format) => {
    exportSnapshot(format, currentSnapshot);
    const id = `RPT-2026-${String(reportsLog.length + 11).padStart(3, "0")}`;
    const newEntry = {
      id,
      title: `LMS Overview Report (${institution === "All" ? "Platform-wide" : institution})`,
      format,
      scope: scopeLabel,
      createdAt: new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      status: "Downloaded",
      downloads: 1,
      snapshot: currentSnapshot,
    };
    setReportsLog((prev) => [newEntry, ...prev]);
    notify(`Exported ${format} report (${id}).`);
  };

  const handleGenerateOnly = () => {
    const id = `RPT-2026-${String(reportsLog.length + 11).padStart(3, "0")}`;
    const newEntry = {
      id,
      title: `Custom Snapshot (${institution === "All" ? "All Institutions" : institution})`,
      format: "PDF",
      scope: scopeLabel,
      createdAt: new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      status: "Generated",
      downloads: 0,
      snapshot: currentSnapshot,
    };
    setReportsLog((prev) => [newEntry, ...prev]);
    notify(`Generated report ${id} in Reports Summary.`);
  };

  const handleRedownload = (item) => {
    exportSnapshot(item.format, item.snapshot || currentSnapshot);
    setReportsLog((prev) =>
      prev.map((r) =>
        r.id === item.id ? { ...r, status: "Downloaded", downloads: r.downloads + 1 } : r
      )
    );
    notify(`Downloaded ${item.id} (${item.format}).`);
  };

  const generatedCount = reportsLog.length;
  const downloadedCount = reportsLog.filter((r) => r.status === "Downloaded" || r.downloads > 0).length;
  const totalDownloads = reportsLog.reduce((s, r) => s + r.downloads, 0);

  return (
    <div className="rp">
      <div className="rp-top">
        <div>
          <h1>Reports Overview</h1>
          <p className="rp-sub">
            Platform analytics across users, institutions, courses, enrollments and revenue.
          </p>
        </div>
        <div className="rp-exports">
          <button type="button" className="rp-btn" onClick={handleGenerateOnly}>
            <Plus size={16} /> Generate Report
          </button>
          <button type="button" className="rp-btn" onClick={() => handleExport("CSV")}>
            <FileText size={16} /> Export CSV
          </button>
          <button type="button" className="rp-btn" onClick={() => handleExport("Excel")}>
            <FileSpreadsheet size={16} /> Export Excel
          </button>
          <button type="button" className="rp-primary" onClick={() => handleExport("PDF")}>
            <Download size={16} /> Export PDF
          </button>
        </div>
      </div>

      {toast && (
        <div className="rp-toast" role="status">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}

      {/* Working Date & Institution Filters */}
      <div className="rp-filter-card">
        <div className="rp-presets">
          <span className="rp-filter-label">
            <Calendar size={15} /> Period
          </span>
          <div className="rp-preset-pills">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`rp-pill ${preset === p.id ? "active" : ""}`}
                onClick={() => applyPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rp-filter-inputs">
          <label htmlFor="rp-from">
            From Date
            <input
              id="rp-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setPreset("custom");
                setDateFrom(e.target.value);
              }}
            />
          </label>
          <label htmlFor="rp-to">
            To Date
            <input
              id="rp-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setPreset("custom");
                setDateTo(e.target.value);
              }}
            />
          </label>
          <label htmlFor="rp-inst">
            <span className="rp-inline-lbl">
              <Filter size={13} /> Institution
            </span>
            <select
              id="rp-inst"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            >
              <option value="All">All Institutions</option>
              {INSTITUTIONS.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="rp-btn" onClick={resetFilters}>
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="rp-kpis">
        <div className="rp-kpi">
          <div className="rp-kpi-head">
            <span>Total Users</span>
            <span className="rp-ico">
              <Users size={18} />
            </span>
          </div>
          <b>{kpis.users.toLocaleString("en-IN")}</b>
          <small>New student &amp; instructor registrations</small>
        </div>
        <div className="rp-kpi">
          <div className="rp-kpi-head">
            <span>Institutions</span>
            <span className="rp-ico">
              <Building2 size={18} />
            </span>
          </div>
          <b>{kpis.institutions}</b>
          <small>{institution === "All" ? "Active onboarded partners" : institution}</small>
        </div>
        <div className="rp-kpi">
          <div className="rp-kpi-head">
            <span>Courses</span>
            <span className="rp-ico">
              <BookOpen size={18} />
            </span>
          </div>
          <b>{kpis.courses}</b>
          <small>
            {filteredCourses.filter((c) => c.type === "Paid").length} paid ·{" "}
            {filteredCourses.filter((c) => c.type === "Free").length} free
          </small>
        </div>
        <div className="rp-kpi">
          <div className="rp-kpi-head">
            <span>Enrollments</span>
            <span className="rp-ico">
              <GraduationCap size={18} />
            </span>
          </div>
          <b>{kpis.enrollments.toLocaleString("en-IN")}</b>
          <small>Course enrollments in period</small>
        </div>
        <div className="rp-kpi accent">
          <div className="rp-kpi-head">
            <span>Revenue</span>
            <span className="rp-ico">
              <IndianRupee size={18} />
            </span>
          </div>
          <b>{rupees(kpis.revenue)}</b>
          <small>Gross platform collections</small>
        </div>
      </div>

      {/* Charts Row 1: User Registrations & Monthly Revenue */}
      <div className="rp-grid-2">
        <div className="rp-card">
          <div className="rp-card-head">
            <div>
              <h2>User Registrations</h2>
              <p>Monthly student and instructor sign-ups</p>
            </div>
            <span className="rp-tag">{monthlySeries.length} months</span>
          </div>
          <div className="rp-chart">
            {monthlySeries.length ? (
              <ResponsiveContainer width="100%" height={270}>
                <AreaChart data={monthlySeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rpRegGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={NAVY2} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={NAVY2} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={LINE} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: MUTED, fontSize: 12 }} axisLine={{ stroke: LINE }} tickLine={false} />
                  <YAxis tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: `1px solid ${LINE}`, boxShadow: "0 8px 24px rgba(11,29,58,.1)" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="students"
                    name="Students"
                    stroke={NAVY}
                    strokeWidth={2.5}
                    fill="url(#rpRegGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="instructors"
                    name="Instructors"
                    stroke="#64748b"
                    strokeWidth={2}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="rp-empty">No registration data for this filter.</div>
            )}
          </div>
        </div>

        <div className="rp-card">
          <div className="rp-card-head">
            <div>
              <h2>Monthly Revenue</h2>
              <p>Revenue trend across selected period</p>
            </div>
            <span className="rp-tag">{rupees(kpis.revenue)}</span>
          </div>
          <div className="rp-chart">
            {monthlySeries.length ? (
              <ResponsiveContainer width="100%" height={270}>
                <BarChart data={monthlySeries} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={LINE} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: MUTED, fontSize: 12 }} axisLine={{ stroke: LINE }} tickLine={false} />
                  <YAxis tickFormatter={shortRupees} tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [rupees(val), "Revenue"]}
                    contentStyle={{ borderRadius: 12, border: `1px solid ${LINE}`, boxShadow: "0 8px 24px rgba(11,29,58,.1)" }}
                  />
                  <Bar dataKey="revenue" name="Revenue" fill={NAVY2} radius={[8, 8, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="rp-empty">No revenue data for this filter.</div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Course Categories, Courses by Type, Payment Status */}
      <div className="rp-grid-3">
        <div className="rp-card rp-span-wide">
          <div className="rp-card-head">
            <div>
              <h2>Course Categories</h2>
              <p>Distribution of courses across subject areas</p>
            </div>
            <span className="rp-tag">{categorySeries.length} categories</span>
          </div>
          <div className="rp-chart">
            {categorySeries.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={categorySeries} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={LINE} vertical={false} />
                  <XAxis dataKey="category" tick={{ fill: MUTED, fontSize: 11 }} axisLine={{ stroke: LINE }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: `1px solid ${LINE}`, boxShadow: "0 8px 24px rgba(11,29,58,.1)" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="paid" name="Paid" stackId="a" fill={NAVY} radius={[0, 0, 0, 0]} maxBarSize={38} />
                  <Bar dataKey="free" name="Free" stackId="a" fill="#94a3b8" radius={[8, 8, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="rp-empty">No courses match the selected filters.</div>
            )}
          </div>
        </div>

        <div className="rp-card">
          <div className="rp-card-head">
            <div>
              <h2>Courses by Type</h2>
              <p>Paid vs Free split</p>
            </div>
          </div>
          <div className="rp-chart">
            {coursesByType.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={coursesByType}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={4}
                  >
                    {coursesByType.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_TYPE_COLORS[idx % PIE_TYPE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} courses`, name]}
                    contentStyle={{ borderRadius: 12, border: `1px solid ${LINE}` }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="rp-empty">No courses in this range.</div>
            )}
          </div>
        </div>

        <div className="rp-card">
          <div className="rp-card-head">
            <div>
              <h2>Payment Status</h2>
              <p>Transaction outcome breakdown</p>
            </div>
          </div>
          <div className="rp-chart">
            {paymentStatusData.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={paymentStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={4}
                  >
                    {paymentStatusData.map((entry) => (
                      <Cell key={entry.name} fill={PIE_STATUS_COLORS[entry.name] || SLATE} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name, item) => [
                      `${val} transactions (${rupees(item?.payload?.amount || 0)})`,
                      name,
                    ]}
                    contentStyle={{ borderRadius: 12, border: `1px solid ${LINE}` }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="rp-empty">No transactions in this range.</div>
            )}
          </div>
        </div>
      </div>

      {/* Tables: Recent Enrollments & Top Institutions */}
      <div className="rp-grid-2">
        <div className="rp-card rp-table-card">
          <div className="rp-card-head">
            <div>
              <h2>Recent Enrollments</h2>
              <p>Latest learner course registrations and payment status</p>
            </div>
            <span className="rp-tag">{filteredEnrollments.length} records</span>
          </div>
          <div className="rp-scroll">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Institution</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredEnrollments.slice(0, 8).map((e) => (
                  <tr key={e.id}>
                    <td>
                      <b>{e.student}</b>
                      <small>{e.id}</small>
                    </td>
                    <td>{e.course}</td>
                    <td>{e.institution}</td>
                    <td>{e.amount ? rupees(e.amount) : "Free"}</td>
                    <td>
                      <span className={`rp-badge ${e.status}`}>{e.status}</span>
                    </td>
                    <td className="rp-nowrap">{niceDate(e.date)}</td>
                  </tr>
                ))}
                {!filteredEnrollments.length && (
                  <tr>
                    <td colSpan={6} className="rp-empty-cell">
                      No enrollments match your selected date or institution filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rp-card rp-table-card">
          <div className="rp-card-head">
            <div>
              <h2>Top Institutions</h2>
              <p>Ranked by revenue contribution in the selected period</p>
            </div>
            <span className="rp-tag">{topInstitutions.length} entries</span>
          </div>
          <div className="rp-scroll">
            <table>
              <thead>
                <tr>
                  <th>Institution</th>
                  <th>Courses</th>
                  <th>Users</th>
                  <th>Enrollments</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {topInstitutions.map((t, i) => (
                  <tr key={t.institution}>
                    <td>
                      <b>
                        #{i + 1} {t.institution}
                      </b>
                      <div className="rp-bar-track">
                        <div
                          className="rp-bar-fill"
                          style={{ width: `${Math.round((t.revenue / maxInstRevenue) * 100)}%` }}
                        />
                      </div>
                    </td>
                    <td>{t.courses}</td>
                    <td>{t.users.toLocaleString("en-IN")}</td>
                    <td>{t.enrollments.toLocaleString("en-IN")}</td>
                    <td className="rp-nowrap">
                      <b>{rupees(t.revenue)}</b>
                    </td>
                  </tr>
                ))}
                {!topInstitutions.length && (
                  <tr>
                    <td colSpan={5} className="rp-empty-cell">
                      No institution data available for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Reports Summary (Generated & Downloaded Reports) */}
      <div className="rp-card rp-table-card">
        <div className="rp-card-head">
          <div>
            <h2>Reports Summary</h2>
            <p>History of generated and downloaded Super Admin reports</p>
          </div>
          <div className="rp-summary-stats">
            <span className="rp-stat-pill">
              Generated: <b>{generatedCount}</b>
            </span>
            <span className="rp-stat-pill">
              Downloaded Reports: <b>{downloadedCount}</b> ({totalDownloads} total downloads)
            </span>
          </div>
        </div>
        <div className="rp-scroll">
          <table>
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Report Name</th>
                <th>Filter Scope</th>
                <th>Format</th>
                <th>Generated At</th>
                <th>Status</th>
                <th>Downloads</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reportsLog.map((r) => (
                <tr key={r.id}>
                  <td className="rp-nowrap">
                    <b>{r.id}</b>
                  </td>
                  <td>{r.title}</td>
                  <td>{r.scope}</td>
                  <td>
                    <span className="rp-fmt">{r.format}</span>
                  </td>
                  <td className="rp-nowrap">{r.createdAt}</td>
                  <td>
                    <span className={`rp-badge ${r.status}`}>{r.status}</span>
                  </td>
                  <td>{r.downloads}</td>
                  <td>
                    <button
                      type="button"
                      className="rp-dl-btn"
                      onClick={() => handleRedownload(r)}
                    >
                      <Download size={14} /> Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
