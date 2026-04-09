"""
Faculty Dashboard API Routes
"""

import json
import io
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.db_models import User, Student, RiskAssessment, AcademicMetrics, SentimentLog, UserRole
from app.services.auth_service import require_role

router = APIRouter()

faculty_required = require_role(UserRole.FACULTY, UserRole.ADMIN)


@router.get("/risk-heatmap")
async def get_risk_heatmap(
    department: Optional[str] = Query(None),
    year: Optional[int] = Query(None),
    current_user: User = Depends(faculty_required),
    db: Session = Depends(get_db),
):
    """Get risk scores for all students (heatmap data)"""
    query = (
        db.query(Student, RiskAssessment)
        .outerjoin(
            RiskAssessment,
            Student.id == RiskAssessment.student_id
        )
    )

    if department:
        query = query.filter(Student.department == department)
    if year:
        query = query.filter(Student.year == year)

    # Get latest assessment per student
    subquery = (
        db.query(
            RiskAssessment.student_id,
            func.max(RiskAssessment.assessed_at).label("latest")
        )
        .group_by(RiskAssessment.student_id)
        .subquery()
    )

    results = (
        db.query(Student, RiskAssessment)
        .outerjoin(subquery, Student.id == subquery.c.student_id)
        .outerjoin(
            RiskAssessment,
            (RiskAssessment.student_id == subquery.c.student_id) &
            (RiskAssessment.assessed_at == subquery.c.latest)
        )
        .all()
    )

    students_data = []
    for student, assessment in results:
        students_data.append({
            "student_id": str(student.id),
            "hashed_id": student.hashed_id,
            "department": student.department,
            "year": student.year,
            "risk_score": assessment.risk_score if assessment else None,
            "risk_category": assessment.risk_category.value if assessment else "Unknown",
            "last_assessed": assessment.assessed_at.isoformat() if assessment else None,
            "feature_contributions": json.loads(assessment.feature_contributions)
                if assessment and assessment.feature_contributions else {},
        })

    return {"students": students_data, "total": len(students_data)}


@router.get("/student/{student_id}/details")
async def get_student_details(
    student_id: str,
    current_user: User = Depends(faculty_required),
    db: Session = Depends(get_db),
):
    """Get detailed risk analysis for a specific student"""
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Latest risk assessment
    latest_assessment = (
        db.query(RiskAssessment)
        .filter(RiskAssessment.student_id == student.id)
        .order_by(RiskAssessment.assessed_at.desc())
        .first()
    )

    # Academic metrics history
    metrics_history = (
        db.query(AcademicMetrics)
        .filter(AcademicMetrics.student_id == student.id)
        .order_by(AcademicMetrics.recorded_at.asc())
        .all()
    )

    # Risk history
    risk_history = (
        db.query(RiskAssessment)
        .filter(RiskAssessment.student_id == student.id)
        .order_by(RiskAssessment.assessed_at.asc())
        .limit(10)
        .all()
    )

    return {
        "student": {
            "hashed_id": student.hashed_id,
            "department": student.department,
            "year": student.year,
        },
        "current_risk": {
            "score": latest_assessment.risk_score if latest_assessment else None,
            "category": latest_assessment.risk_category.value if latest_assessment else None,
            "contributions": json.loads(latest_assessment.feature_contributions)
                if latest_assessment and latest_assessment.feature_contributions else {},
        },
        "metrics_history": [
            {
                "week": m.week_number,
                "attendance": m.attendance_percentage,
                "marks": m.internal_marks,
                "delay": m.assignment_delay_days,
                "engagement": m.lms_engagement_score,
                "recorded_at": m.recorded_at.isoformat(),
            }
            for m in metrics_history
        ],
        "risk_trend": [
            {
                "score": r.risk_score,
                "category": r.risk_category.value,
                "date": r.assessed_at.isoformat(),
            }
            for r in risk_history
        ],
    }


@router.get("/report/{student_id}/pdf")
async def download_student_report(
    student_id: str,
    current_user: User = Depends(faculty_required),
    db: Session = Depends(get_db),
):
    """Generate and download PDF report for a student"""
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib import colors
        from reportlab.lib.units import inch

        student = db.query(Student).filter(Student.id == student_id).first()
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")

        latest = (
            db.query(RiskAssessment)
            .filter(RiskAssessment.student_id == student.id)
            .order_by(RiskAssessment.assessed_at.desc())
            .first()
        )

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        styles = getSampleStyleSheet()
        story = []

        # Title
        story.append(Paragraph("MindGuard – Risk Assessment Report", styles["Title"]))
        story.append(Spacer(1, 0.2 * inch))
        story.append(Paragraph(f"Student ID: {student.hashed_id}", styles["Normal"]))
        story.append(Paragraph(f"Department: {student.department} | Year: {student.year}", styles["Normal"]))
        story.append(Spacer(1, 0.3 * inch))

        if latest:
            contributions = json.loads(latest.feature_contributions) if latest.feature_contributions else {}
            risk_color = colors.green if latest.risk_category.value == "Low" else \
                         colors.orange if latest.risk_category.value == "Medium" else colors.red

            story.append(Paragraph(
                f"Risk Score: {latest.risk_score:.1f}/100 – {latest.risk_category.value} Risk",
                ParagraphStyle("Risk", parent=styles["Heading2"], textColor=risk_color)
            ))
            story.append(Spacer(1, 0.2 * inch))

            if contributions:
                story.append(Paragraph("Feature Contributions (SHAP):", styles["Heading3"]))
                table_data = [["Factor", "Contribution (%)"]] + [
                    [k, f"{v:.1f}%"] for k, v in contributions.items()
                ]
                t = Table(table_data, colWidths=[3 * inch, 2 * inch])
                t.setStyle(TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.black),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.lightgrey]),
                ]))
                story.append(t)

        doc.build(story)
        buffer.seek(0)

        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=report_{student.hashed_id}.pdf"},
        )

    except ImportError:
        raise HTTPException(status_code=500, detail="PDF generation requires reportlab. Install it first.")
