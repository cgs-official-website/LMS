import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_SUPPORT_REPORTS, INSTITUTION_ADMINS } from "../data/supportData";

const STORAGE_KEY = "lms_support_reports_v1";
const SupportContext = createContext(null);

const todayIso = () => new Date().toLocaleDateString("en-CA");

export function SupportProvider({ children }) {
  const [reports, setReports] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {
      /* fallback to initial dummy data */
    }
    return INITIAL_SUPPORT_REPORTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    } catch {
      /* ignore quota or storage restrictions */
    }
  }, [reports]);

  const submitReport = useCallback((payload) => {
    const newReport = {
      id: `REP-2026-${String(101 + reports.length).padStart(3, "0")}`,
      institution: payload.institution,
      adminName: payload.adminName,
      adminEmail: payload.adminEmail,
      category: payload.category,
      subject: payload.subject,
      description: payload.description,
      priority: payload.priority,
      date: todayIso(),
      status: "Open",
      attachments: payload.attachments || [],
      replies: [],
    };
    setReports((prev) => [newReport, ...prev]);
    return newReport;
  }, [reports.length]);

  const updateReportReview = useCallback((id, { status, replyText, author = "Super Admin" }) => {
    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextReplies = replyText?.trim()
          ? [
              ...r.replies,
              {
                id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                author,
                text: replyText.trim(),
                date: todayIso(),
              },
            ]
          : r.replies;
        return {
          ...r,
          status: status || r.status,
          replies: nextReplies,
        };
      })
    );
  }, []);

  const value = useMemo(
    () => ({
      reports,
      institutionAdmins: INSTITUTION_ADMINS,
      submitReport,
      updateReportReview,
    }),
    [reports, submitReport, updateReportReview]
  );

  return <SupportContext.Provider value={value}>{children}</SupportContext.Provider>;
}

export function useSupport() {
  const ctx = useContext(SupportContext);
  if (!ctx) throw new Error("useSupport must be used inside <SupportProvider>");
  return ctx;
}
