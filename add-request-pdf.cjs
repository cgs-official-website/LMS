// Run inside LMS-git (after fix-course-page.cjs):  node add-request-pdf.cjs
const fs = require("fs");
const dir = "client/src/";
for (const f of ["App.jsx", "Records.jsx", "courseText.js"])
  if (!fs.existsSync(dir + f)) { console.log(f + " illa. Mudhalla apply-changes.cjs, fix-course-page.cjs run pannunga."); process.exit(1); }

const read = (f) => fs.readFileSync(dir + f, "utf8").replace(/\r\n/g, "\n");
let app = read("App.jsx"), rec = read("Records.jsx");
const failed = [];

// request message when a course is sent
if (!app.includes("Request sent to Super Admin: ")) {
  const find = 'status: "Pending" }] }));';
  if (app.includes(find)) app = app.replace(find, () => 'status: "Pending" }], msgs: [msg("Instructor", `Request sent to Super Admin: "${v.title}". Waiting for approval.`), ...d.msgs] }));');
  else failed.push("request message");
}
// request status box on the instructor dashboard
if (!app.includes("<RequestStatus")) {
  const find = '<div className="hero">';
  if (app.includes(find)) app = 'import RequestStatus from "./RequestStatus.jsx";\n' + app.replace(find, () => '{role === "Instructor" && <RequestStatus courses={courses} />}\n            ' + find);
  else failed.push("dashboard box");
}
// PDF for every course
if (!rec.includes("openNotes")) {
  const cell = /<td>\{\/\^https\?:\/\.test\(c\.notes[^\n]*<\/td>/;
  if (cell.test(rec)) rec = 'import openNotes from "./notesPdf.js";\n' + rec.replace(cell, () => '<td>{/^https?:/.test(c.notes || "") ? <a href={c.notes} target="_blank" rel="noreferrer">Open</a> : <a href="#" onClick={(e) => { e.preventDefault(); openNotes(c); }}>Open</a>}</td>');
  else failed.push("PDF column");
}
if (failed.length) { console.log("Edhuvum maathala. Kandupidikka mudiyaadhadhu:", failed.join(", ")); process.exit(1); }

fs.writeFileSync(dir + "RequestStatus.jsx", `export default function RequestStatus({ courses }) {
  const sent = courses.filter((c) => c.id > 1000).reverse();
  const text = { Pending: "Request sent to Super Admin. Waiting for approval.", Approved: "Super Admin approved your course.", Rejected: "Super Admin rejected your course." };
  return (
    <div className="box">
      <h3>My request messages</h3>
      {sent.length === 0 && <p>No requests sent yet.</p>}
      {sent.map((c) => (
        <p key={c.id} style={{ color: c.status === "Approved" ? "#16a34a" : "#dc2626", fontWeight: 700 }}>
          {c.title}: {text[c.status]}
        </p>
      ))}
    </div>
  );
}
`);
fs.writeFileSync(dir + "notesPdf.js", `import courseText from "./courseText.js";

// builds a simple one page PDF of course notes in the browser
export function buildPdf(c) {
  const info = courseText(c);
  const lines = [c.title + " - Course notes", "", ...info["Course information"].split("\\n"), "", "Course outline", ...info["Course outline"].split("\\n")];
  const clean = (s) => s.replace(/[^\\x20-\\x7e]/g, "").slice(0, 90).replace(/[\\\\()]/g, "\\\\$&");
  const size = Math.min(11, Math.floor(700 / lines.length));
  const body = "BT /F1 " + size + " Tf " + (size + 3) + " TL 50 800 Td " + lines.map((l) => "(" + clean(l) + ") Tj T*").join(" ") + " ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + body.length + " >>\\nstream\\n" + body + "\\nendstream",
  ];
  let pdf = "%PDF-1.4\\n";
  const at = objects.map((o, i) => { const start = pdf.length; pdf += i + 1 + " 0 obj\\n" + o + "\\nendobj\\n"; return start; });
  const xref = pdf.length;
  pdf += "xref\\n0 6\\n0000000000 65535 f \\n" + at.map((n) => String(n).padStart(10, "0") + " 00000 n \\n").join("");
  return pdf + "trailer\\n<< /Size 6 /Root 1 0 R >>\\nstartxref\\n" + xref + "\\n%%EOF";
}

export default function openNotes(c) {
  window.open(URL.createObjectURL(new Blob([buildPdf(c)], { type: "application/pdf" })), "_blank");
}
`);
for (const [f, s] of [["App.jsx", app], ["Records.jsx", rec]]) {
  if (!fs.existsSync(dir + f + ".before-pdf")) fs.copyFileSync(dir + f, dir + f + ".before-pdf");
  fs.writeFileSync(dir + f, s);
}
console.log("Request msg, PDF mudinjadhu.");
