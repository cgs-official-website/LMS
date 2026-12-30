import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";
import { useNotifications } from "./NotificationContext";

const SupportContext = createContext(null);

const STATUS_LABELS = {
  OPEN: "Open",
  IN_REVIEW: "In Review",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const PRIORITY_LABELS = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

const SUBMITTER_ROLE_LABELS = {
  INSTITUTION_ADMIN: "Institution Admin",
  INSTRUCTOR: "Instructor",
  TEACHER: "Instructor",
};

export function normalizeSupportReport(r) {
  const roleLabel = SUBMITTER_ROLE_LABELS[r.submittedBy?.role] || "";
  const isInstructor = ["INSTRUCTOR", "TEACHER"].includes(r.submittedBy?.role);
  return {
    id: r.id,
    reportCode: r.reportCode,
    institutionId: r.institutionId || null,
    institution: r.institution?.name || (isInstructor ? "Independent Instructor" : "Independent"),
    submittedRole: r.submittedBy?.role || "",
    submittedRoleLabel: roleLabel,
    adminName: r.submittedBy?.name || roleLabel || "Submitter",
    adminEmail: r.submittedBy?.email || "",
    category: r.category,
    subject: r.subject,
    description: r.description,
    priority: PRIORITY_LABELS[r.priority] || r.priority || "Medium",
    date: r.createdAt ? String(r.createdAt).slice(0, 10) : "",
    createdAt: r.createdAt || "",
    status: STATUS_LABELS[r.status] || r.status || "Open",
    attachmentCount: r._count?.attachments ?? (Array.isArray(r.attachments) ? r.attachments.length : 0),
    attachments: Array.isArray(r.attachments)
      ? r.attachments.map((a) => ({
          id: a.id,
          name: a.fileName,
          type: a.mimeType,
          size: a.sizeBytes,
          dataUrl: a.fileUrl?.startsWith("data:") ? a.fileUrl : undefined,
          fileUrl: a.fileUrl,
        }))
      : [],
    replies: Array.isArray(r.replies)
      ? r.replies.map((m) => ({
          id: m.id,
          author: m.author?.name || "Super Admin",
          text: m.message,
          date: m.createdAt ? String(m.createdAt).slice(0, 10) : "",
          createdAt: m.createdAt || "",
        }))
      : [],
  };
}

export function SupportProvider({ children }) {
  const { user } = useAuth();
  const { liveTick } = useNotifications();
  const [reports, setReports] = useState([]);
  const [institutionAdmins, setInstitutionAdmins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshReports = useCallback(
    async (scope = "auto") => {
      if (!user) {
        setReports([]);
        setInstitutionAdmins([]);
        return;
      }

      const mode =
        scope !== "auto"
          ? scope
          : user.role === "SUPER_ADMIN"
          ? "superadmin"
          : user.role === "INSTITUTION_ADMIN"
          ? "institution"
          : null;

      if (!mode) {
        setReports([]);
        return;
      }

      setLoading(true);
      setError("");
      try {
        if (mode === "superadmin" && user.role === "SUPER_ADMIN") {
          const res = await api.get("/superadmin/support", { params: { limit: 100 } });
          setReports((res.data?.data || []).map(normalizeSupportReport));
        } else {
          const [metaRes, repRes] = await Promise.all([
            api.get("/institution-admin/support/meta"),
            api.get("/institution-admin/support"),
          ]);
          setInstitutionAdmins(metaRes.data?.institutions || []);
          setReports((repRes.data?.data || []).map(normalizeSupportReport));
        }
      } catch (err) {
        setError(err.response?.data?.message || err.message || "Failed to load support reports.");
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    refreshReports("auto");
  }, [refreshReports, liveTick]);

  const fetchReportDetails = useCallback(async (id) => {
    const res = await api.get(`/superadmin/support/${id}`);
    const detailed = normalizeSupportReport(res.data?.data);
    setReports((prev) => prev.map((r) => (r.id === id ? detailed : r)));
    return detailed;
  }, []);

  const submitReport = useCallback(async (payload) => {
    const res = await api.post("/institution-admin/support", {
      institutionId: payload.institutionId,
      category: payload.category,
      priority: String(payload.priority || "MEDIUM").toUpperCase(),
      subject: payload.subject,
      description: payload.description,
      attachments: (payload.attachments || []).map((a) => ({
        fileName: a.name,
        mimeType: a.type || "application/octet-stream",
        sizeBytes: Number(a.size || 0),
        fileUrl: a.dataUrl || a.fileUrl || a.name,
      })),
    });
    const created = normalizeSupportReport(res.data?.data);
    setReports((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateReportReview = useCallback(async (id, { status, replyText }) => {
    const nextStatus = status ? String(status).trim().toUpperCase().replace(/\s+/g, "_") : undefined;
    let res;
    if (replyText?.trim()) {
      res = await api.post(`/superadmin/support/${id}/replies`, {
        message: replyText.trim(),
        status: nextStatus,
      });
    } else if (nextStatus) {
      res = await api.patch(`/superadmin/support/${id}/status`, { status: nextStatus });
    } else {
      return null;
    }
    const updated = normalizeSupportReport(res.data?.data);
    setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
    return updated;
  }, []);

  const value = useMemo(
    () => ({
      reports,
      institutionAdmins,
      loading,
      error,
      refreshReports,
      fetchReportDetails,
      submitReport,
      updateReportReview,
    }),
    [reports, institutionAdmins, loading, error, refreshReports, fetchReportDetails, submitReport, updateReportReview]
  );

  return <SupportContext.Provider value={value}>{children}</SupportContext.Provider>;
}

export function useSupport() {
  const ctx = useContext(SupportContext);
  if (!ctx) throw new Error("useSupport must be used inside <SupportProvider>");
  return ctx;
}
