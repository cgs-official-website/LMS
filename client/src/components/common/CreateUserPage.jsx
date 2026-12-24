import { useState } from "react";
import api from "../../services/api";

export default function CreateUserPage({ title, endpoint, fields }) {
  const emptyForm = Object.fromEntries(fields.map((f) => [f.name, ""]));
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const { data } = await api.post(endpoint, form);
      setMessage(`Created ${data.name}`);
      setForm(emptyForm);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create user");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1>{title}</h1>
      <form onSubmit={handleSubmit} className="form">
        {fields.map((f) => (
          <label key={f.name}>
            {f.label}
            <input
              name={f.name}
              type={f.type || "text"}
              value={form[f.name]}
              onChange={handleChange}
              required
            />
          </label>
        ))}
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Create"}
        </button>
      </form>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}