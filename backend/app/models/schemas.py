"""
Pydantic Schemas for Request/Response validation
"""

from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List, Dict
from datetime import datetime
from uuid import UUID
from app.models.db_models import UserRole, RiskCategory, SentimentLabel, EmotionLabel


# ─── Auth Schemas ────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=2)
    role: UserRole = UserRole.STUDENT


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    user_id: UUID


class UserResponse(BaseModel):
    id: UUID
    email: EmailStr
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Student Schemas ─────────────────────────────────────────────────────────

class StudentCreate(BaseModel):
    department: str
    year: int = Field(..., ge=1, le=6)
    section: Optional[str] = None


class StudentResponse(BaseModel):
    id: UUID
    hashed_id: str
    department: str
    year: int
    section: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Academic Metrics Schemas ─────────────────────────────────────────────────

class AcademicMetricsCreate(BaseModel):
    attendance_percentage: float = Field(..., ge=0, le=100)
    internal_marks: float = Field(..., ge=0, le=100)
    marks_trend: float = Field(default=0.0, ge=-50, le=50)
    assignment_delay_days: float = Field(default=0.0, ge=0)
    lms_engagement_score: float = Field(default=0.0, ge=0, le=100)
    week_number: int = Field(..., ge=1, le=52)
    semester: Optional[str] = None


class AcademicMetricsResponse(AcademicMetricsCreate):
    id: UUID
    student_id: UUID
    recorded_at: datetime

    class Config:
        from_attributes = True


# ─── Sentiment Schemas ────────────────────────────────────────────────────────

class SentimentSubmit(BaseModel):
    text: str = Field(..., min_length=10, max_length=1000)
    language: str = "en"


class SentimentResponse(BaseModel):
    id: UUID
    sentiment_label: Optional[SentimentLabel]
    emotion_label: Optional[EmotionLabel]
    confidence_score: Optional[float]
    timestamp: datetime
    # Note: anonymized_text not returned for privacy

    class Config:
        from_attributes = True


# ─── Risk Assessment Schemas ──────────────────────────────────────────────────

class RiskPredictionInput(BaseModel):
    attendance_percentage: float = Field(..., ge=0, le=100)
    internal_marks: float = Field(..., ge=0, le=100)
    marks_trend: float = Field(default=0.0)
    assignment_delay_days: float = Field(default=0.0)
    lms_engagement_score: float = Field(default=0.0, ge=0, le=100)


class RiskPredictionResponse(BaseModel):
    risk_score: float
    risk_category: RiskCategory
    feature_contributions: Dict[str, float]
    model_version: str
    assessed_at: datetime


class StudentRiskSummary(BaseModel):
    student_id: UUID
    hashed_id: str
    department: str
    year: int
    risk_score: Optional[float]
    risk_category: Optional[RiskCategory]
    last_assessed: Optional[datetime]
    trend: Optional[str]  # "improving", "stable", "worsening"


# ─── Admin Schemas ────────────────────────────────────────────────────────────

class SystemAnalytics(BaseModel):
    total_students: int
    high_risk_count: int
    medium_risk_count: int
    low_risk_count: int
    avg_risk_score: float
    total_feedback_submissions: int
    departments: List[Dict]


class ThresholdConfig(BaseModel):
    low_risk_threshold: float = Field(..., ge=0, le=100)
    medium_risk_threshold: float = Field(..., ge=0, le=100)

    @validator("medium_risk_threshold")
    def medium_must_exceed_low(cls, v, values):
        if "low_risk_threshold" in values and v <= values["low_risk_threshold"]:
            raise ValueError("Medium threshold must exceed low threshold")
        return v
