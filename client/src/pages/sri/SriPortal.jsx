import { useNavigate } from "react-router-dom";
import { Home, User, Search, BookOpen, PlusCircle, Users, FileText, Video, Wallet, Bell, GraduationCap, CheckSquare, Award, Heart, Star, Target, Play, Edit3, BarChart2, CalendarDays, Package, Receipt, MessageSquare, HelpCircle, Settings, Send, LogOut, ArrowLeftRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCloudCourses, RequestMessages, CloudRequests, CreateCloudCourse } from "./CloudCourses.jsx";
import cloudModule from "./CloudModules.jsx";
import courseText from "../../courseText.js";
import Certificate from "../../Certificate";
import Records, { msgColor } from "../../Records.jsx";
import Profile from "../../Profile.jsx";
import SupportVector from "../../SupportVector.jsx";
import Assignments from "../../Assignments.jsx";
import { useEffect, useState } from "react";
import "../../App.css";
import "../../form.css";
import "./sri-kavi-theme.css";
import Modules from "../../Modules.jsx";
import { Watch, CourseDetails } from "../../Course.jsx";

const openDB = () => new Promise((ok, no) => { const r = indexedDB.open("lms-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const putFile = async (key, file) => { const body = new FormData(); body.append("file", file); const r = await fetch(`http://localhost:4000/api/files/${key}`, { method: "PUT", body }); if (!r.ok) throw new Error("Upload failed"); };
const getFile = async (key) => { const r = await fetch(`http://localhost:4000/api/files/${key}`); return r.ok ? r.blob() : undefined; };
const saveFiles = async (list) => Promise.all(list.filter((f) => f.size).map(async (f) => { const key = `${Date.now()}-${Math.random()}`; await putFile(key, f); return { key, name: f.name, type: f.type }; }));

function Lesson({ f }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let u; getFile(f.key).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } }); return () => u && URL.revokeObjectURL(u); }, [f.key]);
  if (!url) return <p>{f.name}: loading...</p>;
  return f.type.startsWith("video") ? <video controls src={url} /> : <p><a href={url} target="_blank" rel="noreferrer">📄 Open {f.name}</a></p>;
}

const BOOKS = {
  "Python for Beginners": ["Python Crash Course, Eric Matthes", "Think Python, Allen Downey"],
  "Java Programming": ["Head First Java, Sierra and Bates", "Effective Java, Joshua Bloch"],
  "C Programming": ["The C Programming Language, Kernighan and Ritchie"],
  "C++ Programming": ["C++ Primer, Lippman, Lajoie and Moo"],
  "SQL and Databases": ["Database System Concepts, Silberschatz, Korth and Sudarshan"],
  "Git and GitHub": ["Pro Git, Chacon and Straub"],
  JavaScript: ["Eloquent JavaScript, Marijn Haverbeke"],
  "React Development": ["Learning React, Banks and Porcello"],
  "HTML and CSS": ["HTML and CSS: Design and Build Websites, Jon Duckett"],
  "Data Structures": ["Data Structures and Algorithm Analysis, Mark Allen Weiss"],
  "DSA Visually": ["Grokking Algorithms, Aditya Bhargava"],
  Algorithms: ["Introduction to Algorithms, Cormen, Leiserson, Rivest and Stein"],
  "Machine Learning": ["Hands-On Machine Learning, Aurélien Géron"],
  "Object Oriented Programming": ["Head First Design Patterns, Freeman and Robson"],
  "Introduction to Programming": ["How to Think Like a Computer Scientist, Downey and others"],
  "Operating Systems": ["Operating System Concepts, Silberschatz, Galvin and Gagne"],
  "Computer Networks": ["Computer Networks, Andrew Tanenbaum"],
  "Digital Electronics": ["Digital Design, Morris Mano"],
  "Engineering Mechanics": ["Engineering Mechanics, Meriam and Kraige"],
  "Engineering Mathematics": ["Advanced Engineering Mathematics, Erwin Kreyszig"],
  "Principles of Management": ["Essentials of Management, Koontz and Weihrich"],
  "Accounting and Tally": ["Accountancy, T. S. Grewal"],
  "Graphic Design": ["The Non-Designer's Design Book, Robin Williams"],
  "Cloud Computing": ["Cloud Computing: Concepts, Technology and Architecture, Thomas Erl"],
  "Cyber Security": ["Computer Security: Principles and Practice, Stallings and Brown"],
};

