"""
ML Risk Prediction Service
Handles model loading, prediction, and SHAP explanations
"""

import os
import json
import pickle
import numpy as np
from typing import Dict, Tuple, Optional
from datetime import datetime
import logging

from app.config import settings
from app.models.db_models import RiskCategory

logger = logging.getLogger(__name__)

FEATURE_NAMES = [
    "attendance_percentage",
    "internal_marks",
    "marks_trend",
    "assignment_delay_days",
    "lms_engagement_score",
]

FEATURE_DISPLAY_NAMES = {
    "attendance_percentage": "Attendance Rate",
    "internal_marks": "Academic Marks",
    "marks_trend": "Marks Trend",
    "assignment_delay_days": "Assignment Delays",
    "lms_engagement_score": "LMS Engagement",
}


class RiskPredictionService:
    def __init__(self):
        self.model = None
        self.explainer = None
        self._load_model()

    def _load_model(self):
        """Load trained model and SHAP explainer"""
        try:
            if os.path.exists(settings.ML_MODEL_PATH):
                with open(settings.ML_MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
                logger.info("Risk prediction model loaded successfully")
            else:
                logger.warning("Model file not found, using heuristic fallback")
                self.model = None
        except Exception as e:
            logger.error(f"Failed to load model: {e}")
            self.model = None

    def predict(self, features: Dict[str, float]) -> Tuple[float, RiskCategory, Dict[str, float]]:
        """
        Predict risk score and return SHAP-based explanations.

        Returns:
            - risk_score (0-100)
            - risk_category (Low/Medium/High)
            - feature_contributions (dict of feature -> % contribution)
        """
        feature_array = np.array([[
            features["attendance_percentage"],
            features["internal_marks"],
            features.get("marks_trend", 0.0),
            features.get("assignment_delay_days", 0.0),
            features.get("lms_engagement_score", 50.0),
        ]])

        if self.model is not None:
            risk_score, contributions = self._model_predict(feature_array)
        else:
            risk_score, contributions = self._heuristic_predict(features)

        risk_category = self._classify_risk(risk_score)
        return risk_score, risk_category, contributions

    def _model_predict(self, feature_array: np.ndarray) -> Tuple[float, Dict[str, float]]:
        """Predict using trained ML model with SHAP"""
        try:
            import shap

            # Get probability of high risk
            proba = self.model.predict_proba(feature_array)[0]
            risk_score = float(proba[-1] * 100)

            # SHAP explanation
            if self.explainer is None:
                self.explainer = shap.TreeExplainer(self.model)

            shap_values = self.explainer.shap_values(feature_array)
            # For binary classification, take values for positive class
            if isinstance(shap_values, list):
                shap_vals = shap_values[1][0]
            else:
                shap_vals = shap_values[0]

            # Convert to percentage contributions
            abs_vals = np.abs(shap_vals)
            total = abs_vals.sum() if abs_vals.sum() > 0 else 1
            contributions = {
                FEATURE_DISPLAY_NAMES[name]: round(float(abs_vals[i] / total * 100), 1)
                for i, name in enumerate(FEATURE_NAMES)
            }
            return risk_score, contributions

        except Exception as e:
            logger.error(f"Model prediction failed: {e}")
            return self._heuristic_predict({
                name: feature_array[0][i] for i, name in enumerate(FEATURE_NAMES)
            })

    def _heuristic_predict(self, features: Dict[str, float]) -> Tuple[float, Dict[str, float]]:
        """
        Heuristic fallback risk calculation when no model is available.
        Used during development/testing.
        """
        attendance = features.get("attendance_percentage", 75)
        marks = features.get("internal_marks", 60)
        trend = features.get("marks_trend", 0)
        delay = features.get("assignment_delay_days", 0)
        engagement = features.get("lms_engagement_score", 50)

        # Weighted risk factors (higher = more risk)
        attendance_risk = max(0, (75 - attendance) / 75 * 100) * 0.30
        marks_risk = max(0, (60 - marks) / 60 * 100) * 0.30
        trend_risk = max(0, -trend / 20 * 100) * 0.15
        delay_risk = min(100, delay * 5) * 0.15
        engagement_risk = max(0, (50 - engagement) / 50 * 100) * 0.10

        risk_score = min(100, attendance_risk + marks_risk + trend_risk + delay_risk + engagement_risk)

        # Feature contributions
        total_risk = attendance_risk + marks_risk + trend_risk + delay_risk + engagement_risk
        total = total_risk if total_risk > 0 else 1
        contributions = {
            "Attendance Rate": round(attendance_risk / total * 100, 1),
            "Academic Marks": round(marks_risk / total * 100, 1),
            "Marks Trend": round(trend_risk / total * 100, 1),
            "Assignment Delays": round(delay_risk / total * 100, 1),
            "LMS Engagement": round(engagement_risk / total * 100, 1),
        }

        return round(risk_score, 2), contributions

    def _classify_risk(self, score: float) -> RiskCategory:
        if score < settings.LOW_RISK_THRESHOLD:
            return RiskCategory.LOW
        elif score < settings.MEDIUM_RISK_THRESHOLD:
            return RiskCategory.MEDIUM
        else:
            return RiskCategory.HIGH


class SentimentAnalysisService:
    def __init__(self):
        self.model = None
        self.vectorizer = None
        self._load_models()

    def _load_models(self):
        """Load sentiment models"""
        try:
            if os.path.exists(settings.SENTIMENT_MODEL_PATH):
                with open(settings.SENTIMENT_MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
            if os.path.exists(settings.VECTORIZER_PATH):
                with open(settings.VECTORIZER_PATH, "rb") as f:
                    self.vectorizer = pickle.load(f)
            logger.info("Sentiment models loaded")
        except Exception as e:
            logger.warning(f"Sentiment models not found, using keyword fallback: {e}")

    def analyze(self, text: str) -> Tuple[str, str, float]:
        """
        Analyze sentiment and emotion from text.

        Returns:
            - sentiment_label (Positive/Neutral/Negative)
            - emotion_label (Neutral/Stress/Anxiety/Burnout/Happy)
            - confidence_score (0-1)
        """
        text_lower = text.lower()

        if self.model and self.vectorizer:
            return self._model_analyze(text)
        else:
            return self._keyword_analyze(text_lower)

    def _model_analyze(self, text: str) -> Tuple[str, str, float]:
        """Predict using trained ML model"""
        try:
            vec = self.vectorizer.transform([text])
            sentiment = self.model.predict(vec)[0]
            proba = max(self.model.predict_proba(vec)[0])
            emotion = self._detect_emotion_keywords(text.lower())
            return sentiment, emotion, float(proba)
        except Exception as e:
            logger.error(f"Sentiment model failed: {e}")
            return self._keyword_analyze(text.lower())

    def _keyword_analyze(self, text: str) -> Tuple[str, str, float]:
        """Keyword-based fallback analysis"""
        stress_keywords = ["stress", "overwhelmed", "pressure", "deadline", "panic", "can't cope"]
        anxiety_keywords = ["worried", "anxious", "nervous", "fear", "scared", "apprehensive"]
        burnout_keywords = ["exhausted", "tired", "burned out", "no energy", "give up", "quit"]
        positive_keywords = ["happy", "great", "excited", "wonderful", "motivated", "confident"]
        negative_keywords = ["sad", "depressed", "hopeless", "fail", "terrible", "horrible"]

        score_stress = sum(1 for kw in stress_keywords if kw in text)
        score_anxiety = sum(1 for kw in anxiety_keywords if kw in text)
        score_burnout = sum(1 for kw in burnout_keywords if kw in text)
        score_positive = sum(1 for kw in positive_keywords if kw in text)
        score_negative = sum(1 for kw in negative_keywords if kw in text)

        # Determine emotion
        emotion_scores = {"Stress": score_stress, "Anxiety": score_anxiety, "Burnout": score_burnout}
        max_emotion = max(emotion_scores, key=emotion_scores.get)
        emotion = max_emotion if emotion_scores[max_emotion] > 0 else ("Happy" if score_positive > 0 else "Neutral")

        # Determine sentiment
        negative_total = score_stress + score_anxiety + score_burnout + score_negative
        if score_positive > negative_total:
            sentiment, confidence = "Positive", min(0.9, 0.5 + score_positive * 0.1)
        elif negative_total > score_positive:
            sentiment, confidence = "Negative", min(0.9, 0.5 + negative_total * 0.1)
        else:
            sentiment, confidence = "Neutral", 0.6

        return sentiment, emotion, confidence

    def _detect_emotion_keywords(self, text: str) -> str:
        """Detect primary emotion from text"""
        _, emotion, _ = self._keyword_analyze(text)
        return emotion

    def anonymize_text(self, text: str) -> str:
        """Remove potential PII from text before storage"""
        import re
        # Remove email addresses
        text = re.sub(r'\S+@\S+', '[EMAIL]', text)
        # Remove phone numbers
        text = re.sub(r'\b\d{10,}\b', '[PHONE]', text)
        # Remove names (basic - words starting with capital mid-sentence)
        text = re.sub(r'\b[A-Z][a-z]+\b', '[NAME]', text)
        return text


# Singleton instances
risk_service = RiskPredictionService()
sentiment_service = SentimentAnalysisService()
