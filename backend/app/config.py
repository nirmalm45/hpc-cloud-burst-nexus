"""
Application configuration using Pydantic Settings
"""

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "MindGuard"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # Database
    DATABASE_URL: str = "postgresql://mindguard:mindguard123@localhost:5432/mindguard_db"

    # Security
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Encryption
    ENCRYPTION_KEY: str = "your-32-byte-encryption-key-here!!"

    # Risk Thresholds
    LOW_RISK_THRESHOLD: float = 33.0
    MEDIUM_RISK_THRESHOLD: float = 66.0

    # ML Model Paths
    ML_MODEL_PATH: str = "ml/models/risk_model.pkl"
    SENTIMENT_MODEL_PATH: str = "ml/models/sentiment_model.pkl"
    VECTORIZER_PATH: str = "ml/models/tfidf_vectorizer.pkl"

    class Config:
        env_file = ".env"


settings = Settings()