function Login({ onLogin }) {
  const submit = (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget)); onLogin(v.role, v.name); };
  return (
    <div className="login">
      <form className="box" onSubmit={submit}>
        <h1>🎓 School LMS</h1>
        <p className="muted">Sign in to continue</p>
        <label>Login as<select name="role"><option>Learner</option><option>Instructor</option><option>Super Admin</option></select></label>
        <label>Name<input name="name" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" minLength="6" required /></label>
        <button>Login</button>
        <small>Demo login: any password with 6 or more characters works.</small>
      </form>
    </div>
  );
}

const CATS = ["Computer Science", "Electronics", "Mechanical", "Civil", "Mathematics", "Management", "Accountancy", "Arts", "Design", "Agriculture"];
const COMM = ["Communication", ["Feedback & Suggestions", "Notifications", "Help & Support"]];
const MENU = {
  Learner: [
    ["Main Menu", ["Dashboard", "My Profile", "Explore Courses", "My Learning", "Wishlist", "My Skills & Competencies", "Learning Goals & Milestones"]],
    ["Learning", ["Continue Learning", "Live classes", "Assignments", "Examinations", "Results & Progress", "Certificates", "Personal Study Planner"]],
    ["Payments", ["My Packages", "Payment History"]],
    COMM,
    ["Account", ["Settings"]],
  ],
  Instructor: [
    ["Main Menu", ["Dashboard", "My Profile", "My Courses", "Create Course", "My Requests", "My Learners"]],
    ["Teaching", ["Assignments", "Live classes", "Examinations", "Results & Progress"]],
    ["Payments", ["Earnings", "Payment History"]],
    COMM,
    ["Account", ["Settings"]],
  ],
  "Super Admin": [["Main Menu", ["Dashboard", "Requests", "Courses"]]],
};
const ALIAS = { "Explore Courses": "Courses", "My Courses": "Courses", "Create Course": "Create course", "My Learners": "Students", Notifications: "Messages", "My Profile": "Profile", "My Learning": "My learning", "Continue Learning": "My learning" };
const ICON = { "Dashboard": Home, "Courses": BookOpen, "Explore Courses": Search, "My Courses": BookOpen, "Create Course": PlusCircle, "My Learners": Users, "Assignments": FileText, "Live classes": Video, "Earnings": Wallet, "Notifications": Bell, "My Profile": User, "My Learning": GraduationCap, "Requests": CheckSquare, "My Requests": Send, "Certificates": Award, "Wishlist": Heart, "My Skills & Competencies": Star, "Learning Goals & Milestones": Target, "Continue Learning": Play, "Examinations": Edit3, "Results & Progress": BarChart2, "Personal Study Planner": CalendarDays, "My Packages": Package, "Payment History": Receipt, "Feedback & Suggestions": MessageSquare, "Help & Support": HelpCircle, "Settings": Settings };
const SETTINGS = ["Account Settings", "Change Password", "Notification Preferences", "Learning Preferences", "Privacy Settings"];
const TABS = ["Course information", "Summary", "Course outline", "Books and references", "Instructor bio", "Certificate", "Videos and PDFs"];
const START = {
  courses: [
    ["Python for Beginners", "Computer Science", 0, "rfscVS0vtbw", "https://greenteapress.com/thinkpython2/thinkpython2.pdf"],
    ["Java Programming", "Computer Science", 499, "grEKMHGYyns", "https://greenteapress.com/wp/think-java-2e/"],
    ["C Programming", "Computer Science", 0, "KJgsSFOSQv0"], ["C++ Programming", "Computer Science", 499, "8jLOx1hD3_o"],
    ["SQL and Databases", "Computer Science", 599, "HXV3zeQKqGY"], ["Git and GitHub", "Computer Science", 0, "RGOj5yH7evk", "https://git-scm.com/book/en/v2"],
    ["JavaScript", "Computer Science", 0, "PkZNo7MFNFg", "https://eloquentjavascript.net/Eloquent_JavaScript.pdf"], ["React Development", "Computer Science", 999, "bMknfKXIFA8"],
    ["HTML and CSS", "Design", 0, "mU6anWqZJcc"], ["Data Structures", "Computer Science", 799, "xwI5OBEnsZU"],
    ["DSA Visually", "Computer Science", 0, "RpLnQnurpLY"], ["Algorithms", "Computer Science", 699, "8hly31xKli0"],
    ["Machine Learning", "Computer Science", 1499, "i_LwzRVP7bg"], ["Object Oriented Programming", "Computer Science", 0, "pTB0EiLXUC8"],
    ["Introduction to Programming", "Computer Science", 0, "zOjov-2OZ0E"], ["Operating Systems", "Computer Science", 599],
    ["Computer Networks", "Computer Science", 599], ["Digital Electronics", "Electronics", 499], ["Engineering Mechanics", "Mechanical", 0],
    ["Engineering Mathematics", "Mathematics", 0], ["Principles of Management", "Management", 599], ["Accounting and Tally", "Accountancy", 499],
    ["Graphic Design", "Design", 699], ["Cloud Computing", "Computer Science", 899], ["Cyber Security", "Computer Science", 899],
  ].map(([title, cat, price, yt = "", notes = ""], i) => ({ id: i + 1, title, cat, price, yt, notes, weeks: [4, 8, 12][i % 3], start: "2027-01-18", by: "Instructor", about: `An introduction to ${title}.`, outline: "Week 1: Introduction\nWeek 2: Core concepts\nWeek 3: Practice\nWeek 4: Assessment", books: "See the Videos and PDFs tab", image: "", files: [], status: "Approved" })),
  joins: [{ course: 1, status: "Approved" }], done: [], msgs: [], tasks: [], live: [], profile: {},
};

