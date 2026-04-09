import React, { useState, useEffect, useRef } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, Filler
} from "chart.js";
import { Line, Bar } from "react-chartjs-2";
import toast from "react-hot-toast";
import Sidebar from "../components/common/Sidebar";
import ShapChart from "../components/common/ShapChart";
import { RiskBadge, RiskCircle } from "../components/common/RiskBadge";
import { predictionAPI, studentAPI } from "../utils/api";
import { useAuth } from "../context/AuthContext";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const CHART_OPTIONS = {
  responsive: true,
  plugins: { legend: { display: false }, tooltip: { backgroundColor: "#111", borderColor: "#222", borderWidth: 1 } },
  scales: {
    x: { grid: { color: "#141414" }, ticks: { color: "#555", font: { family: "IBM Plex Mono", size: 10 } } },
    y: { grid: { color: "#141414" }, ticks: { color: "#555", font: { family: "IBM Plex Mono", size: 10 } } },
  },
};

const CHATBOT_RESPONSES = {
  stress: "Feeling stressed is very common during studies. Try breaking your tasks into smaller steps, and remember to take short breaks every 45 minutes.",
  anxiety: "Academic anxiety affects many students. Deep breathing exercises (4-7-8 technique) and talking to a counselor can help significantly.",
  burnout: "Burnout is a serious sign that you need rest. It's okay to step back. Speak with a faculty advisor or counselor immediately.",
  help: "I'm here to support you. You can ask me about stress management, study techniques, or mental wellness resources.",
  default: "Thank you for sharing. Remember, seeking help is a sign of strength. Would you like me to suggest some wellness resources?",
};

function getChatResponse(text) {
  const lower = text.toLowerCase();
  if (lower.includes("stress") || lower.includes("overwhelmed")) return CHATBOT_RESPONSES.stress;
  if (lower.includes("anxious") || lower.includes("anxiety") || lower.includes("worried")) return CHATBOT_RESPONSES.anxiety;
  if (lower.includes("burnout") || lower.includes("exhausted") || lower.includes("tired")) return CHATBOT_RESPONSES.burnout;
  if (lower.includes("help") || lower.includes("support")) return CHATBOT_RESPONSES.help;
  return CHATBOT_RESPONSES.default;
}

