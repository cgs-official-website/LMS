import { useEffect, useState } from "react";
import api from "../../services/api";

function display(value) {
  if (value === null || value === undefined) return "-";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

export default function ListPage({ title, endpoint, columns }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(endpoint)
      .then((res) => setRows(res.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load data"));
  }, [endpoint]);

  if (error) return <p className="error">{error}</p>;
  if (!rows) return <p>Loading...</p>;

  return (
    <div>
      <h1>{title}</h1>
      {rows.length === 0 ? (
        <p>No records found.</p>
      ) : (
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={col.key}>{display(row[col.key])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}