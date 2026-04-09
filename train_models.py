"""
MindGuard ML Training Script
Generates synthetic dataset and trains risk prediction + sentiment models
Run: python train_models.py
"""

import os
import pickle
import json
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
from sklearn.preprocessing import LabelEncoder
import warnings
warnings.filterwarnings("ignore")

os.makedirs("models", exist_ok=True)

# ─── 1. Generate Synthetic Academic Dataset ────────────────────────────────────

print("📊 Generating synthetic academic dataset...")

np.random.seed(42)
N = 2000

# Generate features
attendance = np.random.normal(75, 15, N).clip(0, 100)
marks = np.random.normal(65, 18, N).clip(0, 100)
marks_trend = np.random.normal(0, 8, N).clip(-30, 30)
assignment_delay = np.random.exponential(2, N).clip(0, 20)
engagement = np.random.normal(60, 20, N).clip(0, 100)

# Create risk labels based on realistic logic
risk_score_raw = (
    (75 - attendance).clip(0) * 0.35 +
    (65 - marks).clip(0) * 0.30 +
    (-marks_trend).clip(0) * 0.15 +
    assignment_delay * 2 * 0.10 +
    (50 - engagement).clip(0) * 0.10
)

# Normalize to 0-100
risk_score_raw = (risk_score_raw - risk_score_raw.min()) / (risk_score_raw.max() - risk_score_raw.min()) * 100

# Add some noise
risk_score_raw += np.random.normal(0, 5, N)
risk_score_raw = risk_score_raw.clip(0, 100)

# Create labels
labels = np.where(risk_score_raw < 33, "Low", np.where(risk_score_raw < 66, "Medium", "High"))

df = pd.DataFrame({
    "attendance_percentage": attendance,
    "internal_marks": marks,
    "marks_trend": marks_trend,
    "assignment_delay_days": assignment_delay,
    "lms_engagement_score": engagement,
    "risk_label": labels,
})

df.to_csv("models/synthetic_academic_dataset.csv", index=False)
print(f"✅ Dataset saved: {len(df)} samples")
print(df["risk_label"].value_counts())

# ─── 2. Train Risk Prediction Model ────────────────────────────────────────────

print("\n🤖 Training Risk Prediction Model...")

X = df[["attendance_percentage", "internal_marks", "marks_trend",
        "assignment_delay_days", "lms_engagement_score"]].values
y = df["risk_label"].values

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

# Random Forest (Advanced)
rf_model = RandomForestClassifier(
    n_estimators=100,
    max_depth=10,
    min_samples_split=5,
    random_state=42,
    class_weight="balanced",
)
rf_model.fit(X_train, y_train)
rf_preds = rf_model.predict(X_test)
print(f"Random Forest Accuracy: {accuracy_score(y_test, rf_preds):.3f}")
print(classification_report(y_test, rf_preds))

# Logistic Regression (Baseline)
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

lr_model = Pipeline([
    ("scaler", StandardScaler()),
    ("clf", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)),
])
lr_model.fit(X_train, y_train)
lr_preds = lr_model.predict(X_test)
print(f"Logistic Regression Accuracy: {accuracy_score(y_test, lr_preds):.3f}")

# Save both models
with open("models/risk_model.pkl", "wb") as f:
    pickle.dump(rf_model, f)
with open("models/risk_model_lr.pkl", "wb") as f:
    pickle.dump(lr_model, f)

print("✅ Risk models saved!")

# ─── 3. Test SHAP Explainability ───────────────────────────────────────────────

print("\n🔍 Testing SHAP explainability...")
try:
    import shap
    explainer = shap.TreeExplainer(rf_model)
    shap_values = explainer.shap_values(X_test[:5])
    print("✅ SHAP working correctly!")

    # Feature importance
    feature_names = ["Attendance", "Marks", "Marks Trend", "Delay", "Engagement"]
    if isinstance(shap_values, list):
        importance = np.abs(shap_values[1]).mean(axis=0)
    else:
        importance = np.abs(shap_values).mean(axis=0)

    for name, imp in zip(feature_names, importance):
        print(f"  {name}: {imp:.4f}")
except ImportError:
    print("⚠️  SHAP not installed. Run: pip install shap")

# ─── 4. Generate Synthetic Sentiment Dataset ──────────────────────────────────

print("\n📝 Generating sentiment dataset...")

