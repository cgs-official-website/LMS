import { useCallback, useEffect, useState } from "react";
import { instructorApi } from "../../services/instructorApi";
import { learnerApi } from "../../services/learnerApi";

const list = (v, key) => (Array.isArray(v) ? v : v?.[key] || []);
const errorText = (e) => e.response?.data?.message || e.message || "Request failed";
const when = (d) => (d ? new Date(d).toLocaleString("en-IN") : "No date");
const Link = ({ href, children }) => (href ? <a href={href} target="_blank" rel="noreferrer">{children}</a> : null);

function useLoad(load) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const run = useCallback(async (action) => {
    try {
      if (action) await action();
      setData(await load());
      setError("");
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    }
  }, [load]);
  useEffect(() => { run(); }, [run]);
  return { data, error, run };
}

const Status = ({ state }) => (
  <>
    {state.error && <p className="box" style={{ color: "#dc2626" }}>{state.error}</p>}
    {!state.data && !state.error && <p className="box">Loading...</p>}
  </>
);

const loadExplore = () => learnerApi.exploreCourses();
function Explore() {
  const s = useLoad(loadExplore);
  const courses = list(s.data, "courses");
  return (
    <>
      <Status state={s} />
      {s.data && courses.length === 0 && <p className="box">No approved courses yet.</p>}
      {courses.map((c) => (
        <div className="box" key={c.id}>
          <h3>{c.title}</h3>
          <p><small>{c.category} · {c.instructorName} · {c.price ? `₹${c.price}` : "Free"}</small></p>
          <p style={{ whiteSpace: "pre-wrap" }}>{c.description}</p>
          {c.isEnrolled ? <b style={{ color: "#16a34a" }}>Enrolled</b>
            : c.price > 0 ? <p>Paid course: payment is not connected yet.</p>
            : <button onClick={() => s.run(() => learnerApi.enrollInCourse(c.id))}>Join free course</button>}
        </div>
      ))}
    </>
  );
}

const loadMine = () => learnerApi.listMyEnrollments();
function MyLearning() {
  const s = useLoad(loadMine);
  const rows = list(s.data, "enrollments");
  return (
    <>
      <Status state={s} />
      {s.data && rows.length === 0 && <p className="box">Join a course first.</p>}
      {rows.map((c) => (
        <div className="box" key={c.enrollmentId}>
          <h3>{c.title}</h3>
          <p><small>{c.category} · {c.instructorName}</small></p>
          <progress max="100" value={c.progressPercent} /> {c.progressPercent}%
        </div>
      ))}
    </>
  );
}

const learnerWork = () => learnerApi.listAssignments();
function LearnerWork() {
  const s = useLoad(learnerWork);
  const rows = list(s.data, "assignments");
  const send = (id) => async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget));
    await s.run(() => learnerApi.submitAssignment(id, v));
  };
  return (
    <>
      <Status state={s} />
      {s.data && rows.length === 0 && <p className="box">No assignments yet.</p>}
      {rows.map((a) => (
        <div className="box" key={a.id}>
          <h3>{a.title}</h3>
          <p><small>{a.courseTitle} · {a.maxMarks} marks · Due: {when(a.dueDate)}</small></p>
          <p>{a.description}</p>
          {a.submission ? <b style={{ color: "#16a34a" }}>Submitted</b> : (
            <form onSubmit={send(a.id)}>
              <label>Answer<textarea name="content" required /></label>
              <label>File link (optional)<input name="attachmentUrl" type="url" /></label>
              <button>Submit</button>
            </form>
          )}
        </div>
      ))}
    </>
  );
}

const learnerLive = () => learnerApi.listLiveSessions();
function LearnerLive() {
  const s = useLoad(learnerLive);
  const rows = list(s.data, "sessions");
  return (
    <>
      <Status state={s} />
      {s.data && rows.length === 0 && <p className="box">No live classes yet.</p>}
      {rows.map((l) => (
        <div className="box row" key={l.id}>
          <span><b>{l.title}</b><br /><small>{l.course?.title} · {when(l.scheduledAt)}</small></span>
          <Link href={l.meetingUrl}>Join</Link>
        </div>
      ))}
    </>
  );
}

function TeachForm({ kind, courses }) {
  const live = kind === "live";
  const load = useCallback(() => (live ? instructorApi.listLiveSessions() : instructorApi.listAssignments()), [live]);
  const s = useLoad(load);
  const rows = list(s.data, live ? "sessions" : "assignments");
  const published = courses.filter((c) => c.status === "PUBLISHED");

  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form));
    if (live) v.scheduledAt = new Date(v.scheduledAt).toISOString();
    else if (v.dueDate) v.dueDate = new Date(v.dueDate).toISOString();
    const ok = await s.run(() => (live ? instructorApi.createLiveSession(v) : instructorApi.createAssignment(v)));
    if (ok) form.reset();
  };

  return (
    <>
      <Status state={s} />
      {published.length === 0 ? <p className="box">You need an approved course first.</p> : (
        <form className="box" onSubmit={submit}>
          <label>Course<select name="courseId">{published.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          <label>Title<input name="title" required /></label>
          {live ? (
            <>
              <label>Date and time<input name="scheduledAt" type="datetime-local" required /></label>
              <label>Meeting link<input name="meetingUrl" type="url" required /></label>
            </>
          ) : (
            <>
              <label>Question / details<textarea name="description" required /></label>
              <label>Marks<input name="maxMarks" type="number" min="1" defaultValue="100" /></label>
              <label>Due date<input name="dueDate" type="datetime-local" /></label>
            </>
          )}
          <button>{live ? "Schedule class" : "Create assignment"}</button>
        </form>
      )}
      {rows.map((r) => (
        <p className="box" key={r.id}><b>{r.title}</b><br /><small>{live ? when(r.scheduledAt) : `Due: ${when(r.dueDate)}`}</small></p>
      ))}
    </>
  );
}

const loadLearners = () => instructorApi.listLearners();
function Learners() {
  const s = useLoad(loadLearners);
  const rows = list(s.data, "learners");
  return (
    <>
      <Status state={s} />
      {s.data && rows.length === 0 && <p className="box">No students yet.</p>}
      {rows.map((l, i) => (
        <p className="box" key={l.id || i}><b>{l.name || l.learnerName}</b><br /><small>{l.email} {l.courseTitle}</small></p>
      ))}
    </>
  );
}

export default function cloudModule(page, role, isLearnerAccount, courses) {
  if (role === "Instructor") {
    if (page === "Assignments") return <TeachForm key="work" kind="work" courses={courses} />;
    if (page === "Live classes") return <TeachForm key="live" kind="live" courses={courses} />;
    if (page === "My Learners") return <Learners />;
  }
  if (role === "Learner" && isLearnerAccount) {
    if (page === "Explore Courses") return <Explore />;
    if (page === "My Learning" || page === "Continue Learning") return <MyLearning />;
    if (page === "Assignments") return <LearnerWork />;
    if (page === "Live classes") return <LearnerLive />;
  }
  return null;
}
