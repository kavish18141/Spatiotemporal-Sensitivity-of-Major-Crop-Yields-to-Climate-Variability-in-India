/**
 * script.js
 * CropSense AI Dashboard — Frontend Logic
 */

const API = "";  // same origin

// ── DOM refs ──────────────────────────────────────────────────────────────────
const form         = document.getElementById("yieldForm");
const predictBtn   = document.getElementById("predictBtn");
const recommendBtn = document.getElementById("recommendBtn");

const tempSlider   = document.getElementById("temperature");
const rainSlider   = document.getElementById("rainfall");
const humSlider    = document.getElementById("humidity");
const tempVal      = document.getElementById("tempVal");
const rainVal      = document.getElementById("rainVal");
const humVal       = document.getElementById("humVal");

// Yield card elements
const yieldPlaceholder = document.getElementById("yieldPlaceholder");
const yieldResult      = document.getElementById("yieldResult");
const yieldLoading     = document.getElementById("yieldLoading");
const yieldNumber      = document.getElementById("yieldNumber");
const yieldMeta        = document.getElementById("yieldMeta");
const gaugeFill        = document.getElementById("gaugeFill");

// Recommendation card elements
const recPlaceholder   = document.getElementById("recPlaceholder");
const recResult        = document.getElementById("recResult");
const recLoading       = document.getElementById("recLoading");
const recTemp          = document.getElementById("recTemp");
const recRain          = document.getElementById("recRain");
const recHum           = document.getElementById("recHum");
const rcCurrentYield   = document.getElementById("rcCurrentYield");
const rcMaxYield       = document.getElementById("rcMaxYield");
const improvementBadge = document.getElementById("improvementBadge");

// Stats card elements
const statR2   = document.getElementById("statR2");
const statMAE  = document.getElementById("statMAE");
const statRMSE = document.getElementById("statRMSE");
const modelMetrics = document.getElementById("modelMetrics");

const toast = document.getElementById("toast");

// ── Slider Labels ─────────────────────────────────────────────────────────────
function updateSliderTrack(slider) {
  const pct = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
  slider.style.background =
    `linear-gradient(to right, var(--clr-accent) 0%, var(--clr-accent) ${pct}%, rgba(255,255,255,0.1) ${pct}%)`;
}

tempSlider.addEventListener("input", () => {
  tempVal.textContent = parseFloat(tempSlider.value).toFixed(1) + " °C";
  updateSliderTrack(tempSlider);
});
rainSlider.addEventListener("input", () => {
  rainVal.textContent = parseFloat(rainSlider.value).toFixed(1) + " mm";
  updateSliderTrack(rainSlider);
});
humSlider.addEventListener("input", () => {
  humVal.textContent = parseFloat(humSlider.value).toFixed(1) + " %";
  updateSliderTrack(humSlider);
});

