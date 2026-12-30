import { useEffect, useState } from "react";
import api from "../../services/api";
import "../../styles/institution-setup.css";

function Choose({ name, label, options }) {
  return (
    <label>
      {label}
      <select name={name} required defaultValue="">
        <option value="" disabled>Select {label.toLowerCase()}</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </label>
  );
}

const Field = ({ name, label, hint }) => (
  <label>
    {label}
    <input name={name} placeholder={hint} required />
  </label>
);

export default function AcademicSetup() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("class");
  const [search, setSearch] = useState("");

  const load = () => api.get("/institution/setup").then((res) => setData(res.data));
  const show = (err) => setError(err.response?.data?.message || "Could not complete the action");
  useEffect(() => { load().catch(show); }, []);

  const run = async (request) => {
    setError("");
    try {
      await request();
      await load();
      return true;
    } catch (err) {
      show(err);
      return false;
    }
  };

  const submit = (url) => async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    if (await run(() => api.post(url, body))) form.reset();
  };

  if (!data) return <p>{error || "Loading..."}</p>;

  const { sections, subjects, teachers } = data;
  const shown = sections.filter((s) => s.label.toLowerCase().includes(search.toLowerCase()));
  const pending = sections.filter((s) => !s.classTeacherId).length;
  const tabs = { class: "Class", subject: "Subject", assign: "Assign teacher" };
  const missing = !sections.length || !subjects.length || !teachers.length;

  return (
    <div className="setup">
      <header>
        <h1>Academic setup</h1>
        <p>Create classes and subjects, then assign your teachers.</p>
      </header>

      <dl className="setup-stats">
        {[["Classes", sections.length], ["Subjects", subjects.length],
          ["Teachers", teachers.length], ["Need a class teacher", pending]].map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>

      {error && <p className="setup-error" role="alert">{error}</p>}

      <div className="setup-body">
        <aside className="setup-add">
          <h2>Add new</h2>
          <div className="setup-tabs">
            {Object.entries(tabs).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={tab === key}
                onClick={() => { setTab(key); setError(""); }}>
                {label}
              </button>
            ))}
          </div>

          {tab === "class" && (
            <form key="class" onSubmit={submit("/institution/classes")}>
              <Field name="className" label="Class name" hint="Grade 10" />
              <Field name="sectionName" label="Section" hint="A" />
              <button className="setup-save">Add class</button>
            </form>
          )}
          {tab === "subject" && (
            <form key="subject" onSubmit={submit("/institution/subjects")}>
              <Field name="name" label="Subject name" hint="Mathematics" />
              <Field name="code" label="Subject code" hint="MAT10" />
              <button className="setup-save">Add subject</button>
            </form>
          )}
          {tab === "assign" && (
            <form key="assign" onSubmit={submit("/institution/assignments")}>
              <Choose name="sectionId" label="Class" options={sections} />
              <Choose name="subjectId" label="Subject" options={subjects} />
              <Choose name="teacherId" label="Teacher" options={teachers} />
              {missing && <p>Add at least one class, subject and teacher first.</p>}
              <button className="setup-save" disabled={missing}>Assign teacher</button>
            </form>
          )}
        </aside>

        <div>
          <div className="setup-bar">
            <h2>Classes</h2>
            <input type="search" aria-label="Search classes" placeholder="Search classes"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {shown.length === 0 && (
            <p className="setup-empty">
              {sections.length ? "No class matches your search." : "No classes yet. Add your first class using the form."}
            </p>
          )}

          <div className="setup-grid">
            {shown.map((s) => (
              <section key={s.id} className={s.classTeacherId ? "" : "pending"}>
                <h3>{s.label}</h3>
                <label>
                  Class teacher
                  <select
                    value={s.classTeacherId || ""}
                    onChange={(e) => run(() =>
                      api.put(`/institution/sections/${s.id}/class-teacher`, { teacherId: e.target.value })
                    )}
                  >
                    <option value="">Not assigned</option>
                    {teachers.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </label>
                {s.teaching.length === 0 ? <p>No subject teachers yet.</p> : (
                  <ul>
                    {s.teaching.map((t) => (
                      <li key={t.id}>
                        <span><strong>{t.subject}</strong>{t.teacher}</span>
                        <button type="button" aria-label={`Remove ${t.subject}`}
                          onClick={() => window.confirm(`Remove ${t.teacher} from ${t.subject}?`) &&
                            run(() => api.delete(`/institution/assignments/${t.id}`))}>
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
