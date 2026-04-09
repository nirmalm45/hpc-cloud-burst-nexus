import React, { useState, useEffect } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from "chart.js";
import toast from "react-hot-toast";
import Sidebar from "../components/common/Sidebar";
import { RiskBadge } from "../components/common/RiskBadge";
import { adminAPI } from "../utils/api";

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const NAV_ITEMS = [
  { label: "Admin Portal", items: [
    { id: "overview", icon: "◈", label: "System Overview" },
    { id: "users", icon: "◎", label: "User Management" },
    { id: "config", icon: "◐", label: "Configuration" },
  ]},
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [thresholds, setThresholds] = useState({ low_risk_threshold: 33, medium_risk_threshold: 66 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAnalytics();
    loadUsers();
  }, []);

  const loadAnalytics = async () => {
    try {
      const res = await adminAPI.getAnalytics();
      setAnalytics(res.data);
    } catch {
      setAnalytics({
        total_students: 156,
        high_risk_count: 23,
        medium_risk_count: 58,
        low_risk_count: 75,
        avg_risk_score: 41.2,
        total_feedback_submissions: 342,
        departments: [
          { name: "CS", count: 45 },
          { name: "ECE", count: 38 },
          { name: "Mech", count: 40 },
          { name: "Civil", count: 33 },
        ],
      });
    }
  };

  const loadUsers = async () => {
    try {
      const res = await adminAPI.listUsers();
      setUsers(res.data);
    } catch {
      setUsers([
        { id: "1", email: "student@demo.edu", full_name: "Demo Student", role: "student", is_active: true },
        { id: "2", email: "faculty@demo.edu", full_name: "Demo Faculty", role: "faculty", is_active: true },
        { id: "3", email: "admin@demo.edu", full_name: "Demo Admin", role: "admin", is_active: true },
      ]);
    }
  };

  const handleToggleUser = async (userId) => {
    try {
      await adminAPI.toggleUser(userId);
      setUsers(users.map(u => u.id === userId ? { ...u, is_active: !u.is_active } : u));
      toast.success("User status updated");
    } catch { toast.error("Failed to update user"); }
  };

  const handleSaveThresholds = async () => {
    try {
      await adminAPI.updateThresholds(thresholds);
      toast.success("Thresholds updated");
    } catch { toast.error("Failed to update thresholds"); }
  };

  const CHART_OPTS = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: "#141414" }, ticks: { color: "#555", font: { family: "IBM Plex Mono", size: 10 } } },
      y: { grid: { color: "#141414" }, ticks: { color: "#555", font: { family: "IBM Plex Mono", size: 10 } } },
    },
  };

  return (
    <div className="app-layout">
      <Sidebar navItems={NAV_ITEMS} activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="main-content">

        {activeTab === "overview" && analytics && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">System Overview</div>
              <div className="page-subtitle">// MindGuard admin analytics</div>
            </div>

            <div className="stats-grid">
              {[
                { label: "Total Students", value: analytics.total_students },
                { label: "High Risk", value: analytics.high_risk_count, color: "var(--risk-high)" },
                { label: "Medium Risk", value: analytics.medium_risk_count, color: "var(--risk-medium)" },
                { label: "Low Risk", value: analytics.low_risk_count, color: "var(--risk-low)" },
                { label: "Avg Risk Score", value: analytics.avg_risk_score.toFixed(1) },
                { label: "Feedback Submitted", value: analytics.total_feedback_submissions },
              ].map(({ label, value, color }) => (
                <div key={label} className="stat-card">
                  <div className="stat-label">{label}</div>
                  <div className="stat-value" style={{ color: color || "var(--text)" }}>{value}</div>
                </div>
              ))}
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-header"><div className="card-title">Risk Distribution</div></div>
                <Doughnut
                  data={{
                    labels: ["High", "Medium", "Low"],
                    datasets: [{
                      data: [analytics.high_risk_count, analytics.medium_risk_count, analytics.low_risk_count],
                      backgroundColor: ["rgba(239,68,68,0.4)", "rgba(245,158,11,0.4)", "rgba(34,197,94,0.4)"],
                      borderColor: ["var(--risk-high)", "var(--risk-medium)", "var(--risk-low)"],
                      borderWidth: 2,
                    }],
                  }}
                  options={{ plugins: { legend: { labels: { color: "#555", font: { family: "IBM Plex Mono", size: 10 } } } } }}
                  height={180}
                />
              </div>
              <div className="card">
                <div className="card-header"><div className="card-title">Students by Department</div></div>
                <Bar
                  data={{
                    labels: analytics.departments.map(d => d.name),
                    datasets: [{
                      data: analytics.departments.map(d => d.count),
                      backgroundColor: "rgba(240,240,240,0.1)",
                      borderColor: "#f0f0f0",
                      borderWidth: 1,
                      borderRadius: 3,
                    }],
                  }}
                  options={CHART_OPTS}
                  height={180}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "users" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">User Management</div>
              <div className="page-subtitle">// manage system access and roles</div>
            </div>
            <div className="card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td>{u.full_name}</td>
                      <td className="mono">{u.email}</td>
                      <td>
                        <span className="risk-badge" style={{ textTransform: "uppercase" }}>{u.role}</span>
                      </td>
                      <td>
                        <span style={{ fontSize: 11, fontFamily: "var(--font-mono)",
                          color: u.is_active ? "var(--risk-low)" : "var(--text-3)" }}>
                          {u.is_active ? "● Active" : "○ Inactive"}
                        </span>
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${u.is_active ? "btn-danger" : ""}`}
                          onClick={() => handleToggleUser(u.id)}
                        >
                          {u.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "config" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">System Configuration</div>
              <div className="page-subtitle">// configure risk thresholds and model parameters</div>
            </div>

            <div className="card" style={{ maxWidth: 520 }}>
              <div className="card-header"><div className="card-title">Risk Classification Thresholds</div></div>
              <p className="text-xs text-muted text-mono mb-4">
                Scores below Low threshold = Low risk. Between Low and Medium = Medium. Above Medium = High.
              </p>

              <div className="form-group">
                <label className="form-label">Low Risk Ceiling ({thresholds.low_risk_threshold})</label>
                <input type="range" className="form-slider" min={10} max={50}
                  value={thresholds.low_risk_threshold}
                  onChange={e => setThresholds({ ...thresholds, low_risk_threshold: parseInt(e.target.value) })} />
                <div className="form-hint">Scores below {thresholds.low_risk_threshold} → Low Risk (green)</div>
              </div>

              <div className="form-group">
                <label className="form-label">Medium Risk Ceiling ({thresholds.medium_risk_threshold})</label>
                <input type="range" className="form-slider" min={51} max={85}
                  value={thresholds.medium_risk_threshold}
                  onChange={e => setThresholds({ ...thresholds, medium_risk_threshold: parseInt(e.target.value) })} />
                <div className="form-hint">Scores {thresholds.low_risk_threshold}–{thresholds.medium_risk_threshold} → Medium Risk (yellow)</div>
              </div>

              <div className="card card-sm mb-4" style={{ background: "var(--bg-3)" }}>
                <div className="text-xs text-mono" style={{ lineHeight: 2 }}>
                  <span style={{ color: "var(--risk-low)" }}>● Low: </span>0 – {thresholds.low_risk_threshold}&nbsp;&nbsp;
                  <span style={{ color: "var(--risk-medium)" }}>◆ Medium: </span>{thresholds.low_risk_threshold} – {thresholds.medium_risk_threshold}&nbsp;&nbsp;
                  <span style={{ color: "var(--risk-high)" }}>■ High: </span>{thresholds.medium_risk_threshold} – 100
                </div>
              </div>

              <button className="btn btn-primary" onClick={handleSaveThresholds}>
                Save Thresholds →
              </button>
            </div>

            <div className="card mt-4" style={{ maxWidth: 520 }}>
              <div className="card-header"><div className="card-title">System Info</div></div>
              <div className="text-xs text-mono" style={{ color: "var(--text-2)", lineHeight: 2.4 }}>
                <div>Version: <span style={{ color: "var(--text)" }}>MindGuard v1.0.0</span></div>
                <div>ML Model: <span style={{ color: "var(--text)" }}>Random Forest (scikit-learn)</span></div>
                <div>Explainability: <span style={{ color: "var(--text)" }}>SHAP TreeExplainer</span></div>
                <div>Database: <span style={{ color: "var(--text)" }}>PostgreSQL 15</span></div>
                <div>Privacy: <span style={{ color: "var(--risk-low)" }}>SHA-256 ID hashing + PII anonymization</span></div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
