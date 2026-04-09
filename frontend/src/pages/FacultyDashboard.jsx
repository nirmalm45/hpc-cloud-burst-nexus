import React, { useState, useEffect } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import toast from "react-hot-toast";
import Sidebar from "../components/common/Sidebar";
import ShapChart from "../components/common/ShapChart";
import { RiskBadge } from "../components/common/RiskBadge";
import { facultyAPI } from "../utils/api";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend);

const CHART_OPTS = {
  responsive: true,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: "#141414" }, ticks: { color: "#555", font: { family: "IBM Plex Mono", size: 10 } } },
    y: { grid: { color: "#141414" }, ticks: { color: "#555", font: { family: "IBM Plex Mono", size: 10 } } },
  },
};

const NAV_ITEMS = [
  { label: "Faculty Portal", items: [
    { id: "heatmap", icon: "◈", label: "Risk Heatmap" },
    { id: "students", icon: "◎", label: "Student List" },
    { id: "analytics", icon: "◇", label: "Analytics" },
  ]},
];

export default function FacultyDashboard() {
  const [activeTab, setActiveTab] = useState("heatmap");
  const [data, setData] = useState({ students: [], total: 0 });
  const [selected, setSelected] = useState(null);
  const [selectedDetails, setSelectedDetails] = useState(null);
  const [filterDept, setFilterDept] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterRisk, setFilterRisk] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadHeatmap();
  }, [filterDept, filterYear]);

  const loadHeatmap = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterDept) params.department = filterDept;
      if (filterYear) params.year = parseInt(filterYear);
      const res = await facultyAPI.getRiskHeatmap(params);
      setData(res.data);
    } catch {
      // Use mock data for demo
      setData(generateMockData());
    } finally {
      setLoading(false);
    }
  };

  const generateMockData = () => {
    const depts = ["CS", "ECE", "Mech", "Civil"];
    const categories = ["Low", "Medium", "High"];
    const students = Array.from({ length: 24 }, (_, i) => ({
      student_id: `mock-${i}`,
      hashed_id: `s${Math.random().toString(36).substr(2, 6)}`,
      department: depts[i % 4],
      year: (i % 4) + 1,
      risk_score: Math.round(Math.random() * 100),
      risk_category: categories[Math.floor(Math.random() * 3)],
      last_assessed: new Date().toISOString(),
      feature_contributions: {
        "Attendance Rate": Math.round(Math.random() * 40),
        "Academic Marks": Math.round(Math.random() * 30),
        "Assignment Delays": Math.round(Math.random() * 20),
        "LMS Engagement": Math.round(Math.random() * 10),
      },
    }));
    return { students, total: students.length };
  };

  const loadStudentDetails = async (studentId) => {
    setSelected(studentId);
    try {
      const res = await facultyAPI.getStudentDetails(studentId);
      setSelectedDetails(res.data);
    } catch {
      // Mock details
      setSelectedDetails({
        student: { hashed_id: "abc123", department: "CS", year: 2 },
        current_risk: { score: 72, category: "High", contributions: { "Attendance Rate": 40, "Academic Marks": 30, "Assignment Delays": 20, "LMS Engagement": 10 } },
        risk_trend: Array.from({ length: 6 }, (_, i) => ({
          score: 60 + i * 3, category: "Medium", date: new Date(Date.now() - (5 - i) * 7 * 86400000).toISOString()
        })),
      });
    }
  };

  const handleDownloadReport = async (studentId) => {
    try {
      const res = await facultyAPI.downloadReport(studentId);
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `report_${studentId}.pdf`;
      a.click();
    } catch {
      toast.error("PDF generation requires reportlab on backend");
    }
  };

  const filtered = data.students.filter(s => !filterRisk || s.risk_category === filterRisk);
  const highCount = data.students.filter(s => s.risk_category === "High").length;
  const medCount = data.students.filter(s => s.risk_category === "Medium").length;
  const lowCount = data.students.filter(s => s.risk_category === "Low").length;

  return (
    <div className="app-layout">
      <Sidebar navItems={NAV_ITEMS} activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="main-content">

        {activeTab === "heatmap" && (
          <div className="fade-in">
            <div className="page-header flex-between">
              <div>
                <div className="page-title">Risk Heatmap</div>
                <div className="page-subtitle">// real-time student mental health risk overview</div>
              </div>
              <button className="btn btn-sm" onClick={loadHeatmap}>↻ Refresh</button>
            </div>

            {/* Stats */}
            <div className="stats-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
              <div className="stat-card">
                <div className="stat-label">Total Students</div>
                <div className="stat-value">{data.total}</div>
              </div>
              <div className="stat-card" style={{ borderLeft: "3px solid var(--risk-high)" }}>
                <div className="stat-label">High Risk</div>
                <div className="stat-value" style={{ color: "var(--risk-high)" }}>{highCount}</div>
                <div className="stat-change">{data.total ? Math.round(highCount / data.total * 100) : 0}%</div>
              </div>
              <div className="stat-card" style={{ borderLeft: "3px solid var(--risk-medium)" }}>
                <div className="stat-label">Medium Risk</div>
                <div className="stat-value" style={{ color: "var(--risk-medium)" }}>{medCount}</div>
                <div className="stat-change">{data.total ? Math.round(medCount / data.total * 100) : 0}%</div>
              </div>
              <div className="stat-card" style={{ borderLeft: "3px solid var(--risk-low)" }}>
                <div className="stat-label">Low Risk</div>
                <div className="stat-value" style={{ color: "var(--risk-low)" }}>{lowCount}</div>
                <div className="stat-change">{data.total ? Math.round(lowCount / data.total * 100) : 0}%</div>
              </div>
            </div>

            {/* Filters */}
            <div className="flex-row mb-4" style={{ gap: 8 }}>
              <select className="form-select" style={{ width: 160 }} value={filterRisk}
                onChange={e => setFilterRisk(e.target.value)}>
                <option value="">All Risk Levels</option>
                <option value="High">High Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="Low">Low Risk</option>
              </select>
              <select className="form-select" style={{ width: 160 }} value={filterYear}
                onChange={e => setFilterYear(e.target.value)}>
                <option value="">All Years</option>
                {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>

            {/* Heatmap Grid */}
            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div className="heatmap-grid">
                  {filtered.map(student => (
                    <div
                      key={student.student_id}
                      className={`heatmap-cell ${student.risk_category}`}
                      onClick={() => loadStudentDetails(student.student_id)}
                      style={{ outline: selected === student.student_id ? "2px solid var(--text)" : "none" }}
                    >
                      <div className="heatmap-id">{student.hashed_id}</div>
                      <div className="heatmap-score">{student.risk_score ?? "--"}</div>
                      <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-3)", marginTop: 4 }}>
                        {student.department} · Y{student.year}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detail Panel */}
              {selectedDetails && (
                <div className="card fade-in" style={{ width: 320, flexShrink: 0, alignSelf: "flex-start" }}>
                  <div className="card-header">
                    <div className="card-title">Student Detail</div>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDownloadReport(selected)}>PDF</button>
                  </div>
                  <div className="text-xs text-muted text-mono mb-4">
                    ID: {selectedDetails.student.hashed_id} · {selectedDetails.student.department} Y{selectedDetails.student.year}
                  </div>
                  <div className="flex-row mb-4">
                    <div className={`risk-circle ${selectedDetails.current_risk.category}`}>
                      <div className="risk-number">{Math.round(selectedDetails.current_risk.score || 0)}</div>
                      <div className="text-xs text-muted">/100</div>
                    </div>
                    <RiskBadge category={selectedDetails.current_risk.category} />
                  </div>
                  <div className="divider" />
                  <div className="card-title mb-4">SHAP Contributors</div>
                  <ShapChart contributions={selectedDetails.current_risk.contributions} />
                  {selectedDetails.risk_trend?.length > 1 && (
                    <>
                      <div className="divider" />
                      <div className="card-title mb-4">Risk Trend</div>
                      <Line
                        data={{
                          labels: selectedDetails.risk_trend.map((_, i) => `W${i + 1}`),
                          datasets: [{
                            data: selectedDetails.risk_trend.map(r => r.score),
                            borderColor: "#f0f0f0",
                            tension: 0.4,
                            pointRadius: 3,
                            pointBackgroundColor: "#f0f0f0",
                          }],
                        }}
                        options={CHART_OPTS}
                        height={120}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "students" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">Student Directory</div>
              <div className="page-subtitle">// sorted by risk level</div>
            </div>
            <div className="card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Department</th>
                    <th>Year</th>
                    <th>Risk Score</th>
                    <th>Risk Category</th>
                    <th>Last Assessed</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {[...data.students]
                    .sort((a, b) => (b.risk_score || 0) - (a.risk_score || 0))
                    .map(s => (
                    <tr key={s.student_id}>
                      <td className="mono">{s.hashed_id}</td>
                      <td>{s.department}</td>
                      <td className="mono">Y{s.year}</td>
                      <td className="mono">{s.risk_score?.toFixed(1) ?? "--"}</td>
                      <td><RiskBadge category={s.risk_category} /></td>
                      <td className="mono" style={{ fontSize: 11 }}>
                        {s.last_assessed ? new Date(s.last_assessed).toLocaleDateString() : "--"}
                      </td>
                      <td>
                        <button className="btn btn-sm" onClick={() => { loadStudentDetails(s.student_id); setActiveTab("heatmap"); }}>
                          View →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">Analytics Overview</div>
              <div className="page-subtitle">// department & risk distribution</div>
            </div>
            <div className="grid-2">
              <div className="card">
                <div className="card-header"><div className="card-title">Risk Distribution</div></div>
                <Bar
                  data={{
                    labels: ["High Risk", "Medium Risk", "Low Risk"],
                    datasets: [{
                      data: [highCount, medCount, lowCount],
                      backgroundColor: ["rgba(239,68,68,0.3)", "rgba(245,158,11,0.3)", "rgba(34,197,94,0.3)"],
                      borderColor: ["var(--risk-high)", "var(--risk-medium)", "var(--risk-low)"],
                      borderWidth: 1,
                      borderRadius: 3,
                    }],
                  }}
                  options={CHART_OPTS}
                  height={160}
                />
              </div>
              <div className="card">
                <div className="card-header"><div className="card-title">High Risk by Year</div></div>
                <Bar
                  data={{
                    labels: ["Year 1", "Year 2", "Year 3", "Year 4"],
                    datasets: [{
                      data: [1, 2, 3, 4].map(y =>
                        data.students.filter(s => s.year === y && s.risk_category === "High").length
                      ),
                      backgroundColor: "rgba(239,68,68,0.2)",
                      borderColor: "var(--risk-high)",
                      borderWidth: 1,
                      borderRadius: 3,
                    }],
                  }}
                  options={CHART_OPTS}
                  height={160}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
