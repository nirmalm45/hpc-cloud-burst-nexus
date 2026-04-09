// API utility - axios configuration and helpers
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: { "Content-Type": "application/json" },
});

// Request interceptor - attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("mg_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor - handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("mg_token");
      localStorage.removeItem("mg_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ─── Auth ────────────────────────────────────────────────
export const authAPI = {
  login: (email, password) => api.post("/auth/login", { email, password }),
  register: (data) => api.post("/auth/register", data),
  getMe: () => api.get("/auth/me"),
  createStudentProfile: (data) => api.post("/auth/student-profile", data),
};

// ─── Student ─────────────────────────────────────────────
export const studentAPI = {
  getProfile: () => api.get("/students/my-profile"),
  getAcademicTrends: () => api.get("/students/my-academic-trends"),
  getSentimentHistory: () => api.get("/students/my-sentiment-history"),
};

// ─── Predictions ─────────────────────────────────────────
export const predictionAPI = {
  predictRisk: (data) => api.post("/predictions/risk", data),
  analyzeSentiment: (text, language = "en") =>
    api.post("/predictions/sentiment", { text, language }),
  submitMetrics: (data) => api.post("/predictions/academic-metrics", data),
  getHistory: () => api.get("/predictions/my-history"),
};

// ─── Faculty ─────────────────────────────────────────────
export const facultyAPI = {
  getRiskHeatmap: (params) => api.get("/faculty/risk-heatmap", { params }),
  getStudentDetails: (studentId) => api.get(`/faculty/student/${studentId}/details`),
  downloadReport: (studentId) =>
    api.get(`/faculty/report/${studentId}/pdf`, { responseType: "blob" }),
};

// ─── Admin ───────────────────────────────────────────────
export const adminAPI = {
  getAnalytics: () => api.get("/admin/analytics"),
  listUsers: () => api.get("/admin/users"),
  toggleUser: (userId) => api.patch(`/admin/users/${userId}/toggle`),
  updateThresholds: (data) => api.put("/admin/thresholds", data),
};

export default api;
