import { useCallback, useEffect, useMemo, useState } from "react";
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
import api from "../../services/api";

const NAVY = "#5b21b6";
const NAVY2 = "#7c3aed";
const SLATE = "#64748b";
const MUTED = "#64748b";
const LINE = "#e9e5f2";

const PIE_TYPE_COLORS = ["#5b21b6", "#94a3b8"];
const PIE_STATUS_COLORS = {
  Successful: "#15803d",
  Pending: "#d97706",
  Failed: "#dc2626",
  Refunded: "#64748b",
};

const TOOLTIP_STYLE = {
  background: "#ffffff",
  border: "1px solid #e9e5f2",
  borderRadius: 12,
  color: "#1f2937",
};

const isoDay = (d) => d.toISOString().slice(0, 10);
const daysAgoIso = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return isoDay(d);
};
const monthsAgoIso = (months) => {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return isoDay(d);
};
const currentQuarterStartIso = () => {
  const now = new Date();
  const qStartMonth = Math.floor(now.getMonth() / 3) * 3;
  return isoDay(new Date(Date.UTC(now.getFullYear(), qStartMonth, 1)));
};

const PRESETS = [
  { id: "all", label: "All Time", from: "", to: "" },
  { id: "6m", label: "Last 6 Months", from: monthsAgoIso(6), to: isoDay(new Date()) },
  { id: "q4", label: "This Quarter", from: currentQuarterStartIso(), to: isoDay(new Date()) },
  { id: "30d", label: "Last 30 Days", from: daysAgoIso(30), to: isoDay(new Date()) },
  { id: "custom", label: "Custom", from: "", to: "" },
];

