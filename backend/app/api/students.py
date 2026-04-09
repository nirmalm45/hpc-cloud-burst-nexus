"""
Student Portal API Routes
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import User, Student, AcademicMetrics, SentimentLog, RiskAssessment
from app.services.auth_service import get_current_user

router = APIRouter()


@router.get("/my-profile")
async def get_my_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get student's own profile (privacy-preserving)"""
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    return {
        "hashed_id": student.hashed_id,
        "department": student.department,
        "year": student.year,
        "section": student.section,
    }


@router.get("/my-academic-trends")
async def get_my_academic_trends(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get student's academic performance trends"""
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    metrics = (
        db.query(AcademicMetrics)
        .filter(AcademicMetrics.student_id == student.id)
        .order_by(AcademicMetrics.week_number.asc())
        .all()
    )

    return {
        "weeks": [m.week_number for m in metrics],
        "attendance": [m.attendance_percentage for m in metrics],
        "marks": [m.internal_marks for m in metrics],
        "engagement": [m.lms_engagement_score for m in metrics],
        "delay": [m.assignment_delay_days for m in metrics],
    }


@router.get("/my-sentiment-history")
async def get_sentiment_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get student's emotion trends (no text, privacy-safe)"""
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    logs = (
        db.query(SentimentLog)
        .filter(SentimentLog.student_id == student.id)
        .order_by(SentimentLog.timestamp.desc())
        .limit(30)
        .all()
    )

    return [
        {
            "sentiment": log.sentiment_label.value if log.sentiment_label else None,
            "emotion": log.emotion_label.value if log.emotion_label else None,
            "confidence": log.confidence_score,
            "timestamp": log.timestamp.isoformat(),
        }
        for log in logs
    ]
