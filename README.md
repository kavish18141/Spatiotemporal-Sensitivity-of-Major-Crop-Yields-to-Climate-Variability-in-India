# CropSense AI 🌾
> An AI-powered Spatiotemporal Crop Yield Prediction and Climate Recommendation Dashboard for Indian Agriculture.

CropSense AI is a machine learning-driven web application designed to predict crop yields and recommend optimal climate settings across various states, districts, and soil types in India. By leveraging historical climate data (Temperature, Rainfall, Humidity), geographic features (State, District, Soil Type), and crop parameters, CropSense helps farmers, agronomists, and policymakers optimize agricultural productivity.

---

## 🚀 Key Features

- **XGBoost Regression Model**: Achieves high R² accuracy in predicting crop yields (tonnes/hectare) using categorical and spatial inputs (State, District, Crop, Season, Soil Type) alongside continuous climate parameters.
- **Dynamic Yield Prediction**: Real-time yield estimate calculations based on live sliding controls for Temperature, Rainfall, and Humidity.
- **Smart Climate Recommendation**: Utilizes grid search over climate conditions to find the optimal temperature, rainfall, and humidity targets that maximize potential crop yield.
- **Interactive Gauge & Comparison Chart**: Visually indicates predicted yield tiers and directly compares current yield estimates with optimized targets.
- **Elegant Glassmorphism UI**: A fluid, modern, dark-themed dashboard built on clean CSS/JS and responsive layouts.

---

## 🛠️ Tech Stack

- **Backend**: Python, Flask, Flask-CORS
- **Machine Learning**: XGBoost, Scikit-Learn (OrdinalEncoder, train_test_split), Joblib, Pandas, NumPy
- **Frontend**: Vanilla HTML5, CSS3 (Glassmorphism layout, dynamic animations, custom sliders), Javascript (ES6 Fetch API)

---

## 📦 Project Structure

```
├── static/
│   ├── index.html        # Main web dashboard interface
│   ├── style.css         # Modern styling & Glassmorphism theme
│   └── script.js         # API integration, select dropdown mapping, state management
├── app.py                # Flask Server exposing endpoints for predictions and recommendations
├── train_model.py        # Python script to train/evaluate the XGBoost Regressor
├── crop_yield_model.pkl  # Serialized XGBoost model
├── ordinal_encoder.pkl   # Serialized Categorical Encoder
├── feature_columns.pkl   # Ordered feature inputs for prediction
├── metadata.pkl          # Cached unique categories and metrics for UI mapping
├── .gitignore            # Git exclusion rules
└── README.md             # Project documentation
```

---

## ⚙️ Installation & Setup

1. **Clone the Repository**
   ```bash
   git clone https://github.com/kavish18141/Spatiotemporal-Sensitivity-of-Major-Crop-Yields-to-Climate-Variability-in-India.git
   cd Spatiotemporal-Sensitivity-of-Major-Crop-Yields-to-Climate-Variability-in-India
   ```

2. **Install Dependencies**
   Ensure you have Python 3.8+ installed. Install required packages:
   ```bash
   pip install flask flask-cors pandas numpy scikit-learn xgboost joblib
   ```

3. **Train the Model (Optional)**
   If you have the dataset (`crop_climate_dataset.csv`), edit the data path in `train_model.py` and run:
   ```bash
   python train_model.py
   ```

4. **Run the Application**
   Start the Flask server:
   ```bash
   python app.py
   ```
   The dashboard will be live at `http://127.0.0.1:5050/`.

---

## 📊 Endpoints API

- **`GET /api/metadata`**: Returns list of valid states, districts, crops, seasons, soil types, and numerical ranges.
- **`GET /api/districts?state=<State>`**: Returns districts belonging to a specific state.
- **`POST /api/predict`**: Accepts field inputs and returns the predicted yield in `tonnes/hectare`.
- **`POST /api/recommend`**: Recommends the optimal (Temperature, Rainfall, Humidity) combinations to maximize yield.
