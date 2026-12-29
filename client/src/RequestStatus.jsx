export default function RequestStatus({ courses }) {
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
