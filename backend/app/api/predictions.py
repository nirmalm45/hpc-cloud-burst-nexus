"""
Predictions API Routes - Risk assessment and sentiment analysis
"""

import json
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import User, Student, AcademicMetrics, SentimentLog, RiskAssessment, UserRole
from app.models.schemas import (
    RiskPredictionInput, RiskPredictionResponse,
    SentimentSubmit, SentimentResponse, AcademicMetricsCreate
)
from app.services.auth_service import get_current_user, require_role
from app.services.ml_service import risk_service, sentiment_service

router = APIRouter()


@router.post("/risk", response_model=RiskPredictionResponse)
async def predict_risk(
    input_data: RiskPredictionInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Predict mental health risk score for current student"""
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student and current_user.role == UserRole.STUDENT:
        raise HTTPException(status_code=404, detail="Student profile not found")

    features = input_data.model_dump()
    risk_score, risk_category, contributions = risk_service.predict(features)

    # Save assessment
    if student:
        assessment = RiskAssessment(
            student_id=student.id,
            risk_score=risk_score,
            risk_category=risk_category,
            feature_contributions=json.dumps(contributions),
        )
        db.add(assessment)
        db.commit()

    return RiskPredictionResponse(
        risk_score=risk_score,
        risk_category=risk_category,
        feature_contributions=contributions,
        model_version="1.0.0",
        assessed_at=datetime.utcnow(),
    )


@router.post("/sentiment", response_model=SentimentResponse)
async def analyze_sentiment(
    submission: SentimentSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit anonymous feedback and get sentiment analysis"""
    student = db.query(Student).filter(Student.user_id == current_user.id).first()

    # Analyze sentiment
    sentiment, emotion, confidence = sentiment_service.analyze(submission.text)

    # Anonymize before storage
    anonymized = sentiment_service.anonymize_text(submission.text)

    log = SentimentLog(
        student_id=student.id if student else None,
        anonymized_text=anonymized,
        sentiment_label=sentiment,
        emotion_label=emotion,
        confidence_score=confidence,
        language=submission.language,
    )
    db.add(log)
    db.commit()
    db.refresh(log)

    return SentimentResponse(
        id=log.id,
        sentiment_label=log.sentiment_label,
        emotion_label=log.emotion_label,
        confidence_score=log.confidence_score,
        timestamp=log.timestamp,
    )


@router.post("/academic-metrics")
async def submit_academic_metrics(
    metrics: AcademicMetricsCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit academic metrics data"""
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    record = AcademicMetrics(student_id=student.id, **metrics.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/my-history")
async def get_my_risk_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get current student's risk assessment history"""
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    assessments = (
        db.query(RiskAssessment)
        .filter(RiskAssessment.student_id == student.id)
        .order_by(RiskAssessment.assessed_at.desc())
        .limit(20)
        .all()
    )

    return [
        {
            "risk_score": a.risk_score,
            "risk_category": a.risk_category,
            "feature_contributions": json.loads(a.feature_contributions) if a.feature_contributions else {},
            "assessed_at": a.assessed_at,
        }
        for a in assessments
    ]
