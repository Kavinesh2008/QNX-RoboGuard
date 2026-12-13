"""
Model Training & Evaluation Script for QNX RoboGuard
Trains a Scikit-learn RandomForestClassifier on the prepared motor fault dataset,
evaluates held-out test metrics (accuracy, classification report, confusion matrix),
and persists the trained artifact + evaluation report.
"""
import json
import os
from datetime import datetime, timezone
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import train_test_split

FEATURES = ["vibration", "temperature", "speed", "current"]
MODEL_VERSION = "rf-roboguard-v1.0.0"


def train_and_evaluate():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_path = os.path.join(base_dir, "data", "motor_fault_dataset.csv")
    models_dir = os.path.join(base_dir, "models")
    os.makedirs(models_dir, exist_ok=True)

    if not os.path.exists(data_path):
        raise FileNotFoundError(
            f"Dataset not found at {data_path}. Run scripts/prepare_dataset.py first."
        )

    df = pd.read_csv(data_path)
    X = df[FEATURES]
    y = df["fault_category"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=150,
        max_depth=12,
        min_samples_split=4,
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)

    y_pred = clf.predict(X_test)
    accuracy = float(accuracy_score(y_test, y_pred))
    labels = sorted(y.unique().tolist())
    cm = confusion_matrix(y_test, y_pred, labels=labels).tolist()
    report_dict = classification_report(y_test, y_pred, output_dict=True)

    feature_importances = {
        feat: round(float(imp), 4) for feat, imp in zip(FEATURES, clf.feature_importances_)
    }

    # Compute baseline healthy statistics for feature deviation explanation
    normal_df = df[df["condition"] == "NORMAL"]
    baseline_stats = {
        feat: {
            "mean": round(float(normal_df[feat].mean()), 3),
            "std": round(float(normal_df[feat].std()), 3),
        }
        for feat in FEATURES
    }

    model_bundle = {
        "model": clf,
        "features": FEATURES,
        "labels": labels,
        "model_version": MODEL_VERSION,
        "baseline_stats": baseline_stats,
        "feature_importances": feature_importances,
    }
    model_path = os.path.join(models_dir, "rf_motor_model.joblib")
    joblib.dump(model_bundle, model_path)

    eval_payload = {
        "modelVersion": MODEL_VERSION,
        "algorithm": "RandomForestClassifier (scikit-learn)",
        "datasetType": "Synthetic Physical-Regime Demonstration Dataset",
        "datasetLimitations": (
            "Trained on synthetic demonstration data generated from physical motor fault envelopes. "
            "Replace with plant-specific historical SCADA/PLC telemetry before production deployment."
        ),
        "totalSamples": int(len(df)),
        "trainSamples": int(len(X_train)),
        "testSamples": int(len(X_test)),
        "accuracy": round(accuracy, 4),
        "labels": labels,
        "confusionMatrix": cm,
        "classificationReport": report_dict,
        "featureImportances": feature_importances,
        "trainedAt": datetime.now(timezone.utc).isoformat(),
    }

    eval_path = os.path.join(models_dir, "model_evaluation.json")
    with open(eval_path, "w", encoding="utf-8") as f:
        json.dump(eval_payload, f, indent=2)

    print(f"[Train] Accuracy on held-out test set ({len(X_test)} samples): {accuracy:.4f}")
    print(f"[Train] Saved model -> {model_path}")
    print(f"[Train] Saved evaluation -> {eval_path}")


if __name__ == "__main__":
    train_and_evaluate()
