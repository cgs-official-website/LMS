export default function SupportVector({ onHelp }) {
  return (
    <div className="box" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 24, marginTop: 16 }}>
      <svg viewBox="0 0 240 150" width="240" role="img" aria-label="Support">
        <circle cx="120" cy="75" r="70" fill="#e0e7ff" />
        <circle cx="120" cy="62" r="28" fill="#fcd9b6" />
        <path d="M72 140c4-34 24-46 48-46s44 12 48 46z" fill="#4f46e5" />
        <path d="M88 64c0-44 64-44 64 0" fill="none" stroke="#0f766e" strokeWidth="6" />
        <rect x="82" y="58" width="12" height="24" rx="6" fill="#0f766e" />
        <rect x="146" y="58" width="12" height="24" rx="6" fill="#0f766e" />
        <path d="M152 80q-4 16-24 14" fill="none" stroke="#0f766e" strokeWidth="4" />
      </svg>
      <div>
        <h3>Need help?</h3>
        <p>Course, video, PDF or certificate problem irundha sollunga.</p>
        <button onClick={onHelp}>Get help</button>
      </div>
    </div>
  );
}