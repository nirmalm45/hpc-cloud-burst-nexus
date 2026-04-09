import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { authAPI } from "../utils/api";

const DEPARTMENTS = ["Computer Science", "Electronics", "Mechanical", "Civil", "Business", "Mathematics", "Physics", "Other"];

export default function RegisterPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    email: "", password: "", full_name: "", role: "student",
    department: "Computer Science", year: 1, section: ""
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step === 1) { setStep(2); return; }

    setLoading(true);
    try {
      const userRes = await authAPI.register({
        email: form.email,
        password: form.password,
        full_name: form.full_name,
        role: form.role,
      });
      toast.success("Account created! Please login.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-grid-bg" />
      <div className="auth-box fade-in">
        <div className="auth-logo">⬡ MindGuard</div>
        <div className="auth-tagline">// create your account — step {step} of {form.role === "student" ? 2 : 1}</div>

        <form onSubmit={handleSubmit}>
          {step === 1 && (
            <>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-input" placeholder="Jane Doe"
                  value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="form-input" placeholder="you@institution.edu"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" className="form-input" placeholder="Min. 8 characters"
                  value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                  minLength={8} required />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="student">Student</option>
                  <option value="faculty">Faculty Advisor</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary"
                style={{ width: "100%", justifyContent: "center", marginTop: 8 }}>
                {form.role === "student" ? "Continue →" : "Create Account →"}
              </button>
            </>
          )}

          {step === 2 && form.role === "student" && (
            <>
              <div className="form-group">
                <label className="form-label">Department</label>
                <select className="form-select" value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}>
                  {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Year of Study</label>
                <select className="form-select" value={form.year}
                  onChange={(e) => setForm({ ...form, year: parseInt(e.target.value) })}>
                  {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Section (Optional)</label>
                <input type="text" className="form-input" placeholder="A, B, C..."
                  value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn" onClick={() => setStep(1)}>← Back</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, justifyContent: "center" }}
                  disabled={loading}>
                  {loading ? "Creating..." : "Create Account →"}
                </button>
              </div>
            </>
          )}
        </form>

        <div className="divider" />
        <p className="text-xs text-muted text-mono" style={{ textAlign: "center" }}>
          Have an account?{" "}
          <Link to="/login" style={{ color: "var(--text-2)", textDecoration: "none" }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
