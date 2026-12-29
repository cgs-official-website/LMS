import { useCallback, useEffect, useState } from "react";
import { instructorApi } from "../../services/instructorApi";

const STATUS = {
  DRAFT: ["Draft (not sent)", "#6b7280"],
  PENDING: ["Waiting for Super Admin approval", "#b45309"],
  PUBLISHED: ["Approved by Super Admin", "#16a34a"],
  REJECTED: ["Rejected by Super Admin", "#dc2626"],
  CHANGES_REQUESTED: ["Super Admin asked for changes", "#dc2626"],
  ARCHIVED: ["Archived", "#6b7280"],
};

const asList = (value, key) => (Array.isArray(value) ? value : value?.[key] || []);
const errorText = (e) => e.response?.data?.message || e.message || "Request failed";

export function useCloudCourses(enabled) {
  const [courses, setCourses] = useState([]);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      const [c, n] = await Promise.all([instructorApi.listCourses(), instructorApi.getNotifications()]);
      setCourses(asList(c, "courses"));
      setMessages(asList(n, "notifications"));
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, [enabled]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, [refresh]);

  return { courses, messages, error, refresh };
}

export function RequestMessages({ cloud }) {
  const pending = cloud.courses.filter((c) => c.status === "PENDING");
  if (pending.length === 0) return null;
  return (
    <div className="box">
      <h3>My request messages</h3>
      {pending.map((c) => (
        <p key={c.id} style={{ color: "#b45309", fontWeight: 700 }}>
          "{c.title}": Request sent to Super Admin. Waiting for approval.
        </p>
      ))}
    </div>
  );
}

export function CloudRequests({ cloud }) {
  const approvals = cloud.messages.filter((m) => m.title?.startsWith("Course Approved"));
  return (
    <>
      {cloud.error && <p className="box" style={{ color: "#dc2626" }}>{cloud.error}</p>}
      {approvals.length > 0 && (
        <div className="box">
          <h3>Approval messages</h3>
          {approvals.map((m) => <p key={m.id} style={{ color: "#16a34a", fontWeight: 700 }}>{m.message}</p>)}
        </div>
      )}
      <div className="box">
        <h3>Your courses</h3>
        {cloud.courses.length === 0 && <p>No courses yet.</p>}
        {cloud.courses.map((c) => {
          const [text, color] = STATUS[c.status] || [c.status, "#6b7280"];
          return (
            <div className="row" key={c.id}>
              <span><b>{c.title}</b><br /><small>{c.category} · {c.price ? `₹${c.price}` : "Free"}</small></span>
              <span style={{ color, fontWeight: 700 }}>{text}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function CreateCloudCourse({ categories, onSent }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget));
    const description = [
      v.about,
      `Weekly outline:\n${v.outline}`,
      `Video link: ${v.video}`,
      `PDF notes link: ${v.pdf}`,
    ].join("\n\n");
    setBusy(true);
    setError("");
    try {
      await instructorApi.createCourse({
        title: v.title,
        description,
        category: v.category,
        price: Number(v.price),
        durationHours: Number(v.hours),
        status: "PENDING",
      });
      await onSent();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form className="box" onSubmit={submit}>
      <label>Course name<input name="title" minLength="3" required /></label>
      <label>Category<select name="category">{categories.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label>Price in ₹ (0 = free)<input name="price" type="number" min="0" defaultValue="0" required /></label>
      <label>Duration in hours<input name="hours" type="number" min="1" defaultValue="10" required /></label>
      <label>Video link<input name="video" type="url" required /></label>
      <label>PDF notes link<input name="pdf" type="url" required /></label>
      <label>About<textarea name="about" required /></label>
      <label>Weekly outline<textarea name="outline" required /></label>
      {error && <p style={{ color: "#dc2626" }}>{error}</p>}
      <button disabled={busy}>{busy ? "Sending..." : "Send for approval"}</button>
    </form>
  );
}