const rupees = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");
const pdfRupees = (n) => "INR " + Math.round(Number(n) || 0).toLocaleString("en-IN");
const shortRupees = (n) => {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
};
const niceDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "–";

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
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("");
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
        streamLines.push("/F2 14 Tf");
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
      ["Month", "Registrations", "Revenue (INR)"],
      ...monthlySeries.map((m) => [m.month, m.registrations, m.revenue]),
      [],
      ["Top Institutions", "Courses", "Users", "Revenue (INR)"],
      ...topInstitutions.map((t) => [t.name, t.courses, t.students + t.teachers, t.revenue]),
      [],
      ["Enrollment ID", "Student", "Course", "Institution", "Type", "Amount (INR)", "Date"],
      ...recentEnrollments.map((e) => [e.id, e.student, e.course, e.institution, e.type, e.amount, e.date]),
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
          <tr><th>Month</th><th>Registrations</th><th>Revenue (INR)</th></tr>
          ${monthlySeries.map((m) => `<tr><td>${escapeHtml(m.month)}</td><td>${m.registrations}</td><td>${m.revenue}</td></tr>`).join("")}
        </table>
        <h3>Top Institutions</h3>
        <table border="1">
          <tr><th>Institution</th><th>Courses</th><th>Users</th><th>Revenue (INR)</th></tr>
          ${topInstitutions.map((t) => `<tr><td>${escapeHtml(t.name)}</td><td>${t.courses}</td><td>${t.students + t.teachers}</td><td>${t.revenue}</td></tr>`).join("")}
        </table>
        <h3>Recent Enrollments</h3>
        <table border="1">
          <tr><th>ID</th><th>Student</th><th>Course</th><th>Institution</th><th>Type</th><th>Amount (INR)</th><th>Date</th></tr>
          ${recentEnrollments.map((e) => `<tr><td>${escapeHtml(e.id)}</td><td>${escapeHtml(e.student)}</td><td>${escapeHtml(e.course)}</td><td>${escapeHtml(e.institution)}</td><td>${escapeHtml(e.type)}</td><td>${e.amount}</td><td>${escapeHtml(e.date)}</td></tr>`).join("")}
        </table>
      </body></html>`;
    triggerDownload(`lms-reports-${stamp}.xls`, new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" }));
    return;
  }

  const lines = [
    "Unified LMS - Super Admin Reports Overview",
    `Scope: ${scopeLabel}`,
    `Generated: ${new Date().toLocaleString("en-IN")}`,
    "## Summary Metrics",
    `Total Users: ${kpis.users.toLocaleString("en-IN")} | Institutions: ${kpis.institutions} | Courses: ${kpis.courses}`,
    `Total Enrollments: ${kpis.enrollments.toLocaleString("en-IN")} | Total Revenue: ${pdfRupees(kpis.revenue)}`,
    "## Monthly Registrations & Revenue",
    ...monthlySeries.map((m) => `${m.month}: ${m.registrations} registrations, ${pdfRupees(m.revenue)}`),
    "## Top Institutions",
    ...topInstitutions.map((t, i) => `${i + 1}. ${t.name} - ${t.courses} courses, ${t.students + t.teachers} users, ${pdfRupees(t.revenue)}`),
    "## Recent Enrollments",
    ...recentEnrollments.slice(0, 12).map((e) => `${e.id} | ${e.student} | ${e.course} | ${e.amount ? pdfRupees(e.amount) : "Free"} | ${e.date}`),
  ];
  triggerDownload(`lms-reports-${stamp}.pdf`, buildPdfBlob(lines));
}

export default function Reports() {
  const [preset, setPreset] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [institutionsList, setInstitutionsList] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportsLog, setReportsLog] = useState([]);
  const [toast, setToast] = useState("");

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4500);
  };

  useEffect(() => {
    api
      .get("/superadmin/organizations", { params: { limit: 100 } })
      .then((res) => setInstitutionsList(res.data?.data || []))
      .catch(() => {});
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (dateFrom) params.from = dateFrom;
      if (dateTo) params.to = dateTo;
      if (institutionId) params.institutionId = institutionId;
      const res = await api.get("/superadmin/reports/overview", { params });
      setOverview(res.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load reports from PostgreSQL.");
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, institutionId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const applyPreset = (id) => {
    setPreset(id);
    const p = PRESETS.find((x) => x.id === id);
    if (p && id !== "custom") {
      setDateFrom(p.from);
      setDateTo(p.to);
    }
  };

  const resetFilters = () => {
    setPreset("all");
    setDateFrom("");
    setDateTo("");
    setInstitutionId("");
  };

  const kpis = useMemo(
    () => ({
      users: overview?.summary?.totalUsers ?? 0,
      institutions: overview?.summary?.totalInstitutions ?? 0,
      courses: overview?.summary?.totalCourses ?? 0,
      enrollments: overview?.summary?.totalEnrollments ?? 0,
      revenue: overview?.summary?.totalRevenue ?? 0,
    }),
    [overview]
  );

  const monthlySeries = useMemo(() => {
    const regMap = new Map((overview?.users?.monthlyTrend || []).map((m) => [m.month, m]));
    const revMap = new Map((overview?.revenue?.monthlyRevenue || []).map((m) => [m.month, m]));
    const months = [...new Set([...regMap.keys(), ...revMap.keys()])].sort();
    return months.map((m) => ({
      month: m,
      students: regMap.get(m)?.students ?? 0,
      instructors: regMap.get(m)?.instructors ?? 0,
      registrations: regMap.get(m)?.total ?? 0,
      revenue: revMap.get(m)?.revenue ?? 0,
    }));
  }, [overview]);

  const coursesByType = useMemo(() => {
    const paid = overview?.courses?.byType?.PAID ?? 0;
    const free = overview?.courses?.byType?.FREE ?? 0;
    return [
      { name: "Paid Courses", value: paid },
      { name: "Free Courses", value: free },
    ].filter((d) => d.value > 0);
  }, [overview]);

  const categorySeries = useMemo(() => overview?.courses?.byCategory || [], [overview]);

  const paymentStatusData = useMemo(() => {
    const byStatus = overview?.revenue?.byStatus || {};
    const labelMap = { SUCCESSFUL: "Successful", PENDING: "Pending", FAILED: "Failed", REFUNDED: "Refunded" };
    return Object.entries(byStatus)
      .filter(([, v]) => v.count > 0)
      .map(([k, v]) => ({ name: labelMap[k] || k, value: v.count, amount: v.amount }));
  }, [overview]);

  const topInstitutions = useMemo(
    () => [...(overview?.institutions || [])].sort((a, b) => b.revenue - a.revenue),
    [overview]
  );

  const maxInstRevenue = useMemo(
    () => Math.max(1, ...topInstitutions.map((t) => t.revenue || 0)),
    [topInstitutions]
  );

  const recentEnrollments = useMemo(
    () =>
      (overview?.recentEnrollments || []).map((e) => ({
        id: e.id.slice(0, 8).toUpperCase(),
        student: e.student?.name || "Learner",
        course: e.course?.title || "Course",
        institution: e.course?.institution?.name || "Public / Individual",
        type: e.course?.type === "FREE" ? "Free" : "Paid",
        amount: e.course?.type === "FREE" ? 0 : Number(e.course?.price || 0),
        date: e.enrolledAt ? String(e.enrolledAt).slice(0, 10) : "",
      })),
    [overview]
  );

  const selectedInstName =
    institutionsList.find((i) => i.id === institutionId)?.name || "All Institutions";
  const scopeLabel = `${selectedInstName} · ${dateFrom ? niceDate(dateFrom) : "Start"} – ${
    dateTo ? niceDate(dateTo) : "Now"
  }`;

  const currentSnapshot = useMemo(
    () => ({ scopeLabel, kpis, monthlySeries, topInstitutions, recentEnrollments }),
    [scopeLabel, kpis, monthlySeries, topInstitutions, recentEnrollments]
  );

  const handleExport = (format) => {
    exportSnapshot(format, currentSnapshot);
    const id = `RPT-${new Date().getFullYear()}-${String(reportsLog.length + 1).padStart(3, "0")}`;
    const newEntry = {
      id,
      title: `LMS Overview Report (${selectedInstName})`,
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
    const id = `RPT-${new Date().getFullYear()}-${String(reportsLog.length + 1).padStart(3, "0")}`;
    const newEntry = {
      id,
      title: `Custom Snapshot (${selectedInstName})`,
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
      prev.map((r) => (r.id === item.id ? { ...r, status: "Downloaded", downloads: r.downloads + 1 } : r))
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
          <p className="rp-sub">Live PostgreSQL analytics across users, institutions, courses, enrollments and revenue.</p>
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
      {error && (
        <div className="rp-toast" role="alert" style={{ background: "#fef2f2", borderColor: "#fecaca", color: "#b91c1c" }}>
          {error}
        </div>
      )}

      <div className="rp-filter-card">
        <div className="rp-presets">
          <span className="rp-filter-label"><Calendar size={15} /> Period</span>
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
            <span className="rp-inline-lbl"><Filter size={13} /> Institution</span>
            <select id="rp-inst" value={institutionId} onChange={(e) => setInstitutionId(e.target.value)}>
              <option value="">All Institutions</option>
              {institutionsList.map((inst) => (
                <option key={inst.id} value={inst.id}>{inst.name}</option>
              ))}
            </select>
          </label>
          <button type="button" className="rp-btn" onClick={resetFilters}>
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </div>

      {loading && !overview ? (
        <div className="rp-empty">Loading live PostgreSQL reports...</div>
      ) : (
        <>
          <div className="rp-kpis">
            <div className="rp-kpi">
              <div className="rp-kpi-head"><span>Total Users</span><span className="rp-ico"><Users size={18} /></span></div>
              <b>{kpis.users.toLocaleString("en-IN")}</b>
              <small>Registered platform accounts</small>
            </div>
            <div className="rp-kpi">
              <div className="rp-kpi-head"><span>Institutions</span><span className="rp-ico"><Building2 size={18} /></span></div>
              <b>{kpis.institutions}</b>
              <small>{selectedInstName}</small>
            </div>
            <div className="rp-kpi">
              <div className="rp-kpi-head"><span>Courses</span><span className="rp-ico"><BookOpen size={18} /></span></div>
              <b>{kpis.courses}</b>
              <small>{overview?.courses?.byType?.PAID ?? 0} paid · {overview?.courses?.byType?.FREE ?? 0} free</small>
            </div>
            <div className="rp-kpi">
              <div className="rp-kpi-head"><span>Enrollments</span><span className="rp-ico"><GraduationCap size={18} /></span></div>
              <b>{kpis.enrollments.toLocaleString("en-IN")}</b>
              <small>Course enrollments in period</small>
            </div>
            <div className="rp-kpi accent">
              <div className="rp-kpi-head"><span>Revenue</span><span className="rp-ico"><IndianRupee size={18} /></span></div>
              <b>{rupees(kpis.revenue)}</b>
              <small>Verified successful payments</small>
            </div>
          </div>

          <div className="rp-grid-2">
            <div className="rp-card">
              <div className="rp-card-head">
                <div><h2>User Registrations</h2><p>Monthly student and instructor sign-ups</p></div>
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
                      <YAxis allowDecimals={false} tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Area type="monotone" dataKey="students" name="Students" stroke={NAVY} strokeWidth={2.5} fill="url(#rpRegGrad)" />
                      <Area type="monotone" dataKey="instructors" name="Instructors" stroke="#64748b" strokeWidth={2} fill="transparent" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="rp-empty">No registration data for this filter.</div>
                )}
              </div>
            </div>

            <div className="rp-card">
              <div className="rp-card-head">
                <div><h2>Monthly Revenue</h2><p>Verified revenue trend across selected period</p></div>
                <span className="rp-tag">{rupees(kpis.revenue)}</span>
              </div>
              <div className="rp-chart">
                {monthlySeries.some((m) => m.revenue > 0) ? (
                  <ResponsiveContainer width="100%" height={270}>
                    <BarChart data={monthlySeries} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={LINE} vertical={false} />
                      <XAxis dataKey="month" tick={{ fill: MUTED, fontSize: 12 }} axisLine={{ stroke: LINE }} tickLine={false} />
                      <YAxis tickFormatter={shortRupees} tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip formatter={(val) => [rupees(val), "Revenue"]} contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="revenue" name="Revenue" fill={NAVY2} radius={[8, 8, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="rp-empty">No revenue transactions recorded yet.</div>
                )}
              </div>
            </div>
          </div>

          <div className="rp-grid-3">
            <div className="rp-card rp-span-wide">
              <div className="rp-card-head">
                <div><h2>Course Categories</h2><p>Distribution of courses across subject areas</p></div>
                <span className="rp-tag">{categorySeries.length} categories</span>
              </div>
              <div className="rp-chart">
                {categorySeries.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={categorySeries} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={LINE} vertical={false} />
                      <XAxis dataKey="category" tick={{ fill: MUTED, fontSize: 11 }} axisLine={{ stroke: LINE }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="paid" name="Paid" stackId="a" fill={NAVY} maxBarSize={38} />
                      <Bar dataKey="free" name="Free" stackId="a" fill="#a78bfa" radius={[8, 8, 0, 0]} maxBarSize={38} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="rp-empty">No courses created yet.</div>
                )}
              </div>
            </div>

            <div className="rp-card">
              <div className="rp-card-head"><div><h2>Courses by Type</h2><p>Paid vs Free split</p></div></div>
              <div className="rp-chart">
                {coursesByType.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={coursesByType} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={56} outerRadius={86} paddingAngle={4}>
                        {coursesByType.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_TYPE_COLORS[idx % PIE_TYPE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val, name) => [`${val} courses`, name]} contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="rp-empty">No courses in this range.</div>
                )}
              </div>
            </div>

            <div className="rp-card">
              <div className="rp-card-head"><div><h2>Payment Status</h2><p>Transaction outcome breakdown</p></div></div>
              <div className="rp-chart">
                {paymentStatusData.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={paymentStatusData} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={56} outerRadius={86} paddingAngle={4}>
                        {paymentStatusData.map((entry) => (
                          <Cell key={entry.name} fill={PIE_STATUS_COLORS[entry.name] || SLATE} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val, name, item) => [`${val} transactions (${rupees(item?.payload?.amount || 0)})`, name]} contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="rp-empty">No transactions in this range.</div>
                )}
              </div>
            </div>
          </div>

          <div className="rp-grid-2">
            <div className="rp-card rp-table-card">
              <div className="rp-card-head">
                <div><h2>Recent Enrollments</h2><p>Latest learner course enrollments in PostgreSQL</p></div>
                <span className="rp-tag">{recentEnrollments.length} records</span>
              </div>
              <div className="rp-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Course</th>
                      <th>Institution</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentEnrollments.map((e) => (
                      <tr key={e.id + e.date}>
                        <td><b>{e.student}</b><small>{e.id}</small></td>
                        <td>{e.course}</td>
                        <td>{e.institution}</td>
                        <td>{e.type}</td>
                        <td>{e.amount ? rupees(e.amount) : "Free"}</td>
                        <td className="rp-nowrap">{niceDate(e.date)}</td>
                      </tr>
                    ))}
                    {!recentEnrollments.length && (
                      <tr><td colSpan={6} className="rp-empty-cell">No course enrollments recorded yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rp-card rp-table-card">
              <div className="rp-card-head">
                <div><h2>Top Institutions</h2><p>Ranked by revenue contribution in PostgreSQL</p></div>
                <span className="rp-tag">{topInstitutions.length} entries</span>
              </div>
              <div className="rp-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Institution</th>
                      <th>Courses</th>
                      <th>Users</th>
                      <th>Plan</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topInstitutions.map((t, i) => (
                      <tr key={t.id}>
                        <td>
                          <b>#{i + 1} {t.name}</b>
                          <div className="rp-bar-track">
                            <div className="rp-bar-fill" style={{ width: `${Math.round((t.revenue / maxInstRevenue) * 100)}%` }} />
                          </div>
                        </td>
                        <td>{t.courses}</td>
                        <td>{(t.students + t.teachers).toLocaleString("en-IN")}</td>
                        <td>{t.currentPlan || "None"}</td>
                        <td className="rp-nowrap"><b>{rupees(t.revenue)}</b></td>
                      </tr>
                    ))}
                    {!topInstitutions.length && (
                      <tr><td colSpan={5} className="rp-empty-cell">No institutions found in database.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="rp-card rp-table-card">
            <div className="rp-card-head">
              <div><h2>Reports Summary</h2><p>Session export and generation log</p></div>
              <div className="rp-summary-stats">
                <span className="rp-stat-pill">Generated: <b>{generatedCount}</b></span>
                <span className="rp-stat-pill">Downloaded Reports: <b>{downloadedCount}</b> ({totalDownloads} total downloads)</span>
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
                      <td className="rp-nowrap"><b>{r.id}</b></td>
                      <td>{r.title}</td>
                      <td>{r.scope}</td>
                      <td><span className="rp-fmt">{r.format}</span></td>
                      <td className="rp-nowrap">{r.createdAt}</td>
                      <td><span className={`rp-badge ${r.status}`}>{r.status}</span></td>
                      <td>{r.downloads}</td>
                      <td>
                        <button type="button" className="rp-dl-btn" onClick={() => handleRedownload(r)}>
                          <Download size={14} /> Download
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!reportsLog.length && (
                    <tr><td colSpan={8} className="rp-empty-cell">Click Generate Report or Export PDF / Excel / CSV to create a report from PostgreSQL data.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
