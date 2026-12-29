export default function Certificate({ student = "Student Name", course = "Course Name", date }) {
  return (
    <div style={{ maxWidth: 640, margin: "20px 0", padding: 8, border: "3px solid #312e81", background: "#fff" }}>
      <div style={{ padding: "36px 24px", border: "1px solid #b08d2f", textAlign: "center", fontFamily: "Georgia, serif", color: "#0f172a" }}>
        <h2 style={{ margin: 0, fontSize: 30, color: "#312e81" }}>Certificate of Completion</h2>
        <p>This is to certify that</p>
        <h3 style={{ margin: "8px 0", fontSize: 26, color: "#b08d2f" }}>{student}</h3>
        <p>has successfully completed the course</p>
        <h3 style={{ margin: "8px 0" }}>{course}</h3>
        <p style={{ marginTop: 28 }}>
          {date ? `Date: ${date}` : "Sample preview"} | Unified LMS
        </p>
      </div>
    </div>
  );
}