[tempSlider, rainSlider, humSlider].forEach(updateSliderTrack);

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, isError = false) {
  toast.textContent = msg;
  toast.style.borderColor = isError ? "rgba(239,68,68,0.4)" : "rgba(56,189,248,0.2)";
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

// ── Fetch Metadata on Load ────────────────────────────────────────────────────
async function loadMetadata() {
  try {
    const res = await fetch(`${API}/api/metadata`);
    const data = await res.json();

    populateSelect("state",     data.State);
    populateSelect("district",  data.District);
    populateSelect("crop",      data.Crop);
    populateSelect("season",    data.Season);
    populateSelect("soil_type", data.Soil_Type);

    // Update sliders with actual data ranges
    const ranges = data.num_ranges;
    setSliderRange(tempSlider, ranges.Temperature.min, 50);  // max forced to 50°C
    setSliderRange(rainSlider, ranges.Rainfall.min,    ranges.Rainfall.max);
    setSliderRange(humSlider,  ranges.Humidity.min,    ranges.Humidity.max);
    [tempSlider, rainSlider, humSlider].forEach(updateSliderTrack);

    // Model performance stats
    const m = data.model_metrics;
    statR2.textContent   = m.r2;
    statMAE.textContent  = m.mae.toFixed(2);
    statRMSE.textContent = m.rmse.toFixed(2);
    modelMetrics.textContent = `XGBoost · R² ${m.r2}`;

  } catch(e) {
    showToast("Could not connect to backend. Is app.py running?", true);
  }
}

function populateSelect(id, values) {
  const sel = document.getElementById(id);
  values.forEach(v => {
    const opt = document.createElement("option");
    opt.value = v; opt.textContent = v;
    sel.appendChild(opt);
  });
}

function setSliderRange(slider, min, max) {
  slider.min = Math.floor(min);
  slider.max = Math.ceil(max);
  slider.value = ((min + max) / 2).toFixed(1);
}

// ── Collect Form Data ─────────────────────────────────────────────────────────
function getFormData() {
  return {
    state:       document.getElementById("state").value,
    district:    document.getElementById("district").value,
    crop:        document.getElementById("crop").value,
    season:      document.getElementById("season").value,
    soil_type:   document.getElementById("soil_type").value,
    area:        parseFloat(document.getElementById("area").value),
    temperature: parseFloat(tempSlider.value),
    rainfall:    parseFloat(rainSlider.value),
    humidity:    parseFloat(humSlider.value),
  };
}

function validateForm() {
  const d = getFormData();
  const missing = [];
  if (!d.state)     missing.push("State");
  if (!d.district)  missing.push("District");
  if (!d.crop)      missing.push("Crop");
  if (!d.season)    missing.push("Season");
  if (!d.soil_type) missing.push("Soil Type");
  if (!d.area || isNaN(d.area)) missing.push("Area");
  if (missing.length) {
    showToast("Please fill: " + missing.join(", "), true);
    return false;
  }
  return true;
}

// ── Show / Hide helpers ───────────────────────────────────────────────────────
function showYieldLoading()  { yieldPlaceholder.classList.add("hidden"); yieldResult.classList.add("hidden"); yieldLoading.classList.remove("hidden"); }
function showYieldResult()   { yieldLoading.classList.add("hidden"); yieldPlaceholder.classList.add("hidden"); yieldResult.classList.remove("hidden"); }
function showRecLoading()    { recPlaceholder.classList.add("hidden"); recResult.classList.add("hidden"); recLoading.classList.remove("hidden"); }
function showRecResult()     { recLoading.classList.add("hidden"); recPlaceholder.classList.add("hidden"); recResult.classList.remove("hidden"); }

// ── Gauge ─────────────────────────────────────────────────────────────────────
// Dataset yield roughly ranges 50–280. Normalise against 300 max.
function updateGauge(yieldVal) {
  const maxYield = 300;
  const pct = Math.min((yieldVal / maxYield) * 100, 100);
  gaugeFill.style.width = pct + "%";
}

// ── Animated Number Counter ───────────────────────────────────────────────────
function animateNumber(el, targetVal, decimals = 2, durationMs = 800) {
  const start = performance.now();
  const startVal = 0;
  function step(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / durationMs, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    el.textContent = (startVal + eased * (targetVal - startVal)).toFixed(decimals);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── Predict ───────────────────────────────────────────────────────────────────
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  showYieldLoading();
  predictBtn.disabled = true;

  try {
    const payload = getFormData();
    const res = await fetch(`${API}/api/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (data.error) throw new Error(data.error);

    const yv = data.predicted_yield;
    showYieldResult();
    animateNumber(yieldNumber, yv, 2);
    updateGauge(yv);
    yieldMeta.textContent =
      `Crop: ${payload.crop} · Area: ${payload.area} ha · ${payload.season} season`;

    showToast(`Predicted yield: ${yv} t/ha`);
  } catch(err) {
    showToast("Prediction failed: " + err.message, true);
    yieldPlaceholder.classList.remove("hidden");
    yieldLoading.classList.add("hidden");
  } finally {
    predictBtn.disabled = false;
  }
});

// ── Recommend ─────────────────────────────────────────────────────────────────
recommendBtn.addEventListener("click", async () => {
  if (!validateForm()) return;

  showRecLoading();
  recommendBtn.disabled = true;

  try {
    const payload = getFormData();
    const res = await fetch(`${API}/api/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (data.error) throw new Error(data.error);

    recTemp.textContent = data.optimal_temperature;
    recRain.textContent = data.optimal_rainfall;
    recHum.textContent  = data.optimal_humidity;
    rcMaxYield.textContent  = data.max_predicted_yield + " t/ha";

    if (data.current_yield !== null) {
      rcCurrentYield.textContent = data.current_yield + " t/ha";
      const gain = data.max_predicted_yield - data.current_yield;
      const pct  = ((gain / data.current_yield) * 100).toFixed(1);
      if (gain > 0) {
        improvementBadge.textContent = `+${pct}% yield improvement possible`;
        improvementBadge.style.color = "var(--clr-green)";
      } else {
        improvementBadge.textContent = "Already near optimal conditions";
        improvementBadge.style.color = "var(--clr-accent)";
      }
    } else {
      rcCurrentYield.textContent = "—";
      improvementBadge.textContent = "";
    }

    // Animate climate item cards
    document.querySelectorAll(".climate-item").forEach((el, i) => {
      el.style.animationDelay = `${i * 0.1}s`;
    });

    showRecResult();
    showToast("Optimal climate conditions found!");
  } catch(err) {
    showToast("Recommendation failed: " + err.message, true);
    recPlaceholder.classList.remove("hidden");
    recLoading.classList.add("hidden");
  } finally {
    recommendBtn.disabled = false;
  }
});

// ── Init ──────────────────────────────────────────────────────────────────────
loadMetadata();
