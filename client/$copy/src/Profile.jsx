export default function Profile({ role, user, saved = {}, onSubmit }) {
  const teacher = role === "Instructor";
  const fields = [
    ["name", "Full name", "text", "Your name", user],
    ["email", "Email", "email", "name@example.com"],
    ["phone", "Phone", "tel", "10 digit mobile number"],
    ["city", "City", "text", "Your city"],
    ["qualification", "Qualification", "text", "Example: B.Sc Computer Science"],
    teacher
      ? ["expertise", "Teaching subject", "text", "Example: Python, Java"]
      : ["college", "School / College", "text", "Your institution"],
    teacher
      ? ["experience", "Experience (years)", "number", "Example: 2"]
      : ["interest", "Interested subject", "text", "Example: Web Development"],
  ];

  return (
    <div className="box" style={{ maxWidth: 800 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: "#4f46e5", color: "#fff", display: "grid", placeItems: "center", fontSize: 30, fontWeight: 700 }}>
          {(saved.name || user).charAt(0).toUpperCase()}
        </div>
        <div>
          <h3 style={{ margin: 0 }}>{saved.name || user}</h3>
          <span className="badge">{role}</span>
        </div>
      </div>

      <form onSubmit={onSubmit}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
          {fields.map(([key, label, type, hint, start]) => (
            <label key={key}>
              {label}
              <input name={key} type={type} placeholder={hint} defaultValue={saved[key] || start || ""} required={key === "name"} />
            </label>
          ))}
        </div>
        <label style={{ display: "block", margin: "16px 0" }}>
          About you
          <textarea name="about" rows="4" placeholder="Ungala pathi konjam ezhudhunga" defaultValue={saved.about || ""} />
        </label>
        <button>Save profile</button>
      </form>
    </div>
  );
}