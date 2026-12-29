let model = null;

function evalTree(node, features) {
  let curr = node;
  while (Array.isArray(curr)) {
    curr = features[curr[0]] <= curr[1] ? curr[2] : curr[3];
  }
  return curr;
}

function predictForest(forest, features) {
  let sum = 0;
  for (let i = 0; i < forest.trees.length; i += 1) {
    sum += evalTree(forest.trees[i], features);
  }
  return sum / forest.trees.length;
}

function computeInsights(features) {
  const [, , heightVal, weightVal, minutes] = features;
  const rawCalories = predictForest(model, features);
  const calories = Math.max(50, Math.min(rawCalories, 1000));

  const heightM = heightVal / 100;
  const bmi = weightVal / (heightM * heightM);

  let status;
  let statusClass;
  let advice;
  if (bmi < 18.5) {
    status = "Underweight";
    statusClass = "status-underweight";
    advice = "You should eat more and avoid heavy workouts.";
  } else if (bmi < 25) {
    status = "Normal";
    statusClass = "status-normal";
    advice = "You are healthy. Maintain your routine.";
  } else if (bmi < 30) {
    status = "Overweight";
    statusClass = "status-overweight";
    advice = "You should increase your exercise.";
  } else {
    status = "High Weight";
    statusClass = "status-high";
    advice = "You should exercise regularly and follow a healthy diet.";
  }

  const calPerMin = calories / minutes;
  let intensity;
  if (calPerMin < 3) {
    intensity = "Low";
  } else if (calPerMin < 8) {
    intensity = "Moderate";
  } else {
    intensity = "High";
  }

  let plan;
  if (status === "Normal") {
    plan = "Exercise 4–5 days per week";
  } else if (status === "Overweight") {
    plan = "Exercise 5–6 days per week";
  } else {
    plan = "Daily exercise is recommended";
  }

  return {
    rawCalories: Number(rawCalories.toFixed(2)),
    calories: Number(calories.toFixed(2)),
    minutes,
    bmi: Number(bmi.toFixed(1)),
    status,
    statusClass,
    calPerMin: Number(calPerMin.toFixed(1)),
    intensity,
    plan,
    advice,
  };
}

function bmiMarkerPercent(bmi) {
  // Visual track ranges: <18.5 (0–15%), 18.5–25 (15–47.5%), 25–30 (47.5–72.5%), 30–40 (72.5–100%)
  const clamped = Math.max(12, Math.min(bmi, 40));
  if (clamped < 18.5) {
    return ((clamped - 12) / (18.5 - 12)) * 15;
  }
  if (clamped < 25) {
    return 15 + ((clamped - 18.5) / (25 - 18.5)) * 32.5;
  }
  if (clamped < 30) {
    return 47.5 + ((clamped - 25) / (30 - 25)) * 25;
  }
  return 72.5 + ((clamped - 30) / (40 - 30)) * 27.5;
}

function renderModelInsights() {
  if (!model) return;
  document.getElementById("stat-r2").textContent = model.metrics.r2.toFixed(4);
  document.getElementById("stat-mae").textContent = model.metrics.mae.toFixed(2);
  document.getElementById("stat-trees").textContent = model.metrics.n_estimators;

  const container = document.getElementById("importance-bars");
  container.innerHTML = "";
  const entries = Object.entries(model.feature_importances).sort((a, b) => b[1] - a[1]);

  for (const [name, value] of entries) {
    const pct = (value * 100).toFixed(1);
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <span class="bar-name">${name}</span>
      <div class="bar-track"><div class="bar-fill" style="width: ${Math.max(1.5, value * 100)}%"></div></div>
      <span class="bar-pct">${pct}%</span>
    `;
    container.appendChild(row);
  }
}

function showError(message) {
  const box = document.getElementById("error-box");
  box.textContent = message;
  box.hidden = false;
}

function clearError() {
  const box = document.getElementById("error-box");
  box.hidden = true;
  box.textContent = "";
}

async function init() {
  const submitBtn = document.getElementById("submit-btn");
  const form = document.getElementById("predict-form");
  const resetBtn = document.getElementById("reset-btn");

  try {
    const res = await fetch("model.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    model = await res.json();
    submitBtn.disabled = false;
    submitBtn.textContent = "Predict Calories Burned";
    renderModelInsights();
  } catch (err) {
    submitBtn.textContent = "Model unavailable";
    showError("Could not load prediction model. Please refresh the page.");
    console.error("Failed to load model.json:", err);
  }

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.getElementById("duration").value = chip.dataset.duration;
      clearError();
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();

    if (!model) {
      showError("Model is still loading. Please try again in a moment.");
      return;
    }

    const genderLabel = form.elements.gender.value;
    const gender = genderLabel === "Male" ? 0 : 1;
    const ageVal = Number.parseInt(document.getElementById("age").value, 10);
    const heightVal = Number.parseFloat(document.getElementById("height").value);
    const weightVal = Number.parseFloat(document.getElementById("weight").value);
    const minutes = Number.parseInt(document.getElementById("duration").value, 10);

    if (!Number.isFinite(ageVal) || ageVal < 10 || ageVal > 100) {
      showError("Age must be 10–100");
      return;
    }
    if (!Number.isFinite(heightVal) || heightVal < 100 || heightVal > 220) {
      showError("Height must be 100–220 cm");
      return;
    }
    if (!Number.isFinite(weightVal) || weightVal < 30 || weightVal > 200) {
      showError("Weight must be 30–200 kg");
      return;
    }
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 300) {
      showError("Exercise time must be 1–300 minutes");
      return;
    }

    const result = computeInsights([gender, ageVal, heightVal, weightVal, minutes]);

    document.getElementById("empty-state").hidden = true;
    document.getElementById("result-content").hidden = false;

    document.getElementById("res-calories").textContent = result.calories.toFixed(2);
    document.getElementById("res-duration").textContent = `${result.minutes} min`;
    document.getElementById("res-bmi").textContent = result.bmi.toFixed(1);

    const badge = document.getElementById("res-bmi-badge");
    badge.textContent = result.status;
    badge.className = `status-badge ${result.statusClass}`;

    document.getElementById("bmi-marker").style.left = `${bmiMarkerPercent(result.bmi)}%`;
    document.getElementById("res-intensity").textContent = `${result.intensity} intensity workout`;
    document.getElementById("res-rate").textContent = `${result.calPerMin} kcal/min`;
    document.getElementById("res-plan").textContent = result.plan;
    document.getElementById("res-advice").textContent = result.advice;
    document.getElementById("duration-note").hidden = result.minutes <= 30;
  });

  resetBtn.addEventListener("click", () => {
    form.reset();
    clearError();
    document.getElementById("empty-state").hidden = false;
    document.getElementById("result-content").hidden = true;
  });
}

if (typeof window !== "undefined") {
  init();
}
