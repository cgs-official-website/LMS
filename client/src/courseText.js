export default function courseText(c, instructorAbout) {
  const t = c.title;
  const own = (value, extra) => (value ? [value, "", ...extra] : extra).join("\n");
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