sentiment_data = [
    # Positive examples
    ("I feel great today and confident about my exams!", "Positive", "Happy"),
    ("Really enjoying my coursework, learning so much!", "Positive", "Happy"),
    ("Got full marks on my assignment, so proud of myself.", "Positive", "Happy"),
    ("My professor's feedback really motivated me.", "Positive", "Happy"),
    ("Feeling energized and ready for the new semester.", "Positive", "Happy"),
    ("Successfully completed my project presentation!", "Positive", "Happy"),

    # Stress examples
    ("Too many deadlines at once, feeling completely overwhelmed!", "Negative", "Stress"),
    ("I have three assignments due tomorrow and I haven't started any.", "Negative", "Stress"),
    ("The pressure of exams is getting to me.", "Negative", "Stress"),
    ("Can't handle all this workload, it's too much stress.", "Negative", "Stress"),
    ("Deadlines are piling up and I'm panicking.", "Negative", "Stress"),

    # Anxiety examples
    ("I'm so worried about my upcoming finals.", "Negative", "Anxiety"),
    ("Fear of failure is stopping me from studying.", "Negative", "Anxiety"),
    ("I get really nervous during presentations and exams.", "Negative", "Anxiety"),
    ("Scared I'm not good enough for this course.", "Negative", "Anxiety"),
    ("Apprehensive about my results, constantly checking.", "Negative", "Anxiety"),

    # Burnout examples
    ("I'm so exhausted, I can't study anymore.", "Negative", "Burnout"),
    ("Burned out completely, lost all motivation.", "Negative", "Burnout"),
    ("No energy left to attend classes or do assignments.", "Negative", "Burnout"),
    ("I want to give up on everything, it's too much.", "Negative", "Burnout"),
    ("Tired all the time, can't focus on anything.", "Negative", "Burnout"),

    # Neutral examples
    ("Attending classes today as usual.", "Neutral", "Neutral"),
    ("Submitted my assignment this morning.", "Neutral", "Neutral"),
    ("The lecture was informative.", "Neutral", "Neutral"),
    ("Working on my project with my team.", "Neutral", "Neutral"),
    ("Reading materials for the upcoming test.", "Neutral", "Neutral"),
]

# Augment dataset
augmented = []
for text, sentiment, emotion in sentiment_data:
    augmented.append((text, sentiment, emotion))
    # Simple augmentation - add variations
    augmented.append((f"Today: {text}", sentiment, emotion))
    augmented.append((f"Honestly, {text.lower()}", sentiment, emotion))

sentiment_df = pd.DataFrame(augmented, columns=["text", "sentiment", "emotion"])
print(f"Sentiment samples: {len(sentiment_df)}")
print(sentiment_df["sentiment"].value_counts())

# ─── 5. Train Sentiment Model ──────────────────────────────────────────────────

print("\n🧠 Training Sentiment Model...")

X_sent = sentiment_df["text"].values
y_sent = sentiment_df["sentiment"].values

X_train_s, X_test_s, y_train_s, y_test_s = train_test_split(
    X_sent, y_sent, test_size=0.2, random_state=42
)

# TF-IDF + Logistic Regression
vectorizer = TfidfVectorizer(
    max_features=5000,
    ngram_range=(1, 2),
    stop_words="english",
    sublinear_tf=True,
)

X_train_vec = vectorizer.fit_transform(X_train_s)
X_test_vec = vectorizer.transform(X_test_s)

sentiment_model = LogisticRegression(max_iter=1000, class_weight="balanced", C=1.0, random_state=42)
sentiment_model.fit(X_train_vec, y_train_s)

sent_preds = sentiment_model.predict(X_test_vec)
print(f"Sentiment Accuracy: {accuracy_score(y_test_s, sent_preds):.3f}")
print(classification_report(y_test_s, sent_preds))

# Save sentiment models
with open("models/sentiment_model.pkl", "wb") as f:
    pickle.dump(sentiment_model, f)
with open("models/tfidf_vectorizer.pkl", "wb") as f:
    pickle.dump(vectorizer, f)

print("✅ Sentiment models saved!")

# ─── 6. Save Sample Dataset ────────────────────────────────────────────────────

print("\n💾 Saving sample datasets...")
df.head(100).to_csv("models/sample_academic_data.csv", index=False)
sentiment_df.to_csv("models/sample_sentiment_data.csv", index=False)

print("\n🎉 Training complete! Models saved in ./models/")
print("   - models/risk_model.pkl          (Random Forest)")
print("   - models/risk_model_lr.pkl       (Logistic Regression)")
print("   - models/sentiment_model.pkl     (TF-IDF + LR)")
print("   - models/tfidf_vectorizer.pkl    (TF-IDF vectorizer)")
print("   - models/synthetic_academic_dataset.csv")
print("   - models/sample_sentiment_data.csv")
