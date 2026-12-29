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

function predictCalories(forest, features) {
  const [gender, age, height, weight, minutes] = features;
  if (minutes <= 30) {
    return Math.max(1, predictForest(forest, features));
  }
  // Training data covers 1–30 min workouts, so scale linearly from the 30-min burn rate.
  const base30 = predictForest(forest, [gender, age, height, weight, 30]);
  return Math.max(1, (base30 / 30) * minutes);
}

function computeInsights(features) {
  const [, , heightVal, weightVal, minutes] = features;
  const calories = predictCalories(model, features);

  const heightM = heightVal / 100;
  const bmi = weightVal / (heightM * heightM);
  const minHealthyKg = 18.5 * heightM * heightM;
  const maxHealthyKg = 24.9 * heightM * heightM;

  let status;
  let statusClass;
  let plan;
  let advice;

  if (bmi < 18.5) {
    status = "Underweight";
    statusClass = "status-underweight";
    plan = "3–4 days / week";
    advice = "Focus on balanced, calorie-rich meals with light strength training rather than intense cardio.";
  } else if (bmi < 25) {
    status = "Normal";
    statusClass = "status-normal";
    plan = "4–5 days / week";
    advice = "You are in a healthy weight range. Keep up a consistent mix of cardio and strength workouts.";
  } else if (bmi < 30) {
    status = "Overweight";
    statusClass = "status-overweight";
    plan = "5–6 days / week";
    advice = "Pair regular moderate cardio with a balanced diet and steady daily movement like brisk walking.";
  } else {
    status = "Obese";
    statusClass = "status-high";
    plan = "Daily light activity";
    advice = "Start with low-impact exercise such as walking or cycling and follow a sustainable nutrition plan.";
  }

  const calPerMin = calories / minutes;
  let intensity;
  if (calPerMin < 4) {
    intensity = "Low";
  } else if (calPerMin < 7.5) {
    intensity = "Moderate";
  } else {
    intensity = "High";
  }

  return {
    calories: Math.round(calories),
    minutes,
    calPerMin: Number(calPerMin.toFixed(1)),
    bmi: Number(bmi.toFixed(1)),
    healthyRange: `${minHealthyKg.toFixed(1)}–${maxHealthyKg.toFixed(1)} kg`,
    status,
    statusClass,
    intensity,
    plan,
    advice,
  };
}

function bmiMarkerPercent(bmi) {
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
    submitBtn.textContent = "Calculate Calories";
  } catch (err) {
    submitBtn.textContent = "Unavailable";
    showError("Could not load calculator data. Please refresh the page.");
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
      showError("Still loading. Please try again in a moment.");
      return;
    }

    const genderLabel = form.elements.gender.value;
    const gender = genderLabel === "Male" ? 0 : 1;
    const ageVal = Number.parseInt(document.getElementById("age").value, 10);
    const heightVal = Number.parseFloat(document.getElementById("height").value);
    const weightVal = Number.parseFloat(document.getElementById("weight").value);
    const minutes = Number.parseInt(document.getElementById("duration").value, 10);

    if (!Number.isFinite(ageVal) || ageVal < 10 || ageVal > 100) {
      showError("Please enter an age between 10 and 100.");
      return;
    }
    if (!Number.isFinite(heightVal) || heightVal < 100 || heightVal > 220) {
      showError("Please enter a height between 100 and 220 cm.");
      return;
    }
    if (!Number.isFinite(weightVal) || weightVal < 30 || weightVal > 200) {
      showError("Please enter a weight between 30 and 200 kg.");
      return;
    }
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 300) {
      showError("Please enter a workout time between 1 and 300 minutes.");
      return;
    }

    const result = computeInsights([gender, ageVal, heightVal, weightVal, minutes]);

    document.getElementById("empty-state").hidden = true;
    document.getElementById("result-content").hidden = false;

    document.getElementById("res-calories").textContent = result.calories;
    document.getElementById("res-rate").textContent = `${result.calPerMin} kcal/min`;
    document.getElementById("res-duration").textContent = `${result.minutes} min`;
    document.getElementById("res-bmi").textContent = result.bmi.toFixed(1);
    document.getElementById("res-healthy-range").textContent = `(Healthy range: ${result.healthyRange})`;

    const badge = document.getElementById("res-bmi-badge");
    badge.textContent = result.status;
    badge.className = `status-badge ${result.statusClass}`;

    document.getElementById("bmi-marker").style.left = `${bmiMarkerPercent(result.bmi)}%`;
    document.getElementById("res-intensity").textContent = result.intensity;
    document.getElementById("res-plan").textContent = result.plan;
    document.getElementById("res-advice").textContent = result.advice;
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
