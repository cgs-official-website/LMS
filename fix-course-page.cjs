// Run inside LMS-git:  node fix-course-page.cjs
const fs = require("fs");
const APP = "client/src/App.jsx";
if (!fs.existsSync(APP)) { console.log("LMS-git folder-kulla irundhu run pannunga."); process.exit(1); }
const original = fs.readFileSync(APP, "utf8");
let s = original.replace(/\r\n/g, "\n");
const failed = [];

// 1. records only on the instructor dashboard, not on the course page
const REC = '{role === "Instructor" && <Records courses={courses} />}';
s = s.split(REC + "\n            ").join("");
const dash = /\{role === "Learner" && \(\s*<>\s*<h3>Recommended for you/;
if (dash.test(s)) s = s.replace(dash, (m) => REC + "\n            " + m);
else failed.push("dashboard");

// 2. longer text for the course tabs
if (!s.includes("...courseText(")) {
  const block = /"Course information": c\.about,[\s\S]*?"Instructor bio": [^\n]*\n/;
  if (block.test(s)) {
    s = s.replace(block, () => "...courseText(c, data.profile.Instructor?.about),\n");
    s = 'import courseText from "./courseText.js";\n' + s;
  } else failed.push("course tabs");
}

// 3. more rows in Summary
const row = '["Starts", day(c.start, 0)]]';
if (!s.includes('["Exam date"')) {
  if (s.includes(row)) s = s.replace(row, () => '["Starts", day(c.start, 0)], ["Enrolment ends", day(c.start, 7)], ["Exam registration ends", day(c.start, 25)], ["Exam date", day(c.start, c.weeks * 7 + 14)], ["Instructor", c.by], ["Learners enrolled", approved.filter((x) => x.course === c.id).length], ["Certificate", "Given after the full course video"]]');
  else failed.push("summary");
}
if (failed.length) { console.log("Edhuvum maathala. Kandupidikka mudiyaadhadhu:", failed.join(", ")); process.exit(1); }

const text = `export default function courseText(c, instructorAbout) {
  const t = c.title;
  const own = (value, extra) => (value ? [value, "", ...extra] : extra).join("\\n");
  const custom = c.outline && !c.outline.startsWith("Week 1: Introduction") ? c.outline : "";
  const stages = ["Introduction and setup", "Basic concepts", "Core topics", "Worked examples", "Guided practice", "Intermediate topics", "Problem solving", "Common mistakes", "Real world use", "Mini project", "Revision", "Final assessment"];
  const n = Number(c.weeks) || 4;
  const weeks = Array.from({ length: n }, (_, i) => {
    const from = Math.floor((i * stages.length) / n);
    const to = Math.max(from + 1, Math.floor(((i + 1) * stages.length) / n));
    return "Week " + (i + 1) + ": " + stages.slice(from, to).join(", ");
  });
  return {
    "Course information": own(c.about, [
      "Course: " + t,
      "Category: " + c.cat,
      "Duration: " + c.weeks + " weeks",
      "Who can join: students, working people and anyone interested in " + t + ".",
      "Before you start: basic computer use and interest to learn are enough.",
      "What you learn: the basic ideas of " + t + ", step by step.",
      "How you learn: video lessons, PDF notes and practice work.",
      "Weekly time: plan about 3 to 4 hours.",
      "Practice: try every example yourself after watching.",
      "Doubts: use Help & Support from the menu.",
      "Assessment: assignments and a final exam.",
      "Certificate: given after you watch the full course video.",
    ]),
    "Course outline": own(custom, [
      ...weeks,
      "Each week: watch the video lesson.",
      "Each week: read the PDF notes.",
      "Each week: write short notes in your own words.",
      "Each week: finish the practice questions.",
      "Each week: note your doubts and clear them.",
      "Before the exam: revise every week once.",
    ]),
    "Books and references": own(c.books && c.books !== "See the Videos and PDFs tab" ? c.books : "", [
      "Main reading for " + t + ": see the course PDF in Videos and PDFs.",
      "Video lessons: Videos and PDFs tab.",
      "1. Read the topic once before the video.",
      "2. Watch the lecture without skipping.",
      "3. Mark the important points.",
      "4. Try the examples yourself.",
      "5. Make a one page summary for each week.",
      "6. Solve the practice questions.",
      "7. Compare your notes with the reference book.",
      "8. Revise the summaries before the exam.",
    ]),
    "Instructor bio": own(instructorAbout, [
      "Instructor: " + c.by,
      "Course handled: " + t,
      "Subject area: " + c.cat,
      "Teaching style: simple explanation with examples.",
      "Lessons: arranged week by week.",
      "Materials: video lessons and PDF notes.",
      "Practice: assignments to check understanding.",
      "Live classes: see the schedule on the dashboard.",
      "Doubt clearing: through Help & Support.",
      "Goal: help every learner finish the course with confidence.",
    ]),
  };
}
`;
// keep the book names already listed in App.jsx
const withBooks = s.replace("...courseText(c, data.profile.Instructor?.about),", () =>
  '...courseText({ ...c, books: BOOKS[c.title] ? BOOKS[c.title].join("\\n") : c.books }, data.profile.Instructor?.about),');
if (!fs.existsSync(APP + ".before-fix")) fs.writeFileSync(APP + ".before-fix", original);
fs.writeFileSync("client/src/courseText.js", text);
fs.writeFileSync(APP, withBooks);
console.log("Fix mudinjadhu.");
