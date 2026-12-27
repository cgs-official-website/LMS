import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { HOME_PATHS } from "../utils/roles";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  if (user) return <Navigate to={HOME_PATHS[user.role]} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const loggedIn = await login(email, password);
      navigate(HOME_PATHS[loggedIn.role], { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  }

  return (
    <div className="login">
      <form onSubmit={handleSubmit} className="form login-form">
        <h1>Unified LMS</h1>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit">Log in</button>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  );
}