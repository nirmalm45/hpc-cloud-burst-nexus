import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.full_name.split(" ")[0]}!`);
      const routes = { student: "/student", faculty: "/faculty", admin: "/admin" };
      navigate(routes[user.role] || "/");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-grid-bg" />
      <div className="auth-box fade-in">
        <div className="auth-logo">⬡ MindGuard</div>
        <div className="auth-tagline">// early mental health risk detection</div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="you@institution.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
            disabled={loading}
          >
            {loading ? "Authenticating..." : "Sign In →"}
          </button>
        </form>

        <div className="divider" />

        <p className="text-xs text-muted text-mono" style={{ textAlign: "center" }}>
          No account?{" "}
          <Link to="/register" style={{ color: "var(--text-2)", textDecoration: "none" }}>
            Register here
          </Link>
        </p>

        {/* Demo credentials */}
        <div className="card card-sm mt-4" style={{ background: "var(--bg-3)" }}>
          <div className="text-xs text-muted text-mono mb-4">// demo credentials</div>
          <div className="text-xs text-mono" style={{ color: "var(--text-2)", lineHeight: 2 }}>
            <div>student@demo.edu / demo1234</div>
            <div>faculty@demo.edu / demo1234</div>
            <div>admin@demo.edu / demo1234</div>
          </div>
        </div>

        <div className="privacy-banner mt-4">
          <span>🔒</span>
          <span>All data is anonymized and encrypted. Student identities are never stored in plain text.</span>
        </div>
      </div>
    </div>
  );
}