const NAV_ITEMS = [
  { label: "Student Portal", items: [
    { id: "overview", icon: "◈", label: "Overview" },
    { id: "assessment", icon: "◎", label: "Risk Assessment" },
    { id: "feedback", icon: "◐", label: "Submit Feedback" },
    { id: "trends", icon: "◇", label: "Academic Trends" },
    { id: "chatbot", icon: "◉", label: "Support Chatbot" },
  ]},
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [riskResult, setRiskResult] = useState(null);
  const [trends, setTrends] = useState(null);
  const [history, setHistory] = useState([]);
  const [chatMessages, setChatMessages] = useState([
    { role: "bot", text: "Hi! I'm your MindGuard support assistant. How are you feeling today?" }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [metrics, setMetrics] = useState({
    attendance_percentage: 75,
    internal_marks: 65,
    marks_trend: 0,
    assignment_delay_days: 2,
    lms_engagement_score: 60,
  });
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackResult, setFeedbackResult] = useState(null);
  const [loading, setLoading] = useState({});

  const setLoad = (key, val) => setLoading(p => ({ ...p, [key]: val }));

  useEffect(() => {
    loadTrends();
    loadHistory();
  }, []);

  const loadTrends = async () => {
    try {
      const res = await studentAPI.getAcademicTrends();
      setTrends(res.data);
    } catch {}
  };

  const loadHistory = async () => {
    try {
      const res = await predictionAPI.getHistory();
      setHistory(res.data);
    } catch {}
  };

  const handleRiskPredict = async () => {
    setLoad("predict", true);
    try {
      const res = await predictionAPI.predictRisk(metrics);
      setRiskResult(res.data);
      toast.success("Risk assessment complete");
      loadHistory();
    } catch (e) {
      toast.error("Prediction failed");
    } finally {
      setLoad("predict", false);
    }
  };

  const handleFeedback = async (e) => {
    e.preventDefault();
    if (feedbackText.length < 10) return toast.error("Please enter at least 10 characters");
    setLoad("feedback", true);
    try {
      const res = await predictionAPI.analyzeSentiment(feedbackText);
      setFeedbackResult(res.data);
      setFeedbackText("");
      toast.success("Feedback submitted anonymously");
    } catch {
      toast.error("Submission failed");
    } finally {
      setLoad("feedback", false);
    }
  };

  const handleChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setTimeout(() => {
      setChatMessages(prev => [...prev, { role: "bot", text: getChatResponse(userMsg) }]);
    }, 600);
  };

  const latest = history[0];
  const sentimentColors = { Positive: "var(--risk-low)", Neutral: "var(--text-3)", Negative: "var(--risk-high)" };

  return (
    <div className="app-layout">
      <Sidebar navItems={NAV_ITEMS} activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="main-content">
        {/* ── Overview ── */}
        {activeTab === "overview" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">Good day, {user?.full_name?.split(" ")[0]} 👋</div>
              <div className="page-subtitle">// your mental wellness overview</div>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Current Risk Score</div>
                <div className="stat-value" style={{ color: latest ? (latest.risk_category === "Low" ? "var(--risk-low)" : latest.risk_category === "Medium" ? "var(--risk-medium)" : "var(--risk-high)") : "var(--text-3)" }}>
                  {latest ? Math.round(latest.risk_score) : "--"}
                </div>
                <div className="stat-change">out of 100</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Risk Category</div>
                <div className="stat-value" style={{ fontSize: 18, paddingTop: 6 }}>
                  {latest ? <RiskBadge category={latest.risk_category} /> : <span style={{ color: "var(--text-3)", fontSize: 14 }}>Not assessed</span>}
                </div>
                <div className="stat-change">latest assessment</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Assessments</div>
                <div className="stat-value">{history.length}</div>
                <div className="stat-change">since enrollment</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Data Privacy</div>
                <div className="stat-value" style={{ fontSize: 14, paddingTop: 6, color: "var(--risk-low)" }}>Protected</div>
                <div className="stat-change">ID anonymized</div>
              </div>
            </div>

            {latest && (
              <div className="card mb-4">
                <div className="card-header">
                  <div className="card-title">Latest Risk Analysis — SHAP Explanation</div>
                  <RiskBadge category={latest.risk_category} />
                </div>
                <div className="flex-row mb-4">
                  <RiskCircle score={latest.risk_score} category={latest.risk_category} />
                  <div>
                    <div className="text-sm text-muted text-mono">AI-identified contributing factors</div>
                    <div className="text-xs text-muted text-mono mt-4">Each bar shows how much that factor contributed to your risk score</div>
                  </div>
                </div>
                <ShapChart contributions={latest.feature_contributions} />
              </div>
            )}

            {history.length > 1 && (
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Risk Score Trend</div>
                </div>
                <Line
                  data={{
                    labels: history.slice().reverse().map((_, i) => `Week ${i + 1}`),
                    datasets: [{
                      data: history.slice().reverse().map(h => h.risk_score),
                      borderColor: "#f0f0f0",
                      backgroundColor: "rgba(240,240,240,0.05)",
                      tension: 0.4,
                      fill: true,
                      pointRadius: 4,
                      pointBackgroundColor: "#f0f0f0",
                    }],
                  }}
                  options={CHART_OPTIONS}
                  height={80}
                />
              </div>
            )}

            <div className="privacy-banner mt-4">
              <span>🔒</span>
              <span>Your data is protected. Student identifiers are hashed using SHA-256. Text submissions are anonymized before storage. Only aggregate insights are visible to faculty.</span>
            </div>
          </div>
        )}

        {/* ── Risk Assessment ── */}
        {activeTab === "assessment" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">Risk Self-Assessment</div>
              <div className="page-subtitle">// input your academic metrics for AI analysis</div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Academic Metrics</div>
                </div>

                {[
                  { key: "attendance_percentage", label: "Attendance (%)", min: 0, max: 100 },
                  { key: "internal_marks", label: "Internal Marks (%)", min: 0, max: 100 },
                  { key: "marks_trend", label: "Marks Trend (±)", min: -30, max: 30 },
                  { key: "assignment_delay_days", label: "Avg Assignment Delay (days)", min: 0, max: 20 },
                  { key: "lms_engagement_score", label: "LMS Engagement (%)", min: 0, max: 100 },
                ].map(({ key, label, min, max }) => (
                  <div key={key} className="form-group">
                    <label className="form-label">{label}</label>
                    <div className="flex-row">
                      <input
                        type="range"
                        className="form-slider"
                        min={min}
                        max={max}
                        value={metrics[key]}
                        onChange={(e) => setMetrics({ ...metrics, [key]: parseFloat(e.target.value) })}
                        style={{ flex: 1 }}
                      />
                      <span className="text-mono text-sm" style={{ width: 40, textAlign: "right" }}>
                        {metrics[key]}
                      </span>
                    </div>
                  </div>
                ))}

                <button
                  className="btn btn-primary"
                  style={{ width: "100%", justifyContent: "center" }}
                  onClick={handleRiskPredict}
                  disabled={loading.predict}
                >
                  {loading.predict ? "Analyzing..." : "Run AI Assessment →"}
                </button>
              </div>

              {riskResult ? (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">Assessment Result</div>
                    <RiskBadge category={riskResult.risk_category} />
                  </div>

                  <div className="flex-row mb-4" style={{ gap: 16 }}>
                    <RiskCircle score={riskResult.risk_score} category={riskResult.risk_category} />
                    <div>
                      <div className="text-sm" style={{ fontWeight: 600 }}>
                        {riskResult.risk_category} Risk Detected
                      </div>
                      <div className="text-xs text-muted text-mono mt-4">
                        Model: Random Forest v{riskResult.model_version}
                      </div>
                      {riskResult.risk_category === "High" && (
                        <div className="text-xs mt-4" style={{ color: "var(--risk-high)", fontFamily: "var(--font-mono)" }}>
                          ⚠ Please speak with your faculty advisor
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="divider" />
                  <div className="card-title mb-4">SHAP Feature Contributions</div>
                  <ShapChart contributions={riskResult.feature_contributions} />
                </div>
              ) : (
                <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 300 }}>
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>◎</div>
                    <div className="text-sm text-muted text-mono">Adjust metrics and run assessment</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Feedback ── */}
        {activeTab === "feedback" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">Anonymous Feedback</div>
              <div className="page-subtitle">// share how you're feeling — fully anonymous</div>
            </div>

            <div className="privacy-banner mb-4">
              <span>🔒</span>
              <span>Your feedback is completely anonymous. Names and identifiers are automatically removed before storage. Faculty cannot identify individual submissions.</span>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <div className="card-title">How are you feeling?</div>
                </div>
                <form onSubmit={handleFeedback}>
                  <div className="form-group">
                    <label className="form-label">Share your thoughts</label>
                    <textarea
                      className="form-textarea"
                      placeholder="Describe how you've been feeling academically and emotionally..."
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      style={{ minHeight: 140 }}
                    />
                    <div className="form-hint">{feedbackText.length}/1000 characters · All PII automatically removed</div>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ width: "100%", justifyContent: "center" }}
                    disabled={loading.feedback}
                  >
                    {loading.feedback ? "Analyzing..." : "Submit Anonymously →"}
                  </button>
                </form>
              </div>

              {feedbackResult && (
                <div className="card fade-in">
                  <div className="card-header">
                    <div className="card-title">Sentiment Analysis</div>
                  </div>
                  <div style={{ textAlign: "center", padding: "20px 0" }}>
                    <div style={{ fontSize: 48, marginBottom: 8 }}>
                      {feedbackResult.sentiment_label === "Positive" ? "😊" :
                       feedbackResult.sentiment_label === "Negative" ? "😔" : "😐"}
                    </div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 20, fontWeight: 600,
                      color: sentimentColors[feedbackResult.sentiment_label] }}>
                      {feedbackResult.sentiment_label}
                    </div>
                    <div className="text-xs text-muted text-mono mt-4">
                      Detected emotion: <strong>{feedbackResult.emotion_label}</strong>
                    </div>
                    <div className="text-xs text-muted text-mono">
                      Confidence: {Math.round((feedbackResult.confidence_score || 0) * 100)}%
                    </div>
                  </div>
                  {feedbackResult.emotion_label !== "Happy" && feedbackResult.emotion_label !== "Neutral" && (
                    <div className="card card-sm mt-4" style={{ background: "var(--bg-3)", borderColor: "var(--risk-medium)" }}>
                      <div className="text-xs text-mono" style={{ color: "var(--risk-medium)", lineHeight: 1.6 }}>
                        💛 Your feelings are valid. Consider speaking with your faculty advisor or the student counseling center for support.
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Trends ── */}
        {activeTab === "trends" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">Academic Trends</div>
              <div className="page-subtitle">// your performance over time</div>
            </div>

            {trends && trends.weeks?.length > 0 ? (
              <>
                <div className="card mb-4">
                  <div className="card-header"><div className="card-title">Attendance & Marks Over Time</div></div>
                  <Line
                    data={{
                      labels: trends.weeks.map(w => `W${w}`),
                      datasets: [
                        {
                          label: "Attendance",
                          data: trends.attendance,
                          borderColor: "var(--risk-low)",
                          backgroundColor: "rgba(34,197,94,0.05)",
                          tension: 0.4, fill: true, pointRadius: 3,
                        },
                        {
                          label: "Marks",
                          data: trends.marks,
                          borderColor: "#f0f0f0",
                          backgroundColor: "rgba(240,240,240,0.05)",
                          tension: 0.4, fill: true, pointRadius: 3,
                        },
                      ],
                    }}
                    options={{ ...CHART_OPTIONS, plugins: { ...CHART_OPTIONS.plugins, legend: { display: true, labels: { color: "#555", font: { family: "IBM Plex Mono", size: 10 } } } } }}
                    height={90}
                  />
                </div>
                <div className="card">
                  <div className="card-header"><div className="card-title">LMS Engagement Score</div></div>
                  <Bar
                    data={{
                      labels: trends.weeks.map(w => `W${w}`),
                      datasets: [{
                        data: trends.engagement,
                        backgroundColor: "rgba(240,240,240,0.1)",
                        borderColor: "#f0f0f0",
                        borderWidth: 1,
                        borderRadius: 2,
                      }],
                    }}
                    options={CHART_OPTIONS}
                    height={80}
                  />
                </div>
              </>
            ) : (
              <div className="card" style={{ textAlign: "center", padding: 48 }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>◇</div>
                <div className="text-sm text-muted text-mono">No academic data yet. Submit your first assessment to see trends.</div>
                <button className="btn btn-primary mt-4" onClick={() => setActiveTab("assessment")}>
                  Run Assessment →
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Chatbot ── */}
        {activeTab === "chatbot" && (
          <div className="fade-in">
            <div className="page-header">
              <div className="page-title">Support Assistant</div>
              <div className="page-subtitle">// confidential mental wellness support</div>
            </div>

            <div className="card" style={{ maxWidth: 600 }}>
              <div className="card-header">
                <div className="card-title">MindGuard Bot</div>
                <span className="text-xs text-muted text-mono">● Online</span>
              </div>
              <div className="chat-container">
                <div className="chat-messages">
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`chat-message ${msg.role}`}>{msg.text}</div>
                  ))}
                </div>
                <form className="chat-input-row" onSubmit={handleChat}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Type a message..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">Send</button>
                </form>
              </div>
            </div>

            <div className="card mt-4" style={{ maxWidth: 600, background: "var(--bg-3)" }}>
              <div className="card-title mb-4">Emergency Resources</div>
              <div className="text-xs text-mono" style={{ color: "var(--text-2)", lineHeight: 2.2 }}>
                <div>📞 National Crisis Helpline: 988 (USA)</div>
                <div>📞 iCall India: 9152987821</div>
                <div>💬 Crisis Text Line: Text HOME to 741741</div>
                <div>🏥 Student Counseling Center: Ext. 1234</div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
