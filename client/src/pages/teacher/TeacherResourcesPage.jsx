import { useEffect, useState } from "react";
import { BookOpenText, Upload } from "lucide-react";
import api from "../../services/api";
import "../../styles/teacher/teacher-ai.css";

const messageOf = (e) => e.response?.data?.message || e.message || "Something went wrong";

export default function TeacherResourcesPage() {
  const [classes, setClasses] = useState([]);
  const [resources, setResources] = useState([]);
  const [resource, setResource] = useState({ teachingId: "", title: "", text: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const [classRes, resourceRes] = await Promise.all([api.get("/teacher/classes"), api.get("/teacher/ai/resources")]);
    setClasses(classRes.data);
    setResources(resourceRes.data);
    const first = classRes.data[0]?.assignmentId || "";
    setResource((v) => ({ ...v, teachingId: v.teachingId || first }));
  }
  useEffect(() => { load().catch((e) => setError(messageOf(e))); }, []);

  async function saveResource(e) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const { data } = await api.post("/teacher/ai/resources", resource);
      setNotice(`Resource saved. ${data.chunks} searchable text chunks created.`);
      setResource((v) => ({ ...v, title: "", text: "" }));
      await load();
    } catch (e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  }

  return <main className="teacher-ai-page">
    <header className="teacher-ai-heading">
      <div><span className="teacher-ai-eyebrow">RESOURCES</span><h1>Learning Resources</h1><p>Add class material for the EduAI Assistant to use.</p></div>
      <div className="teacher-ai-heading-icon"><BookOpenText size={28}/></div>
    </header>
    {error && <div className="teacher-ai-alert error">{error}</div>}
    {notice && <div className="teacher-ai-alert success">{notice}</div>}

    <section className="teacher-ai-card">
      <div className="teacher-ai-card-title"><div className="teacher-ai-icon"><Upload/></div><div><h2>Add learning resource</h2><p>Paste text from your notes, PDF or textbook. It will be chunked and indexed for RAG search.</p></div></div>
      <form onSubmit={saveResource} className="teacher-ai-form">
        <label>Class and subject<select required value={resource.teachingId} onChange={(e)=>setResource({...resource,teachingId:e.target.value})}>{classes.map(c=><option key={c.assignmentId} value={c.assignmentId}>{c.subject} · {c.className} {c.section}</option>)}</select></label>
        <label>Resource title<input required value={resource.title} onChange={(e)=>setResource({...resource,title:e.target.value})} placeholder="e.g. DBMS Unit 2 Notes"/></label>
        <label className="wide">Resource text<textarea required rows="7" value={resource.text} onChange={(e)=>setResource({...resource,text:e.target.value})} placeholder="Paste the text extracted from your learning material here..."/></label>
        <button className="teacher-ai-primary" disabled={busy || !classes.length}><Upload size={17}/>{busy ? "Processing..." : "Save and index resource"}</button>
      </form>
      {resources.length > 0 && <div className="teacher-ai-resources"><h3>Indexed resources</h3>{resources.map(r=><div className="teacher-ai-resource" key={r.id}><BookOpenText size={17}/><span>{r.title}</span><small>{r.subject} · {r.className} {r.section} · {r.chunkCount} chunks</small></div>)}</div>}
    </section>

  </main>;
}
