"""
train_model.py
--------------
Trains the XGBoost crop yield prediction model from the dataset and saves:
  - crop_yield_model.pkl   (trained XGBoost model)
  - ordinal_encoder.pkl    (fitted OrdinalEncoder for categorical columns)
  - feature_columns.pkl    (ordered feature column list)
  - metadata.pkl           (unique values per categorical column, for the UI)

Run this once before starting app.py:
    python train_model.py
"""

import os
import joblib
import pandas as pd
import numpy as np
from sklearn.preprocessing import OrdinalEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
import xgboost as xgb

# ── Paths ────────────────────────────────────────────────────────────────────
DATA_PATH    = r"C:\Users\ROG G15\Downloads\crop_climate_dataset.csv"
MODEL_PATH   = "crop_yield_model.pkl"
ENCODER_PATH = "ordinal_encoder.pkl"
FEAT_PATH    = "feature_columns.pkl"
META_PATH    = "metadata.pkl"

# ── Load Data ─────────────────────────────────────────────────────────────────
print("Loading dataset …")
data = pd.read_csv(DATA_PATH).dropna()
print(f"  Rows: {len(data)},  Columns: {list(data.columns)}")

# ── Feature / Target Split ────────────────────────────────────────────────────
CAT_COLS = ["State", "District", "Crop", "Season", "Soil_Type"]
NUM_COLS = ["Temperature", "Rainfall", "Humidity", "Area"]
TARGET   = "Yield"

X = data[CAT_COLS + NUM_COLS]
y = data[TARGET]

# ── Encode Categoricals ───────────────────────────────────────────────────────
print("Encoding categorical columns …")
oe = OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1)
X_enc = X.copy()
X_enc[CAT_COLS] = oe.fit_transform(X[CAT_COLS])

FEATURE_COLS = X_enc.columns.tolist()

# ── Train / Test Split ────────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X_enc, y, test_size=0.2, random_state=42
)

# ── Train XGBoost ─────────────────────────────────────────────────────────────
print("Training XGBoost model …")
model = xgb.XGBRegressor(
    n_estimators=300,
    learning_rate=0.05,
    max_depth=5,
    subsample=0.8,
    colsample_bytree=0.8,
    random_state=42,
    verbosity=0,
)
model.fit(X_train, y_train)

# ── Evaluate ──────────────────────────────────────────────────────────────────
y_pred = model.predict(X_test)
r2   = r2_score(y_test, y_pred)
mae  = mean_absolute_error(y_test, y_pred)
rmse = np.sqrt(mean_squared_error(y_test, y_pred))
print(f"\n  R²   : {r2:.4f}")
print(f"  MAE  : {mae:.4f}")
print(f"  RMSE : {rmse:.4f}")

# ── Build Metadata (unique values per categorical column) ─────────────────────
metadata = {
    col: sorted(data[col].dropna().unique().tolist()) for col in CAT_COLS
}
metadata["num_ranges"] = {
    col: {"min": float(data[col].min()), "max": float(data[col].max())}
    for col in NUM_COLS
}
metadata["model_metrics"] = {"r2": round(r2, 4), "mae": round(mae, 4), "rmse": round(rmse, 4)}

# ── Save Artifacts ────────────────────────────────────────────────────────────
joblib.dump(model,        MODEL_PATH)
joblib.dump(oe,           ENCODER_PATH)
joblib.dump(FEATURE_COLS, FEAT_PATH)
joblib.dump(metadata,     META_PATH)

print(f"\n✅  Model saved   → {MODEL_PATH}")
print(f"✅  Encoder saved → {ENCODER_PATH}")
print(f"✅  Features saved → {FEAT_PATH}")
print(f"✅  Metadata saved → {META_PATH}")
