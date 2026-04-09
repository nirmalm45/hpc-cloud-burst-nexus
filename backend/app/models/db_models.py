"""
SQLAlchemy Database Models for MindGuard
"""

import uuid
import hashlib
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, DateTime, ForeignKey, Text, Enum, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum

from app.database import Base


class UserRole(str, enum.Enum):
    STUDENT = "student"
    FACULTY = "faculty"
    ADMIN = "admin"


class RiskCategory(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class SentimentLabel(str, enum.Enum):
    POSITIVE = "Positive"
    NEUTRAL = "Neutral"
    NEGATIVE = "Negative"


class EmotionLabel(str, enum.Enum):
    NEUTRAL = "Neutral"
    STRESS = "Stress"
    ANXIETY = "Anxiety"
    BURNOUT = "Burnout"
    HAPPY = "Happy"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.STUDENT)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    student_profile = relationship("Student", back_populates="user", uselist=False)


class Student(Base):
    __tablename__ = "students"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    # Hashed ID for privacy
    hashed_id = Column(String(255), unique=True, nullable=False)
    department = Column(String(100), nullable=False)
    year = Column(Integer, nullable=False)
    section = Column(String(10))
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="student_profile")
    academic_metrics = relationship("AcademicMetrics", back_populates="student")
    sentiment_logs = relationship("SentimentLog", back_populates="student")
    risk_assessments = relationship("RiskAssessment", back_populates="student")

    @staticmethod
    def generate_hashed_id(student_id: str) -> str:
        """Generate privacy-preserving hashed ID"""
        return hashlib.sha256(str(student_id).encode()).hexdigest()[:16]


class AcademicMetrics(Base):
    __tablename__ = "academic_metrics"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id = Column(UUID(as_uuid=True), ForeignKey("students.id"), nullable=False)
    # Academic features for risk prediction
    attendance_percentage = Column(Float, nullable=False)  # 0-100
    internal_marks = Column(Float, nullable=False)  # 0-100
    marks_trend = Column(Float, default=0.0)  # positive/negative trend
    assignment_delay_days = Column(Float, default=0.0)  # avg days late
    lms_engagement_score = Column(Float, default=0.0)  # 0-100
    week_number = Column(Integer, nullable=False)
    semester = Column(String(20))
    recorded_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    student = relationship("Student", back_populates="academic_metrics")


class SentimentLog(Base):
    __tablename__ = "sentiment_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id = Column(UUID(as_uuid=True), ForeignKey("students.id"), nullable=False)
    # Anonymized text - no PII
    anonymized_text = Column(Text, nullable=False)
    sentiment_label = Column(Enum(SentimentLabel))
    emotion_label = Column(Enum(EmotionLabel))
    confidence_score = Column(Float)
    language = Column(String(10), default="en")
    timestamp = Column(DateTime, default=datetime.utcnow)

    # Relationships
    student = relationship("Student", back_populates="sentiment_logs")


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id = Column(UUID(as_uuid=True), ForeignKey("students.id"), nullable=False)
    risk_score = Column(Float, nullable=False)  # 0-100
    risk_category = Column(Enum(RiskCategory), nullable=False)
    # SHAP feature contributions (JSON string)
    feature_contributions = Column(Text)  # JSON
    model_version = Column(String(50), default="1.0.0")
    assessed_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    student = relationship("Student", back_populates="risk_assessments")
