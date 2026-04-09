"""
Admin API Routes
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.db_models import User, Student, RiskAssessment, SentimentLog, UserRole
from app.models.schemas import ThresholdConfig, SystemAnalytics
from app.services.auth_service import require_role
from app import config

router = APIRouter()
admin_required = require_role(UserRole.ADMIN)


@router.get("/analytics", response_model=SystemAnalytics)
async def get_analytics(
    current_user: User = Depends(admin_required),
    db: Session = Depends(get_db),
):
    """Get system-wide analytics"""
    total_students = db.query(Student).count()
    total_feedback = db.query(SentimentLog).count()

    # Latest risk per student
    subq = (
        db.query(
            RiskAssessment.student_id,
            func.max(RiskAssessment.assessed_at).label("latest")
        )
        .group_by(RiskAssessment.student_id)
        .subquery()
    )

    latest_risks = (
        db.query(RiskAssessment)
        .join(subq, (RiskAssessment.student_id == subq.c.student_id) &
                    (RiskAssessment.assessed_at == subq.c.latest))
        .all()
    )

    high = sum(1 for r in latest_risks if r.risk_category.value == "High")
    medium = sum(1 for r in latest_risks if r.risk_category.value == "Medium")
    low = sum(1 for r in latest_risks if r.risk_category.value == "Low")
    avg_score = sum(r.risk_score for r in latest_risks) / len(latest_risks) if latest_risks else 0

    # Per-department breakdown
    dept_query = db.query(Student.department, func.count(Student.id)).group_by(Student.department).all()
    departments = [{"name": d, "count": c} for d, c in dept_query]

    return SystemAnalytics(
        total_students=total_students,
        high_risk_count=high,
        medium_risk_count=medium,
        low_risk_count=low,
        avg_risk_score=round(avg_score, 2),
        total_feedback_submissions=total_feedback,
        departments=departments,
    )


@router.get("/users")
async def list_users(
    current_user: User = Depends(admin_required),
    db: Session = Depends(get_db),
):
    """List all users"""
    users = db.query(User).all()
    return [{"id": str(u.id), "email": u.email, "full_name": u.full_name,
             "role": u.role.value, "is_active": u.is_active} for u in users]


@router.patch("/users/{user_id}/toggle")
async def toggle_user_active(
    user_id: str,
    current_user: User = Depends(admin_required),
    db: Session = Depends(get_db),
):
    """Activate or deactivate a user"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    db.commit()
    return {"user_id": user_id, "is_active": user.is_active}


@router.put("/thresholds")
async def update_thresholds(
    thresholds: ThresholdConfig,
    current_user: User = Depends(admin_required),
):
    """Update risk classification thresholds"""
    config.settings.LOW_RISK_THRESHOLD = thresholds.low_risk_threshold
    config.settings.MEDIUM_RISK_THRESHOLD = thresholds.medium_risk_threshold
    return {"message": "Thresholds updated", "thresholds": thresholds.model_dump()}
