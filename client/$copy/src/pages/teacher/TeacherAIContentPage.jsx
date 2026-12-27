import { useEffect, useState } from "react";
import { BookOpenText, Sparkles, Upload, Copy, Save, RefreshCw } from "lucide-react";
import api from "../../services/api";
import "../../styles/teacher/teacher-ai.css";

const types = [
  ["short_notes", "Short notes"], ["detailed_notes", "Detailed notes"],
  ["explanation", "Explanation"], ["key_points", "Key points"],
  ["summary", "Summary"], ["faqs", "FAQs"],
];
const messageOf = (e) => e.response?.data?.message || e.message || "Something went wrong";

export default function TeacherAIContentPage() {
  const [classes, setClasses] = useState([]);
  const [resources, setResources] = useState([]);
  const [resource, setResource] = useState({ teachingId: "", title: "", text: "" });
  const [form, setForm] = useState({ teachingId: "", topic: "", contentType: "detailed_notes" });
  const [generated, setGenerated] = useState("");
  const [sources, setSources] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const [classRes, resourceRes] = await Promise.all([api.get("/teacher/classes"), api.get("/teacher/ai/resources")]);
    setClasses(classRes.data);
    setResources(resourceRes.data);
    const first = classRes.data[0]?.assignmentId || "";
    setForm((v) => ({ ...v, teachingId: v.teachingId || first }));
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

  async function generate(e) {
    e.preventDefault(); setBusy(true); setError(""); setNotice(""); setGenerated(""); setSources([]);
    try {
      const { data } = await api.post("/teacher/ai/generate", form);
      setGenerated(data.content); setSources(data.sources || []);
    } catch (e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  }

  async function copyContent() {
    await navigator.clipboard.writeText(generated);
    setNotice("Generated content copied.");
  }

  async function createLesson() {
    if (!form.teachingId || !generated.trim()) return;
    const title = form.topic.trim() || "AI generated lesson";
    try {
      await api.post("/teacher/lessons", { teachingId: form.teachingId, title, content: generated });
      setNotice("Generated content saved as a lesson and shared with the selected class.");
    } catch (e) { setError(messageOf(e)); }
  }

  return <main className="teacher-ai-page">
    <header className="teacher-ai-heading">
      <div><span className="teacher-ai-eyebrow">AI-POWERED TEACHING</span><h1>AI Content Generator</h1><p>Build teaching content grounded in your own class resources.</p></div>
      <div className="teacher-ai-heading-icon"><Sparkles size={28}/></div>
    </header>
    {error && <div className="teacher-ai-alert error">{error}</div>}
    {notice && <div className="teacher-ai-alert success">{notice}</div>}

    <section className="teacher-ai-card">
      <div className="teacher-ai-card-title"><div className="teacher-ai-icon"><Upload/></div><div><h2>1. Add learning resource</h2><p>Paste text from your notes, PDF or textbook. It will be chunked and indexed for RAG search.</p></div></div>
      <form onSubmit={saveResource} className="teacher-ai-form">
        <label>Class and subject<select required value={resource.teachingId} onChange={(e)=>setResource({...resource,teachingId:e.target.value})}>{classes.map(c=><option key={c.assignmentId} value={c.assignmentId}>{c.subject} · {c.className} {c.section}</option>)}</select></label>
        <label>Resource title<input required value={resource.title} onChange={(e)=>setResource({...resource,title:e.target.value})} placeholder="e.g. DBMS Unit 2 Notes"/></label>
        <label className="wide">Resource text<textarea required rows="7" value={resource.text} onChange={(e)=>setResource({...resource,text:e.target.value})} placeholder="Paste the text extracted from your learning material here..."/></label>
        <button className="teacher-ai-primary" disabled={busy || !classes.length}><Upload size={17}/>{busy ? "Processing..." : "Save and index resource"}</button>
      </form>
      {resources.length > 0 && <div className="teacher-ai-resources"><h3>Indexed resources</h3>{resources.map(r=><div className="teacher-ai-resource" key={r.id}><BookOpenText size={17}/><span>{r.title}</span><small>{r.subject} · {r.className} {r.section} · {r.chunkCount} chunks</small></div>)}</div>}
    </section>

    <section className="teacher-ai-card">
      <div className="teacher-ai-card-title"><div className="teacher-ai-icon"><Sparkles/></div><div><h2>2. Generate learning content</h2><p>Relevant resource chunks are retrieved before Gemini writes the content.</p></div></div>
      <form onSubmit={generate} className="teacher-ai-form">
        <label>Class and subject<select required value={form.teachingId} onChange={(e)=>setForm({...form,teachingId:e.target.value})}>{classes.map(c=><option key={c.assignmentId} value={c.assignmentId}>{c.subject} · {c.className} {c.section}</option>)}</select></label>
        <label>Topic<input required value={form.topic} onChange={(e)=>setForm({...form,topic:e.target.value})} placeholder="e.g. Database normalization"/></label>
        <label>Content type<select value={form.contentType} onChange={(e)=>setForm({...form,contentType:e.target.value})}>{types.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        <button className="teacher-ai-primary" disabled={busy || !resources.length}><Sparkles size={17}/>{busy ? "Generating..." : "Generate with RAG"}</button>
      </form>
      {!resources.length && <p className="teacher-ai-hint">Add at least one resource for the selected class before generating grounded content.</p>}
      {generated && <div className="teacher-ai-output"><div className="teacher-ai-output-head"><div><h3>Generated content</h3><span>Review and edit before sharing with students.</span></div><div className="teacher-ai-output-actions"><button type="button" onClick={copyContent}><Copy size={15}/>Copy</button><button type="button" onClick={createLesson}><Save size={15}/>Save as lesson</button><button type="button" onClick={()=>setGenerated("")}><RefreshCw size={15}/>Clear</button></div></div><textarea rows="18" value={generated} onChange={(e)=>setGenerated(e.target.value)}/>{sources.length>0 && <div className="teacher-ai-source-list"><strong>Retrieved sources</strong>{sources.map((s,i)=><span key={`${s.title}-${i}`}>{s.title} · relevance {(s.similarity*100).toFixed(1)}%</span>)}</div>}</div>}
    </section>
  </main>;
}
