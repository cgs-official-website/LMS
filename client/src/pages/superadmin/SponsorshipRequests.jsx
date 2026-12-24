import { useEffect, useState } from "react";
import api from "../../services/api";

export default function SponsorshipRequests() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  const load = () => api.get("/super-admin/sponsorship").then((r) => setRows(r.data));
  const show = (e) => setError(e.response?.data?.message || "Could not complete the action");
  useEffect(() => { load().catch(show); }, []);

  const act = async (request) => {
    setError("");
    try { await request(); await load(); } catch (e) { show(e); }
  };

  return (
    <div>
      <h1>Sponsorship requests</h1>
      {error && <p role="alert">{error}</p>}
      <table>
        <thead><tr><th>Institution</th><th>Courses</th><th>Seats</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.institution.name}</td>
              <td>{r.courses.map((c) => c.course.title).join(", ")}</td>
              <td>{r.seats}</td>
              <td>{r.status}{r.amount != null && ` · ${r.amount}`}</td>
              <td>
                {["REQUESTED", "QUOTED"].includes(r.status) && (
                  <>
                    <button onClick={() => {
                      const amount = window.prompt("Quote amount", r.amount ?? "");
                      if (amount) act(() => api.patch(`/super-admin/sponsorship/${r.id}/quote`, { amount }));
                    }}>Set quote</button>{" "}
                    <button onClick={() => act(() => api.patch(`/super-admin/sponsorship/${r.id}/reject`))}>Reject</button>{" "}
                  </>
                )}
                {r.status === "QUOTED" && (
                  <button onClick={() => window.confirm("Mark as paid?") &&
                    act(() => api.patch(`/super-admin/sponsorship/${r.id}/paid`))}>Mark paid</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}