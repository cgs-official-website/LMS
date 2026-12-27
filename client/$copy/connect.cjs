const fs = require("fs");
const file = "src/App.jsx";
const backup = "src/App.backup.jsx";
if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
let code = fs.readFileSync(backup, "utf8");

function change(from, to) {
  if (!code.includes(from)) {
    console.log("App.jsx-la idhu illa:", from);
    process.exit(1);
  }
  code = code.split(from).join(to);
}

change('import "./App.css";', 'import "./App.css";\nimport Modules from "./Modules.jsx";\nimport { Watch, CourseDetails } from "./Course.jsx";');
change('default: return <p className="box">{page}: coming soon.</p>;', 'default: return <Modules page={page} user={user} />;');
change('case "Settings":', 'case "OldSettings":');
change('<p>Instructor wants to publish <b>{c.title}</b> ({price(c)})</p>', '<CourseDetails c={c} />');
change('<button>Send for approval</button>', '<label>Certificate details<textarea name="certificate" required /></label>\n            <button>Send for approval</button>');
change('<input name="yt" type="url" />', '<input name="yt" type="url" required />');
change('<input name="notes" type="url" />', '<input name="notes" type="url" required />');
change('Certificate: "Certificate is given after completing the course.",', 'Certificate: c.certificate || "Certificate is given after watching the course video.",');
change('Finish a course (Videos and PDFs tab → Mark course as completed)', 'Watch the full course video');

const frame = '<iframe src={`https://www.youtube.com/embed/${ytId(c.yt)}`} title={c.title} allowFullScreen />';
change(frame, '(role === "Learner" ? <Watch key={c.id} id={ytId(c.yt)} storeKey={`${user}-${c.id}`} done={data.done.includes(`course-${c.id}`)} onDone={() => setData((d) => d.done.includes(`course-${c.id}`) ? d : { ...d, done: [...d.done, `course-${c.id}`] })} /> : ' + frame + ')');

// pazhaya "Mark course as completed" button remove
code = code.replace(/\{role === "Learner" && <p><button onClick=\{\(\) => toggle\(`course-.*<\/p>\}/, "");
for (const icon of [" 👋", "👤 ", "📢 ", "📖 "]) code = code.split(icon).join("");

fs.writeFileSync(file, code);
console.log("Done!");