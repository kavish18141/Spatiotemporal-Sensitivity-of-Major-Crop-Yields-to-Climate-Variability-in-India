"""
app.py
------
Flask backend for the Crop Yield Prediction Dashboard.

Endpoints:
  GET  /               → serves index.html
  GET  /api/metadata   → returns unique categorical values + numeric ranges
  POST /api/predict    → returns predicted yield for given inputs
  POST /api/recommend  → returns optimal climate conditions for max yield
"""

import os
import joblib
import numpy as np
import pandas as pd
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

# ── Load saved artifacts ──────────────────────────────────────────────────────
BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
model        = joblib.load(os.path.join(BASE_DIR, "crop_yield_model.pkl"))
encoder      = joblib.load(os.path.join(BASE_DIR, "ordinal_encoder.pkl"))
feature_cols = joblib.load(os.path.join(BASE_DIR, "feature_columns.pkl"))
metadata     = joblib.load(os.path.join(BASE_DIR, "metadata.pkl"))

CAT_COLS = ["State", "District", "Crop", "Season", "Soil_Type"]
NUM_COLS = ["Temperature", "Rainfall", "Humidity", "Area"]

# ── Flask App ─────────────────────────────────────────────────────────────────
app = Flask(__name__, static_folder="static", static_url_path="/static")
CORS(app)


def _build_input(state, district, crop, season, soil_type,
                 temperature, rainfall, humidity, area):
    """Creates a model-ready DataFrame row from raw inputs."""
    df = pd.DataFrame([{
        "State":       state,
        "District":    district,
        "Crop":        crop,
        "Season":      season,
        "Soil_Type":   soil_type,
        "Temperature": float(temperature),
        "Rainfall":    float(rainfall),
        "Humidity":    float(humidity),
        "Area":        float(area),
    }])
    df[CAT_COLS] = encoder.transform(df[CAT_COLS])
    return df[feature_cols]


# ── Routes ────────────────────────────────────────────────────────────────────
@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.route("/api/metadata")
def api_metadata():
    return jsonify(metadata)


@app.route("/api/districts")
def api_districts():
    """Returns districts available for a given state."""
    state = request.args.get("state", "")
    district_map = metadata.get("state_district_map", {})
    districts = district_map.get(state, sorted(metadata.get("District", [])))
    return jsonify({"districts": districts})


@app.route("/api/predict", methods=["POST"])
def api_predict():
    try:
        body = request.get_json(force=True)
        X = _build_input(
            state=body["state"],
            district=body["district"],
            crop=body["crop"],
            season=body["season"],
            soil_type=body["soil_type"],
            temperature=body["temperature"],
            rainfall=body["rainfall"],
            humidity=body["humidity"],
            area=body["area"],
        )
        pred = float(model.predict(X)[0])
        return jsonify({"predicted_yield": round(pred, 2), "unit": "tonnes/hectare"})
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route("/api/recommend", methods=["POST"])
def api_recommend():
    """
    Finds the optimal (Temperature, Rainfall, Humidity) combination that
    maximises predicted yield for the given state/district/crop/season/soil/area.
    """
    try:
        body = request.get_json(force=True)
        state     = body["state"]
        district  = body["district"]
        crop      = body["crop"]
        season    = body["season"]
        soil_type = body["soil_type"]
        area      = float(body["area"])

        num_ranges = metadata["num_ranges"]

        # Grid search over climate variables
        temps     = np.linspace(num_ranges["Temperature"]["min"],
                                num_ranges["Temperature"]["max"], 25)
        rainfalls = np.linspace(num_ranges["Rainfall"]["min"],
                                num_ranges["Rainfall"]["max"], 25)
        humidities = np.linspace(num_ranges["Humidity"]["min"],
                                 num_ranges["Humidity"]["max"], 25)

        best_yield = -np.inf
        best_combo = {}

        rows = []
        combos = []
        for t in temps:
            for r in rainfalls:
                for h in humidities:
                    rows.append({
                        "State": state, "District": district,
                        "Crop": crop, "Season": season,
                        "Soil_Type": soil_type,
                        "Temperature": t, "Rainfall": r,
                        "Humidity": h, "Area": area,
                    })
                    combos.append((t, r, h))

        df = pd.DataFrame(rows)
        df[CAT_COLS] = encoder.transform(df[CAT_COLS])
        df = df[feature_cols]
        preds = model.predict(df)

        best_idx = int(np.argmax(preds))
        best_t, best_r, best_h = combos[best_idx]
        best_yield = float(preds[best_idx])

        # Also compute yield at user's current inputs for comparison
        current_yield = None
        if all(k in body for k in ["temperature", "rainfall", "humidity"]):
            X_curr = _build_input(state, district, crop, season, soil_type,
                                  body["temperature"], body["rainfall"],
                                  body["humidity"], area)
            current_yield = round(float(model.predict(X_curr)[0]), 2)

        return jsonify({
            "optimal_temperature": round(best_t, 1),
            "optimal_rainfall":    round(best_r, 1),
            "optimal_humidity":    round(best_h, 1),
            "max_predicted_yield": round(best_yield, 2),
            "current_yield":       current_yield,
            "unit": "tonnes/hectare",
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400


if __name__ == "__main__":
    app.run(debug=True, port=5050)
