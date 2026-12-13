"""Train a Random Forest on drone telemetry and save the model plus report charts."""

import matplotlib

# Draw charts to files only. This avoids opening a window.
matplotlib.use("Agg")

import matplotlib.pyplot as plt
import joblib
import pandas as pd
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay,
)
from sklearn.model_selection import train_test_split

# This folder, so the CSV, model, and images stay next to the script.
SCRIPT_DIR = Path(__file__).resolve().parent

# Sensor columns, in the order the API will send them later.
FEATURES = ["vibration", "temperature", "voltage", "current", "rpm"]
TARGET = "label"

# Load the synthetic dataset created by generate_dataset.py.
data_path = SCRIPT_DIR / "drone_data.csv"
drone_data = pd.read_csv(data_path)

x = drone_data[FEATURES]
y = drone_data[TARGET]

# Keep 80% for training and 20% for testing.
# stratify keeps the same class mix in both sets.
x_train, x_test, y_train, y_test = train_test_split(
    x,
    y,
    test_size=0.2,
    stratify=y,
    random_state=42,
)

# A forest of 200 trees. max_depth limits how complex each tree can get.
model = RandomForestClassifier(
    n_estimators=200,
    max_depth=12,
    random_state=42,
)
model.fit(x_train, y_train)

predictions = model.predict(x_test)

print(f"Accuracy: {accuracy_score(y_test, predictions):.4f}")
print()
print("Classification report:")
print(classification_report(y_test, predictions))
print("Confusion matrix:")
print(confusion_matrix(y_test, predictions))
print()

# Which sensor the model relied on most. Highest first.
importances = pd.Series(model.feature_importances_, index=FEATURES)
importances = importances.sort_values(ascending=False)

print("Feature importances:")
for feature, score in importances.items():
    print(f"  {feature}: {score:.4f}")
print()

# Rows are the true class. Columns are the class the model predicted.
class_names = model.classes_
matrix_figure, matrix_axis = plt.subplots(figsize=(6, 5))
ConfusionMatrixDisplay.from_predictions(
    y_test,
    predictions,
    labels=class_names,
    ax=matrix_axis,
    cmap="Blues",
    colorbar=False,
)
matrix_axis.set_title("SkyGuard confusion matrix")
matrix_figure.tight_layout()
matrix_figure.savefig(SCRIPT_DIR / "confusion_matrix.png", dpi=150)
plt.close(matrix_figure)

# Horizontal bars, most important sensor at the top.
importance_figure, importance_axis = plt.subplots(figsize=(7, 4))
importances.sort_values(ascending=True).plot.barh(ax=importance_axis, color="#2c7fb8")
importance_axis.set_title("Feature importance")
importance_axis.set_xlabel("Importance")
importance_axis.set_ylabel("Sensor")
importance_figure.tight_layout()
importance_figure.savefig(SCRIPT_DIR / "feature_importance.png", dpi=150)
plt.close(importance_figure)

model_path = SCRIPT_DIR / "skyguard_model.pkl"
joblib.dump(model, model_path)

print(f"Saved model to {model_path}")