const load = () => { try { return JSON.parse((localStorage.getItem("lms3") || "null").split("https://greenteapress.com/thinkjava7/thinkjava7.pdf").join("https://greenteapress.com/wp/think-java-2e/")) || START; } catch { return START; } };
const price = (c) => (Number(c.price) ? `₹${c.price}` : "Free");
const day = (s, n) => { const d = new Date(s); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };

const ytId = (v = "") => (v.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1] || (/^[\w-]{11}$/.test(v) ? v : "");

function Cover({ c }) {
  const id = ytId(c.yt), src = c.image || (id && `https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
  return src ? <img className="cover" src={src} alt={c.title} /> : <div className="cover empty">{c.title}</div>;
}

function Calendar() {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  return (
    <div className="box">
      <h3>{now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3>
      <div className="cal">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <small key={i}>{d}</small>)}
        {Array.from({ length: new Date(y, m, 1).getDay() }, (_, i) => <span key={"e" + i} />)}
        {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => <span key={i} className={i + 1 === now.getDate() ? "today" : ""}>{i + 1}</span>)}
      </div>
    </div>
  );
}

export default function SriPortal({ initialRole = "Learner" }) {
  const { user: authUser, logout: authLogout } = useAuth();
  const navigate = useNavigate();
  const user = authUser?.name || authUser?.firstName || authUser?.email || "User";
  const canSwitchRole = authUser?.role === "INSTRUCTOR";

  const choiceKey = `sri-choice-${authUser?.email}`;
  const [chosen, setChosen] = useState(() => sessionStorage.getItem(choiceKey));
  const [data, setData] = useState(load);
  const [cert, setCert] = useState(null);
  const [role, setRole] = useState(
    initialRole === "Instructor" || initialRole === "Learner"
      ? initialRole
      : authUser?.role === "INSTRUCTOR"
      ? "Instructor"
      : "Learner"
  );
  const [page, setPage] = useState("Dashboard");
  const [open, setOpen] = useState(null);
  const [tab, setTab] = useState(TABS[0]);
  const [setting, setSetting] = useState(SETTINGS[0]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [fee, setFee] = useState("");
  const [dur, setDur] = useState("");
  const [note, setNote] = useState("");
  const cloud = useCloudCourses(role === "Instructor");

  useEffect(() => {
    if (initialRole === "Instructor" || initialRole === "Learner") {
      setRole(initialRole);
      setPage("Dashboard");
      setOpen(null);
      setCert(null);
    }
  }, [initialRole]);

  const handleLogout = () => {
    sessionStorage.removeItem(choiceKey);
    authLogout();
    navigate("/login", { replace: true });
  };

  const handleSwitchRole = () => {
    if (!canSwitchRole) return;
    const nextRole = role === "Instructor" ? "Learner" : "Instructor";
    setRole(nextRole);
    setPage("Dashboard");
    setOpen(null);
    setCert(null);
    setNote("");
  };

  useEffect(() => { try { localStorage.setItem("lms3", JSON.stringify(data)); } catch { setNote("Image too large to save. Use a smaller image."); } }, [data]);

  const { courses, joins, msgs, tasks, live } = data;
  const byId = (id) => courses.find((c) => c.id === Number(id));
  const joinOf = (id) => joins.find((j) => j.course === id);
  const approved = joins.filter((j) => j.status === "Approved");
  const mine = role === "Learner" ? approved.map((j) => byId(j.course)) : courses;
  const go = (p) => { setPage(p); setOpen(null); setNote(""); };
  const msg = (to, text) => ({ to, text });
  const coursePage = role === "Learner" ? "Explore Courses" : role === "Instructor" ? "My Courses" : "Courses";

  const request = (id) => {
    setData({ ...data, joins: [...joins, { course: id, status: "Pending" }] });
    setNote("Request sent to Super Admin.");
  };
  const decideCourse = (c, status) => setData({ ...data, courses: courses.map((x) => (x.id === c.id ? { ...x, status } : x)), msgs: [msg("Instructor", `Super Admin ${status.toLowerCase()} "${c.title}".`), ...msgs] });
  const decideJoin = (j, status) => setData({ ...data, joins: joins.map((x) => (x.course === j.course ? { ...x, status } : x)), msgs: [msg("Learner", `Your request for "${byId(j.course).title}" was ${status.toLowerCase()}.`), msg("Instructor", `Join request for "${byId(j.course).title}" was ${status.toLowerCase()}.`), ...msgs] });

  const submit = (key) => (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form));
    if (key === "profile") setData({ ...data, profile: { ...data.profile, [role]: v } });
    else if (key !== "courses") setData({ ...data, [key]: [...data[key], v] });
    else {
      const file = v.image;
      const uploads = new FormData(form).getAll("files");
      const add = async (image) => {
        let files;
        try { files = await saveFiles(uploads); } catch { setNote("Files could not be saved."); return; }
        setData((d) => ({ ...d, courses: [...d.courses, { ...v, image, files, id: Date.now(), status: "Pending" }], msgs: [msg("Instructor", `Request sent to Super Admin: "${v.title}". Waiting for approval.`), ...d.msgs] }));
        go("My Courses");
        setNote("Course sent to Super Admin for approval.");
      };
      if (!file.size) return add("");
      const reader = new FileReader();
      reader.onload = () => add(reader.result);
      reader.readAsDataURL(file);
      return;
    }
    form.reset();
    setNote("Saved.");
  };

  const pending = courses.filter((c) => c.status === "Pending").length + joins.filter((j) => j.status === "Pending").length;

  const card = (c) => (
    <article className="course" key={c.id}>
      <Cover c={c} />
      <div className="body">
        <h3>{c.title}</h3>
        <span className="badge">{c.cat}</span>
        <p>{c.by}</p>
        <div className="dates"><b>Important dates</b><br />Starts: {day(c.start, 0)} ({c.weeks} weeks)<br />Enrolment ends: {day(c.start, 7)}<br />Exam registration ends: {day(c.start, 25)}<br />Exam date: {day(c.start, c.weeks * 7 + 14)}</div>
        <p className="price">{price(c)}</p>
        {role !== "Learner" && <p className="muted">Status: {c.status}</p>}
        <button className="ghost" onClick={() => { setOpen(c.id); setTab(TABS[0]); }}>View details</button>
      </div>
    </article>
  );
  const list = (items, empty) => (items.length ? items : <p className="box">{empty}</p>);
  const select = (name) => (
    <select name={name} required>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
  );

  function detail(c) {
    const j = joinOf(c.id);
    const info = {
      ...courseText({ ...c, books: BOOKS[c.title] ? BOOKS[c.title].join("\n") : c.books }, data.profile.Instructor?.about),
      Certificate: c.certificate || "Certificate is given after watching the course video.",
    };
    return (
      <>
        <button className="ghost" onClick={() => setOpen(null)}>← Back</button>
        <div className="detail">
          <div className="box tabs">
            <Cover c={c} />
            <div className="intro">
              <small>Welcome to the course</small>
              <h3>{c.title}</h3>
              <p>By {c.by}</p>
              <small>Learners enrolled: {approved.filter((x) => x.course === c.id).length}</small>
            </div>
            {TABS.map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}
          </div>
          <div className="box">
            <h3>{tab}</h3>
            {tab === "Certificate" ? <Certificate course={c.title} student={role === "Learner" ? user : undefined} /> : tab === "Videos and PDFs" ? lessons(c) : tab === "Summary" ? (
              <table><tbody>{[["Course status", c.status], ["Category", c.cat], ["Duration", `${c.weeks} weeks`], ["Fee", price(c)], ["Starts", day(c.start, 0)], ["Enrolment ends", day(c.start, 7)], ["Exam registration ends", day(c.start, 25)], ["Exam date", day(c.start, c.weeks * 7 + 14)], ["Instructor", c.by], ["Learners enrolled", approved.filter((x) => x.course === c.id).length], ["Certificate", "Given after the full course video"]].map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>
            ) : <p className="pre">{info[tab]}</p>}
            <p className="price">{price(c)}</p>
            {role === "Learner" && (j ? <p>Request: {j.status}</p> : <button onClick={() => request(c.id)}>Join the course</button>)}
          </div>
        </div>
      </>
    );
  }

  const upload = async (c, input) => {
    const added = await saveFiles([...input.files]);
    input.value = "";
    setData((d) => ({ ...d, courses: d.courses.map((x) => (x.id === c.id ? { ...x, files: [...x.files, ...added] } : x)) }));
  };
  const toggle = (key) => setData({ ...data, done: data.done.includes(key) ? data.done.filter((k) => k !== key) : [...data.done, key] });
  const progress = (c) => data.done.includes(`course-${c.id}`) ? 100 : (c.files.length ? Math.round((100 * c.files.filter((f) => data.done.includes(f.key)).length) / c.files.length) : 0);

  function lessons(c) {
    if (role === "Learner" && joinOf(c.id)?.status !== "Approved") return <p>Videos and PDFs open after Super Admin approval.</p>;
    return (
      <>
        {role === "Instructor" && <label>Upload videos / PDFs<input type="file" accept="video/*,application/pdf" multiple onChange={(e) => upload(c, e.target)} /></label>}
        {ytId(c.yt) ? (role === "Learner" ? <Watch key={c.id} id={ytId(c.yt)} storeKey={`${user}-${c.id}`} done={data.done.includes(`course-${c.id}`)} onDone={() => setData((d) => d.done.includes(`course-${c.id}`) ? d : { ...d, done: [...d.done, `course-${c.id}`] })} /> : <iframe src={`https://www.youtube.com/embed/${ytId(c.yt)}`} title={c.title} allowFullScreen />) : <p><a href={`https://www.youtube.com/results?search_query=${encodeURIComponent("NPTEL " + c.title)}`} target="_blank" rel="noreferrer">▶ Find NPTEL lectures on YouTube</a></p>}
        {/^https?:/.test(c.notes || "") && <p><a href={c.notes} target="_blank" rel="noreferrer">📄 Open course notes</a></p>}
        
        {c.files.map((f) => <div key={f.key}><h4>{f.name}</h4><Lesson f={f} />{role === "Learner" && <button className="ghost" onClick={() => toggle(f.key)}>{data.done.includes(f.key) ? "✓ Completed" : "Mark as completed"}</button>}</div>)}
      </>
    );
  }

  function content() {
    if (open) return detail(byId(open));
    const fromCloud = cloudModule(page, role, authUser?.role === "INDIVIDUAL_LEARNER", cloud.courses);
    if (fromCloud) return fromCloud;
    if (role === "Super Admin" && page === "Dashboard") return (
      <>
        <div className="stats">
          {[[BookOpen, "Total courses", courses.length], [Send, "Pending requests", pending], [CheckSquare, "Approved joins", approved.length], [Wallet, "Revenue", `₹${approved.reduce((n, j) => n + Number(byId(j.course).price), 0)}`]].map(([Icon, name, n]) => <div className="box stat" key={name}><span><Icon size={24} /></span><div><h2>{n}</h2>{name}</div></div>)}
        </div>
        <button onClick={() => go("Requests")}>Review requests ({pending})</button>
        <Records courses={courses} />
      </>
    );
    switch (ALIAS[page] || page) {
      case "Certificates": {
        const finished = mine.filter((c) => data.done.includes(`course-${c.id}`));
        if (!cert) return list(finished.map((c) => <div className="box row" key={c.id}><b>{c.title}</b><button onClick={() => setCert(c.id)}>View certificate</button></div>), "Watch the full course video to get a certificate.");
        const c = byId(cert);
        return (
          <>
            <p className="noprint"><button className="ghost" onClick={() => setCert(null)}>← Back</button> <button onClick={() => window.print()}>Print / Save as PDF</button></p>
            <div className="certificate">
              <p>🎓 SCHOOL LMS</p>
              <h1>Certificate of Completion</h1>
              <p>This is to certify that</p>
              <h2>{user}</h2>
              <p>has completed the {c.weeks}-week course</p>
              <h3>{c.title}</h3>
              <p>Date: {new Date().toLocaleDateString("en-GB")} · Certificate No: LMS-{c.id}-{new Date().getFullYear()}</p>
              <div className="sign"><span>Instructor</span><span>Super Admin</span></div>
            </div>
          </>
        );
      }
      case "Dashboard": {
        const ids = mine.map((c) => c.id);
        const classes = live.filter((l) => ids.includes(Number(l.course)));
        const work = tasks.filter((t) => ids.includes(Number(t.course)));
        const avg = mine.length ? Math.round(mine.reduce((n, c) => n + progress(c), 0) / mine.length) : 0;
        return (
          <>
            {role === "Instructor" && <RequestMessages cloud={cloud} />}
            <div className="hero">
              <div>
                <span className="sri-hero-eyebrow">
                  {role === "Learner" ? "Individual Learner Portal" : "Independent Instructor Studio"}
                </span>
                <h3>{role === "Learner" ? "Keep learning, keep growing" : "Manage your classroom"}</h3>
                <p>{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
              </div>
              <button onClick={() => go(role === "Learner" ? "Explore Courses" : "Create Course")}>{role === "Learner" ? "Explore courses" : "+ Create course"}</button>
            </div>
            <div className="stats">
              {[[BookOpen, "Courses", role === "Instructor" ? cloud.courses.length : mine.length], [Video, "Live classes", classes.length], [FileText, "Assignments", work.length], role === "Learner" ? [Star, "Average progress", `${avg}%`] : [Users, "Students", cloud.courses.reduce((n, c) => n + (c.enrollmentCount || 0), 0)]].map(([Icon, name, n]) => <div className="box stat" key={name}><span><Icon size={24} /></span><div><h2>{n}</h2>{name}</div></div>)}
            </div>
            {role === "Learner" && (
              <>
                <h3>Popular courses</h3>
                <div className="grid">
                  {START.courses.map((c) => (
                    <article className="course" key={c.id}>
                      <Cover c={c} />
                      <div className="body">
                        <h3>{c.title}</h3>
                        <span className="badge">{c.cat}</span>
                        <p>{c.weeks} weeks · Video lessons</p>
                        <p><a href={c.yt ? `https://www.youtube.com/watch?v=${c.yt}` : `https://www.youtube.com/results?search_query=${encodeURIComponent("NPTEL " + c.title)}`} target="_blank" rel="noreferrer">{c.yt ? "Watch video" : "Find videos"}</a></p>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
            <div className="dash">
              {role === "Instructor" ? <div><CloudRequests cloud={cloud} /></div> : (
              <div className="box">
                <h3>Your courses</h3>
                {mine.length === 0 && <p>No courses yet.</p>}
                {mine.slice(0, 6).map((c) => (
                  <div className="item" key={c.id}>
                    <Cover c={c} />
                    <div className="info">
                      <b>{c.title}</b>
                      <small>{c.cat} · {c.weeks} weeks</small>
                      {role === "Learner" ? <span><progress max="100" value={progress(c)} /> {progress(c)}%</span> : <small>{c.status} · {price(c)}</small>}
                    </div>
                    <button onClick={() => { setOpen(c.id); setTab("Videos and PDFs"); }}>{role === "Learner" ? "Continue" : "Manage"}</button>
                  </div>
                ))}
              </div>
              )}
              <aside>
                <Calendar />
                <div className="box"><h3>Upcoming live classes</h3>{classes.length === 0 && <p>None scheduled.</p>}{classes.map((l, i) => <div className="row" key={i}><span>{byId(l.course).title}<br /><small>{l.time.replace("T", " ")}</small></span>{l.link && <a href={l.link} target="_blank" rel="noreferrer">Join</a>}</div>)}</div>
                <div className="box"><h3>Announcements</h3>{msgs.filter((m) => role === "Learner" && m.to === role).slice(0, 4).map((m, i) => <p key={i} style={{ color: msgColor(m.text) }}>{m.text}</p>)}<p>New courses are open for enrolment.</p></div>
              </aside>
            </div>
            {role === "Learner" && (
              <>
                <h3>Recommended for you</h3>
                <div className="grid">{courses.filter((c) => c.status === "Approved" && !joinOf(c.id)).slice(0, 3).map(card)}</div>
              </>
            )}
          </>
        );
      }
      case "Courses": {
        if (role === "Instructor") return <CloudRequests cloud={cloud} />;
        const shown = courses.filter((c) => (role !== "Learner" || c.status === "Approved") && c.title.toLowerCase().includes(q.toLowerCase()) && (!cat || c.cat === cat) && (!fee || (fee === "Free") === !Number(c.price)) && (!dur || Number(c.weeks) === Number(dur)));
        return (
          <>
            <div className="explore">
              <h2>Welcome to Unified LMS. Explore courses.</h2>
              <p>Enhance skills that meet your need online</p>
              <div className="filters">
                <label>Search<input placeholder="Search courses..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
                <label>Category<select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All</option>{CATS.map((x) => <option key={x}>{x}</option>)}</select></label>
                <label>Duration<select value={dur} onChange={(e) => setDur(e.target.value)}><option value="">All</option>{[4, 6, 8, 12].map((w) => <option key={w} value={w}>{w} weeks</option>)}</select></label>
                <label>Fee<select value={fee} onChange={(e) => setFee(e.target.value)}><option value="">All</option><option>Free</option><option>Paid</option></select></label>
              </div>
            </div>
            <div className="grid">{list(shown.map(card), "No courses match.")}</div>
          </>
        );
      }
      case "My learning": return <div className="grid">{list(mine.map(card), "Join a course first.")}</div>;
      case "Create course":
        return <CreateCloudCourse categories={CATS} onSent={async () => { await cloud.refresh(); go("My Courses"); setNote("Course sent to Super Admin for approval."); }} />;
      case "Students": return list(approved.map((j) => <p className="box" key={j.course}>Learner joined {byId(j.course).title}</p>), "No students yet.");
      case "Assignments":
        return <Assignments role={role} user={user} data={data} setData={setData} mine={mine} saveFiles={saveFiles} File={Lesson} />;
      case "Live classes":
        return (<><form className="box" onSubmit={submit("live")}>{select("course")}<input name="time" type="datetime-local" required /><input name="link" type="url" placeholder="Meeting link" /><button>Schedule</button></form>{live.map((l, i) => <p className="box" key={i}>{byId(l.course)?.title}: {l.time.replace("T", " ")}</p>)}</>);
      case "Earnings": return <div className="box"><h2>₹{approved.reduce((s, j) => s + Number(byId(j.course).price), 0)}</h2>From approved paid courses (demo)</div>;
      case "Messages": return list(msgs.filter((m) => m.to === role).map((m, i) => <p className="box" key={i} style={{ color: msgColor(m.text) }}>{m.text}</p>), "No messages yet.");
      case "Profile":
        return <Profile key={role} role={role} user={user} saved={data.profile[role]} onSubmit={submit("profile")} />;
      case "OldSettings":
        return (
          <div className="detail">
            <div className="box tabs">{SETTINGS.map((s) => <button key={s} className={s === setting ? "on" : ""} onClick={() => setSetting(s)}>{s}</button>)}</div>
            <div className="box"><h3>{setting}</h3><p>Coming soon.</p></div>
          </div>
        );
      case "My Requests":
        return <CloudRequests cloud={cloud} />;
      case "Requests":
        return list([
          ...courses.filter((c) => c.status === "Pending").map((c) => <div className="box" key={c.id}><CourseDetails c={c} />{c.files.map((f) => <Lesson key={f.key} f={f} />)}<button onClick={() => decideCourse(c, "Approved")}>Approve</button> <button className="ghost" onClick={() => decideCourse(c, "Rejected")}>Reject</button></div>),
          ...joins.filter((j) => j.status === "Pending").map((j) => <div className="box" key={"j" + j.course}><p>Learner wants to join <b>{byId(j.course).title}</b></p><button onClick={() => decideJoin(j, "Approved")}>Approve</button> <button className="ghost" onClick={() => decideJoin(j, "Rejected")}>Reject</button></div>),
        ], "No pending requests.");
      default: return <Modules page={page} user={user} />;
    }
  }

  const initials = String(user || "U")
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const chooseRole = (next) => {
    sessionStorage.setItem(choiceKey, next);
    setChosen(next);
    setRole(next);
    setPage("Dashboard");
    navigate(next === "Instructor" ? "/instructor/dashboard" : "/learner/dashboard", { replace: true });
  };

  if (canSwitchRole && !chosen) {
    const card = { width: 260, padding: 28, borderRadius: 16, border: "1px solid #DDD6FE", background: "#fff", color: "#210F45", cursor: "pointer", textAlign: "center" };
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24, padding: 24, background: "linear-gradient(160deg, #210F45, #4C1D95)" }}>
        <h1 style={{ color: "#fff", margin: 0, textAlign: "center" }}>Welcome, {user}. Choose a dashboard</h1>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, justifyContent: "center" }}>
          {[["Instructor", Users, "Create courses and teach"], ["Learner", GraduationCap, "Join courses and learn"]].map(([name, Icon, text]) => (
            <button key={name} type="button" style={card} onClick={() => chooseRole(name)}>
              <Icon size={40} />
              <strong style={{ display: "block", fontSize: 18, margin: "12px 0 6px" }}>{name} Dashboard</strong>
              <span>{text}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={handleLogout} style={{ background: "none", border: "none", color: "#C4FFE6", cursor: "pointer" }}>Logout</button>
      </div>
    );
  }

  return (
    <div className="layout sri-kavi-shell">
      <nav aria-label="Dashboard navigation">
        <div className="sri-brand">
          <div className="sri-brand-mark"><GraduationCap size={22} /></div>
          <div className="sri-brand-text">
            <span className="sri-brand-name">
              Unified<span>LMS</span>
            </span>
            <span className="sri-brand-role">
              {role === "Instructor" ? "Instructor Studio" : role === "Learner" ? "Learner Portal" : role}
            </span>
          </div>
        </div>
        {canSwitchRole && (
          <button
            type="button"
            className="sri-switch-btn"
            onClick={handleSwitchRole}
          >
            <span className="sri-nav-icon"><ArrowLeftRight size={18} /></span>
            {role === "Instructor" ? "Switch to Learner" : "Switch to Instructor"}
          </button>
        )}
        {MENU[role].map(([group, items]) => (
          <div key={group} className="sri-nav-group">
            <small className="sri-nav-label">{group}</small>
            {items.map((m) => (
              <button key={m} className={m === page ? "on" : ""} onClick={() => { go(m); setCert(null); }}>
                <span className="sri-nav-icon">{ICON[m] && (() => { const Icon = ICON[m]; return <Icon size={18} />; })()}</span>
                {m}
                {m === "Requests" && pending > 0 && <em>{pending}</em>}
              </button>
            ))}
          </div>
        ))}
        <div className="sri-sidebar-footer">
          <div className="sri-sidebar-user">
            <div className="sri-avatar">{initials}</div>
            <div className="sri-user-meta">
              <strong>{user}</strong>
              <small>{authUser?.email || role}</small>
            </div>
          </div>
          <button type="button" className="sri-logout-btn" onClick={handleLogout}>
            <span className="sri-nav-icon"><LogOut size={18} /></span>Logout
          </button>
        </div>
      </nav>
      <main>
        <header>
          <div className="sri-topbar-title">
            <h2>{page === "Dashboard" ? `Welcome back, ${user}` : page}</h2>
            <p className="sri-topbar-sub">
              {role === "Instructor"
                ? "Your independent teaching studio & courses"
                : "Your personalized learning overview & courses"}
            </p>
          </div>
          <input placeholder="Search courses..." value={q} onChange={(e) => { setQ(e.target.value); setPage(coursePage); setOpen(null); }} />
          {canSwitchRole && (
            <button type="button" className="sri-btn-switch" onClick={handleSwitchRole}>
              ⇄ {role === "Instructor" ? "Switch to Learner" : "Switch to Instructor"}
            </button>
          )}
          <span className="user">{user} · {role}</span>
          <button className="ghost" onClick={handleLogout}>Logout</button>
        </header>
        <div className="sri-content">
          {note && <p role="status" style={{ color: msgColor(note), fontWeight: 700, marginTop: 0 }}>{note}</p>}
          {content()}
          {page === "Dashboard" && role !== "Super Admin" && <SupportVector onHelp={() => go("Help & Support")} />}
        </div>
      </main>
    </div>
  );
}