const groups = [
  ["Main Menu", ["Dashboard", "My Profile", "Explore Courses", "My Learning", "Wishlist", "My Skills & Competencies", "Learning Goals & Milestones"]],
  ["Learning", ["Continue Learning", "Assignments", "Examinations", "Results & Progress", "Certificates", "Personal Study Planner"]],
  ["Payments", ["My Packages", "Payment History"]],
  ["Communication", ["Feedback & Suggestions", "Notifications", "Help & Support"]],
  ["Account", ["Settings"]],
];

export default function LearnerSidebar({ active = "Dashboard", onSelect = () => {} }) {
  return (
    <aside style={{ width: 240, height: "100vh", overflowY: "auto", position: "sticky", top: 0, flexShrink: 0, boxSizing: "border-box", padding: 12, background: "#bae6fd", textAlign: "left" }}>
      <h2 style={{ fontSize: 20, margin: "8px", color: "#0c2d48" }}>Unified LMS</h2>

      {groups.map(([title, items]) => (
        <div key={title}>
          <p style={{ margin: "16px 8px 6px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#47657d" }}>{title}</p>
          {items.map((item) => (
            <button
              key={item}
              onClick={() => onSelect(item)}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 12px", border: 0, borderRadius: 10, cursor: "pointer", fontSize: 14, background: active === item ? "#0369a1" : "transparent", color: active === item ? "#fff" : "#0c2d48" }}
            >
              {item}
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}