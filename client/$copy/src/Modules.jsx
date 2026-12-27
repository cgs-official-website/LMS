import { useState } from "react";
import "./theme.css";

const FORMS = {
  Wishlist: ["Course name", "Reason"],
  "My Skills & Competencies": ["Skill name", "Level (Beginner / Intermediate / Advanced)"],
  "Learning Goals & Milestones": ["Goal", "Target date:date"],
  Examinations: ["Course name", "Exam date:date", "Preferred exam centre"],
  "Results & Progress": ["Course name", "Marks:number", "Remarks"],
  "Personal Study Planner": ["Subject", "Study date:date", "Time:time"],
  "My Packages": ["Package name", "Start date:date"],
  "Payment History": ["Course name", "Amount:number", "Paid date:date"],
  "Feedback & Suggestions": ["Subject", "Message:area"],
  "Help & Support": ["Problem title", "Describe the problem:area"],
  "Account Settings": ["Full name", "Phone:tel"],
  "Notification Preferences": ["Email alerts (Yes / No)", "Class reminders (Yes / No)"],
  "Learning Preferences": ["Preferred language", "Daily study hours:number"],
  "Privacy Settings": ["Show my profile (Yes / No)"],
};
const SETTINGS = ["Account Settings", "Notification Preferences", "Learning Preferences", "Privacy Settings"];

function SupportArt() {
  return (
    <svg viewBox="0 0 240 150" width="240" role="img" aria-label="Support">
      <circle cx="120" cy="75" r="70" fill="#e0e7ff" />
      <circle cx="120" cy="62" r="28" fill="#fcd9b6" />
      <path d="M72 140c4-34 24-46 48-46s44 12 48 46z" fill="#4f46e5" />
      <path d="M88 64c0-44 64-44 64 0" fill="none" stroke="#0f766e" strokeWidth="6" />
      <rect x="82" y="58" width="12" height="24" rx="6" fill="#0f766e" />
      <rect x="146" y="58" width="12" height="24" rx="6" fill="#0f766e" />
      <path d="M152 80q-4 16-24 14" fill="none" stroke="#0f766e" strokeWidth="4" />
    </svg>
  );
}

function FormBox({ title, user }) {
  const key = `lms-${user}-${title}`;
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
  });
  const fields = (FORMS[title] || ["Title", "Details:area"]).map((f) => f.split(":"));
  const save = (next) => { setItems(next); localStorage.setItem(key, JSON.stringify(next)); };
  const submit = (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    save([{ id: Date.now(), values }, ...items]);
    e.currentTarget.reset();
  };

  return (
    <div className="mod">
      <form className="box" onSubmit={submit}>
        <h3>{title}</h3>
        {fields.map(([label, type = "text"]) => (
          <label key={label}>
            {label}
            {type === "area" ? <textarea name={label} required /> : <input name={label} type={type} required />}
          </label>
        ))}
        <button>Save</button>
      </form>
      <div className="box">
        <h3>Saved records ({items.length})</h3>
        {items.length === 0 && <p>Fill the form and click Save. Your records appear here.</p>}
        {items.map((item) => (
          <div className="record" key={item.id}>
            <div>{Object.entries(item.values).map(([k, v]) => <p key={k}><b>{k}:</b> {v}</p>)}</div>
            <button className="ghost" onClick={() => save(items.filter((x) => x.id !== item.id))}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Modules({ page, user }) {
  const [tab, setTab] = useState(SETTINGS[0]);
  if (page === "Settings") {
    return (
      <>
        <div className="subtabs">
          {SETTINGS.map((s) => <button key={s} className={s === tab ? "" : "ghost"} onClick={() => setTab(s)}>{s}</button>)}
        </div>
        <FormBox key={tab} title={tab} user={user} />
      </>
    );
  }
  return (
    <>
      {page === "Help & Support" && (
        <div className="box support"><SupportArt /><div><h3>How can we help you?</h3><p>Write your problem below and save it.</p></div></div>
      )}
      <FormBox key={page} title={page} user={user} />
    </>
  );
}