# ⬡ MindGuard – AI-Based Early Mental Health Risk Detection System

> A privacy-first, explainable AI system that predicts early mental health risk among students using structured academic data and unstructured sentiment data.

---

## 🏗 Architecture Overview

```
mindguard/
├── backend/                    # FastAPI Python backend
│   ├── app/
│   │   ├── main.py             # Application entry point
│   │   ├── config.py           # Environment configuration
│   │   ├── database.py         # SQLAlchemy setup
│   │   ├── api/                # REST API routes
│   │   │   ├── auth.py         # JWT authentication
│   │   │   ├── students.py     # Student portal APIs
│   │   │   ├── faculty.py      # Faculty dashboard APIs
│   │   │   ├── admin.py        # Admin management APIs
│   │   │   └── predictions.py  # ML prediction APIs
│   │   ├── models/
│   │   │   ├── db_models.py    # SQLAlchemy ORM models
│   │   │   └── schemas.py      # Pydantic request/response schemas
│   │   └── services/
│   │       ├── auth_service.py # JWT + bcrypt auth utilities
│   │       └── ml_service.py   # Risk prediction + sentiment analysis
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/                   # React.js frontend
│   ├── src/
│   │   ├── App.jsx             # Router + role-based navigation
│   │   ├── index.css           # Design system + global styles
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Global auth state
│   │   ├── utils/
│   │   │   └── api.js          # Axios API client
│   │   ├── components/
│   │   │   └── common/         # Shared UI components
│   │   └── pages/
│   │       ├── LoginPage.jsx
│   │       ├── RegisterPage.jsx
│   │       ├── StudentDashboard.jsx
│   │       ├── FacultyDashboard.jsx
│   │       └── AdminDashboard.jsx
│   └── Dockerfile
│
├── ml/
│   └── train_models.py         # ML training script
│
└── docker/
    └── docker-compose.yml
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+
- Docker (optional)

### 1. Clone and Setup

```bash
git clone <repo>
cd mindguard
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your settings

pip install -r requirements.txt

# Create PostgreSQL database
createdb mindguard_db

# Start the API
uvicorn app.main:app --reload --port 8000
```

### 3. Train ML Models

```bash
cd ml
pip install scikit-learn pandas numpy shap
python train_models.py
# Models saved to ml/models/
```

### 4. Frontend Setup

```bash
cd frontend
npm install
REACT_APP_API_URL=http://localhost:8000 npm start
```

### 5. Docker Compose (Full Stack)

```bash
cd docker
cp ../backend/.env.example .env
docker-compose up --build
```

Access:
- **Frontend**: http://localhost:3000
- **API Docs**: http://localhost:8000/api/docs

---

## 🔐 Authentication & Roles

| Role | Access |
|------|--------|
| **Student** | Personal risk assessment, anonymous feedback, academic trends, support chatbot |
| **Faculty** | Risk heatmap, student details, SHAP explanations, PDF reports |
| **Admin** | User management, system analytics, threshold configuration |

### Demo Credentials
```
student@demo.edu / demo1234
faculty@demo.edu / demo1234
admin@demo.edu / demo1234
```

---

## 🤖 AI/ML Module

### Risk Prediction Model

**Features used:**
| Feature | Description |
|---------|-------------|
| `attendance_percentage` | Student's attendance rate (0-100%) |
| `internal_marks` | Academic marks percentage (0-100%) |
| `marks_trend` | Change in marks over time (±30) |
| `assignment_delay_days` | Average days assignments are late |
| `lms_engagement_score` | LMS platform engagement (0-100%) |

**Models:**
- **Random Forest** (primary) – 100 trees, handles non-linear relationships
- **Logistic Regression** (baseline) – normalized pipeline

**Output:** Risk Score (0-100) + Risk Category (Low/Medium/High) + SHAP explanations

### Sentiment Analysis

**Pipeline:** Text → TF-IDF vectorization → Logistic Regression → Sentiment + Emotion labels

**Outputs:**
- Sentiment: Positive / Neutral / Negative
- Emotion: Happy / Neutral / Stress / Anxiety / Burnout
- Confidence score

### Explainable AI (SHAP)
Uses `shap.TreeExplainer` to compute feature importance for each prediction. Faculty can see which factors (attendance, marks, delays, engagement) drove the risk score.

---

## 🛡️ Privacy & Security

- **ID Hashing**: SHA-256 hash of student IDs before storage
- **Text Anonymization**: RegEx removes emails, phone numbers, names before storage
- **JWT Auth**: Stateless token-based authentication with role claims
- **Password Hashing**: bcrypt with work factor 12
- **CORS**: Configured for specific allowed origins
- **HTTPS Ready**: Production deployable with TLS termination

---

## 📊 Database Schema

```sql
users (id, email, hashed_password, full_name, role, is_active)
students (id, user_id→users, hashed_id, department, year, section)
academic_metrics (id, student_id→students, attendance, marks, marks_trend, delay, engagement, week_number)
sentiment_logs (id, student_id→students, anonymized_text, sentiment_label, emotion_label, confidence)
risk_assessments (id, student_id→students, risk_score, risk_category, feature_contributions_json)
```

---

## 📦 API Endpoints

```
POST /api/auth/register          Register new user
POST /api/auth/login             Login + get JWT
GET  /api/auth/me                Get current user

POST /api/predictions/risk       Predict risk score
POST /api/predictions/sentiment  Analyze feedback sentiment
GET  /api/predictions/my-history Student's risk history

GET  /api/faculty/risk-heatmap   All students risk overview
GET  /api/faculty/student/{id}   Student detail + SHAP
GET  /api/faculty/report/{id}/pdf Download PDF report

GET  /api/admin/analytics        System-wide stats
GET  /api/admin/users            List all users
PUT  /api/admin/thresholds       Update risk thresholds
```

---

## 🌐 Deployment

### AWS Deployment

```bash
# Build images
docker build -t mindguard-backend ./backend
docker build -t mindguard-frontend ./frontend

# Push to ECR and deploy via ECS or EC2
```

### Render Deployment

Deploy backend as a Web Service with:
- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

---

## 🧪 Testing

```bash
cd backend
pip install pytest httpx
pytest tests/ -v
```

---

*MindGuard — Proactive, privacy-first mental health support for higher education.*
