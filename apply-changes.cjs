// Run inside LMS-git:  node apply-changes.cjs
const fs = require("fs");
const APP = "client/src/App.jsx";
if (!fs.existsSync(APP)) { console.log("LMS-git folder-kulla irundhu run pannunga."); process.exit(1); }
if (!fs.existsSync("client/src/Certificate.jsx")) { console.log("client/src/Certificate.jsx illa. Adha mudhalla create pannunga."); process.exit(1); }

const original = fs.readFileSync(APP, "utf8");
let s = original.replace(/\r\n/g, "\n");
const failed = [];
// name, find, replacement, text that shows it is already done
function edit(name, find, put, done) {
  if (s.includes(done)) return;
  if (!s.includes(find)) return failed.push(name);
  s = s.replace(find, () => put);
}
const before = (name, anchor, code, done) => edit(name, anchor, code + anchor, done);

if (!s.includes('from "./Certificate')) s = 'import Certificate from "./Certificate";\n' + s;
if (!s.includes('from "./Records')) s = 'import Records, { msgColor } from "./Records.jsx";\n' + s;

edit("menu", '"Create Course", "My Learners"', '"Create Course", "My Requests", "My Learners"', '"My Requests", "My Learners"');
before("request page", 'case "Requests":',
  'case "My Requests":\n        return <Records courses={courses.filter((c) => c.status !== "Approved" || c.id > 1000)} />;\n      ', 'case "My Requests":');
before("instructor records", '{role === "Learner" && (',
  '{role === "Instructor" && <Records courses={courses} />}\n            ', '{role === "Instructor" && <Records');
const review = '<button onClick={() => go("Requests")}>Review requests ({pending})</button>';
edit("super admin records", review, review + '\n        <Records courses={courses} />', review + '\n        <Records');
edit("top message colour", '<p role="status">{note}</p>',
  '<p role="status" style={{ color: msgColor(note), fontWeight: 700 }}>{note}</p>', 'color: msgColor(note)');
edit("announcement colour", '.slice(0, 4).map((m, i) => <p key={i}>',
  '.slice(0, 4).map((m, i) => <p key={i} style={{ color: msgColor(m.text) }}>', '<p key={i} style={{ color: msgColor');
edit("message page colour", 'map((m, i) => <p className="box" key={i}>',
  'map((m, i) => <p className="box" key={i} style={{ color: msgColor(m.text) }}>', '<p className="box" key={i} style={{ color: msgColor');
edit("certificate", '{tab === "Videos and PDFs" ? lessons(c) :',
  '{tab === "Certificate" ? <Certificate course={c.title} student={role === "Learner" ? user : undefined} /> : tab === "Videos and PDFs" ? lessons(c) :', 'tab === "Certificate" ? <Certificate');

if (failed.length) { console.log("Edhuvum maathala. Kandupidikka mudiyaadhadhu:", failed.join(", ")); process.exit(1); }

const records = `export const msgColor = (t = "") => (/approved/i.test(t) ? "green" : "red");

const colors = { Pending: "#dc2626", Approved: "#16a34a", Rejected: "#6b7280" };

export default function Records({ courses }) {
  const rows = [...courses].sort((a, b) => (b.status === "Pending") - (a.status === "Pending"));
  return (
    <div className="box" style={{ overflowX: "auto" }}>
      <h3>Records</h3>
      <table>
        <thead>
          <tr>{["Course", "Category", "Fee", "Instructor", "Status", "About", "Video", "PDF"].map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td>{c.title}</td>
              <td>{c.cat}</td>
              <td>{Number(c.price) ? "₹" + c.price : "Free"}</td>
              <td>{c.by}</td>
              <td><b style={{ color: "#fff", background: colors[c.status], padding: "4px 10px", borderRadius: 12 }}>{c.status}</b></td>
              <td>{c.about}</td>
              <td>{c.yt ? <a href={c.yt.startsWith("http") ? c.yt : "https://youtu.be/" + c.yt} target="_blank" rel="noreferrer">Watch</a> : "-"}</td>
              <td>{/^https?:/.test(c.notes || "") ? <a href={c.notes} target="_blank" rel="noreferrer">Open</a> : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
`;
if (!fs.existsSync(APP + ".before-change")) fs.writeFileSync(APP + ".before-change", original);
fs.writeFileSync("client/src/Records.jsx", records);
fs.writeFileSync(APP, s);
console.log("Ellaa maatramum mudinjadhu.");
