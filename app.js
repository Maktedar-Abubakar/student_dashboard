const TOTAL_SEMS = 8;
const TARGET_CGPA = 9.0;
const SGPA_MIN = 0;
const SGPA_MAX = 10;
const STORAGE_KEY = "be_cse_dashboard";
const DEBOUNCE_MS = 150;

const YEAR_SEM_MAP = {
  1: [1, 2],
  2: [3, 4],
  3: [5, 6],
  4: [7, 8],
};

const CHART_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#22c55e",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
  "#f97316",
  "#a3e635",
];

let sgpaChart = null;
let debounceTimer = null;

const form = document.getElementById("dashboard-form");
const sgpaGrid = document.getElementById("sgpa-grid");
const currentYearEl = document.getElementById("current-year");
const currentSemEl = document.getElementById("current-sem");
const resultsSection = document.getElementById("results-section");
const btnClear = document.getElementById("btn-clear");

document.addEventListener("DOMContentLoaded", () => {
  buildSgpaInputs();
  loadFromLocalStorage();
  updateSemesterInputsState();
  attachListeners();
});

function attachListeners() {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    runCalculation();
  });

  btnClear.addEventListener("click", clearAll);

  currentSemEl.addEventListener("change", () => {
    updateSemesterInputsState();
    scheduleRecalculate();
  });

  currentYearEl.addEventListener("change", () => {
    syncSemFromYear();
    updateSemesterInputsState();
    scheduleRecalculate();
  });

  form.addEventListener("input", (e) => {
    if (e.target.matches('input[type="number"]')) {
      validateSgpaField(e.target);
    }
    scheduleRecalculate();
  });

  form.addEventListener("change", scheduleRecalculate);
}

function buildSgpaInputs() {
  sgpaGrid.innerHTML = "";
  for (let i = 1; i <= TOTAL_SEMS; i++) {
    const field = document.createElement("div");
    field.className = "field";
    field.innerHTML = `
      <label for="sgpa-${i}">Sem ${i}</label>
      <input
        type="number"
        id="sgpa-${i}"
        name="sgpa-${i}"
        min="${SGPA_MIN}"
        max="${SGPA_MAX}"
        step="0.01"
        placeholder="—"
        data-sem="${i}"
      />
      <span class="field-error" id="error-sgpa-${i}" role="alert"></span>
    `;
    sgpaGrid.appendChild(field);
  }
}

function syncSemFromYear() {
  const year = parseInt(currentYearEl.value, 10);
  if (!YEAR_SEM_MAP[year]) return;
  const [minSem] = YEAR_SEM_MAP[year];
  currentSemEl.value = String(minSem);
}

function updateSemesterInputsState() {
  const currentSem = parseInt(currentSemEl.value, 10) || 0;
  for (let i = 1; i <= TOTAL_SEMS; i++) {
    const input = document.getElementById(`sgpa-${i}`);
    if (!input) continue;
    const enabled = i <= currentSem && currentSem > 0;
    input.disabled = !enabled;
    if (!enabled) {
      input.value = "";
      clearFieldError(`error-sgpa-${i}`);
      input.classList.remove("invalid");
    }
  }
}

function getCurrentSem() {
  return parseInt(currentSemEl.value, 10) || 0;
}

function getSgpaInput(sem) {
  return document.getElementById(`sgpa-${sem}`);
}

function parseSgpaValue(input) {
  if (!input || input.disabled || input.value.trim() === "") return null;
  const num = parseFloat(input.value);
  if (Number.isNaN(num)) return null;
  return num;
}

function validateSgpaField(input) {
  const sem = input.dataset.sem;
  const errorEl = document.getElementById(`error-sgpa-${sem}`);
  const val = parseSgpaValue(input);

  if (val === null && input.value.trim() !== "") {
    input.classList.add("invalid");
    errorEl.textContent = "Enter a valid number.";
    return false;
  }

  if (val !== null && (val < SGPA_MIN || val > SGPA_MAX)) {
    input.classList.add("invalid");
    errorEl.textContent = `SGPA must be between ${SGPA_MIN} and ${SGPA_MAX}.`;
    return false;
  }

  input.classList.remove("invalid");
  errorEl.textContent = "";
  return true;
}

function clearFieldError(id) {
  const el = document.getElementById(id);
  if (el) el.textContent = "";
}

function validateForm() {
  let valid = true;
  const name = document.getElementById("student-name");
  const uin = document.getElementById("student-uin");
  const year = currentYearEl;
  const sem = currentSemEl;

  const setError = (id, msg) => {
    const el = document.getElementById(id);
    if (el) el.textContent = msg;
    valid = false;
  };

  clearFieldError("error-name");
  clearFieldError("error-uin");
  clearFieldError("error-year");
  clearFieldError("error-sem");

  if (!name.value.trim()) setError("error-name", "Name is required.");
  if (!uin.value.trim()) setError("error-uin", "UIN is required.");
  if (!year.value) setError("error-year", "Select your current year.");
  if (!sem.value) setError("error-sem", "Select your current semester.");

  const currentSem = getCurrentSem();
  const missingSems = [];
  const invalidSems = [];

  for (let i = 1; i <= currentSem; i++) {
    const input = getSgpaInput(i);
    if (!input) continue;
    const val = parseSgpaValue(input);
    if (val === null) {
      missingSems.push(i);
    } else if (val < SGPA_MIN || val > SGPA_MAX) {
      invalidSems.push(i);
      validateSgpaField(input);
    }
  }

  if (missingSems.length > 0) {
    valid = false;
    missingSems.forEach((s) => {
      const err = document.getElementById(`error-sgpa-${s}`);
      if (err) err.textContent = "Required for calculation.";
    });
  }

  if (invalidSems.length > 0) valid = false;

  return { valid, missingSems, currentSem };
}

function getCompletedSgpaList(currentSem) {
  const values = [];
  const labels = [];

  for (let i = 1; i <= currentSem; i++) {
    const input = getSgpaInput(i);
    const val = parseSgpaValue(input);
    if (val !== null) {
      values.push(val);
      labels.push(`Sem ${i}`);
    }
  }

  const sum = values.reduce((a, b) => a + b, 0);
  return { values, labels, sum, count: values.length };
}

function calcCurrentOverall(currentSem) {
  const { sum, count } = getCompletedSgpaList(currentSem);
  if (count === 0) return null;
  return sum / count;
}

function calcRequiredForTarget(currentSem, sumCompleted, target = TARGET_CGPA) {
  const remaining = TOTAL_SEMS - currentSem;

  if (remaining <= 0) {
    const overall = sumCompleted / TOTAL_SEMS;
    return {
      remaining: 0,
      required: null,
      overallAtGraduation: overall,
      graduated: true,
    };
  }

  const required = (target * TOTAL_SEMS - sumCompleted) / remaining;
  return {
    remaining,
    required,
    overallAtGraduation: null,
    graduated: false,
  };
}

function isTargetImpossible(required) {
  return required !== null && required > SGPA_MAX;
}

function buildSuggestion(required, remaining, currentOverall, graduated, overallAtGraduation) {
  if (graduated) {
    if (overallAtGraduation >= TARGET_CGPA) {
      return `Congratulations! Your final overall SGPA is <strong>${overallAtGraduation.toFixed(2)}</strong>, meeting the <strong>${TARGET_CGPA.toFixed(1)}+</strong> graduation target.`;
    }
    return `You have completed all 8 semesters with an overall SGPA of <strong>${overallAtGraduation.toFixed(2)}</strong>. A <strong>${TARGET_CGPA.toFixed(1)}+</strong> overall is no longer possible—but that does not define your success. An SGPA of <strong>8.0–8.5</strong> is genuinely strong, and employers value <strong>projects, internships, and real skills</strong> just as much. Keep building your portfolio and learning before you graduate.`;
  }

  if (currentOverall === null) {
    return "Enter SGPA for all completed semesters to receive a personalized graduation plan.";
  }

  if (remaining === 0) {
    return "No remaining semesters.";
  }

  if (isTargetImpossible(required)) {
    return `Your current overall SGPA is <strong>${currentOverall.toFixed(2)}</strong> (Sem 1–${getCurrentSem()}). Reaching <strong>${TARGET_CGPA.toFixed(1)}+</strong> overall at graduation is <strong>not possible</strong>—even scoring the maximum <strong>10.00</strong> SGPA in each of your remaining <strong>${remaining}</strong> semester(s) would not get you there.

<strong>Practical aim:</strong> Target up to <strong>10.00</strong> SGPA per remaining semester and do your best. An SGPA of <strong>8.0–8.5</strong> is already excellent and well regarded. If you are below that range, do not be discouraged—focus on <strong>projects, internships, and developing practical skills</strong> before you graduate. That growth matters as much as any number on your transcript.`;
  }

  if (required <= 0) {
    return `Your current overall SGPA is <strong>${currentOverall.toFixed(2)}</strong>. You are already on track for <strong>${TARGET_CGPA.toFixed(1)}+</strong> overall at graduation if you maintain your current performance across your remaining <strong>${remaining}</strong> semester(s).`;
  }

  return `Your current overall SGPA is <strong>${currentOverall.toFixed(2)}</strong> (Sem 1 through Sem ${getCurrentSem()}). To secure <strong>${TARGET_CGPA.toFixed(1)}+</strong> overall when you graduate, aim for at least <strong>${required.toFixed(2)}</strong> SGPA in each of your remaining <strong>${remaining}</strong> semester(s).`;
}

function formatRequiredDisplay(required, graduated, overallAtGraduation) {
  if (graduated) {
    if (overallAtGraduation >= TARGET_CGPA) return "Achieved";
    return "Below target";
  }
  if (required === null) return "—";
  if (required <= 0) return "On track";
  if (isTargetImpossible(required)) return SGPA_MAX.toFixed(2);
  return required.toFixed(2);
}

function updatePieChart(labels, values) {
  const canvas = document.getElementById("sgpa-chart");
  if (!canvas || typeof Chart === "undefined") return;

  if (sgpaChart) {
    sgpaChart.destroy();
    sgpaChart = null;
  }

  if (values.length === 0) return;

  sgpaChart = new Chart(canvas, {
    type: "pie",
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: CHART_COLORS.slice(0, values.length),
          borderColor: "#1a2332",
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "#e8edf4", padding: 14 },
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              return `${ctx.label}: ${ctx.parsed.toFixed(2)} SGPA`;
            },
          },
        },
      },
    },
  });
}

function showBanner(message) {
  const banner = document.getElementById("validation-banner");
  if (!message) {
    banner.classList.add("hidden");
    banner.textContent = "";
    return;
  }
  banner.textContent = message;
  banner.classList.remove("hidden");
}

function runCalculation() {
  const { valid, missingSems, currentSem } = validateForm();

  if (!valid) {
    resultsSection.classList.remove("hidden");
    if (missingSems.length > 0) {
      showBanner(
        `Please enter SGPA for semester(s): ${missingSems.join(", ")}.`
      );
    } else {
      showBanner("Please fix the errors above before calculating.");
    }
    return;
  }

  showBanner(null);

  const { values, labels, sum, count } = getCompletedSgpaList(currentSem);
  const currentOverall = calcCurrentOverall(currentSem);
  const targetResult = calcRequiredForTarget(currentSem, sum, TARGET_CGPA);
  const { required, remaining, graduated, overallAtGraduation } = targetResult;

  const name = document.getElementById("student-name").value.trim();
  const uin = document.getElementById("student-uin").value.trim();
  const year = currentYearEl.value;

  document.getElementById("student-greeting").textContent =
    `${name} (UIN: ${uin}) · Year ${year}, Semester ${currentSem}`;

  document.getElementById("stat-overall").textContent =
    currentOverall !== null ? currentOverall.toFixed(2) : "—";
  document.getElementById("stat-overall-meta").textContent =
    `Based on ${count} semester(s) · Sum: ${sum.toFixed(2)}`;

  const requiredEl = document.getElementById("stat-required");
  const requiredCard = requiredEl.closest(".stat-card");
  requiredEl.textContent = formatRequiredDisplay(
    required,
    graduated,
    overallAtGraduation
  );

  const impossible = isTargetImpossible(required);

  requiredCard.classList.remove("stat-warning", "stat-danger");
  if (!graduated && required !== null) {
    if (impossible) requiredCard.classList.add("stat-warning");
    else if (required > 8.5) requiredCard.classList.add("stat-warning");
  }

  document.getElementById("stat-required-meta").textContent = graduated
    ? `Final overall: ${overallAtGraduation.toFixed(2)}`
    : impossible
      ? `${remaining} sem(s) left · ${TARGET_CGPA.toFixed(1)}+ not possible · Max aim: 10.00`
      : `${remaining} semester(s) remaining · Target: ${TARGET_CGPA.toFixed(1)} overall`;

  document.getElementById("suggestion-text").innerHTML = buildSuggestion(
    required,
    remaining,
    currentOverall,
    graduated,
    overallAtGraduation
  );

  updatePieChart(labels, values);
  resultsSection.classList.remove("hidden");
  saveToLocalStorage();
}

function scheduleRecalculate() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const sem = getCurrentSem();
    if (sem > 0 && document.getElementById("student-name").value.trim()) {
      const { valid } = validateForm();
      if (valid) runCalculation();
    }
  }, DEBOUNCE_MS);
}

function saveToLocalStorage() {
  const data = {
    name: document.getElementById("student-name").value,
    uin: document.getElementById("student-uin").value,
    year: currentYearEl.value,
    sem: currentSemEl.value,
    sgpas: {},
  };

  for (let i = 1; i <= TOTAL_SEMS; i++) {
    const input = getSgpaInput(i);
    if (input && input.value) data.sgpas[i] = input.value;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (_) {
    /* ignore quota errors */
  }
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);

    if (data.name) document.getElementById("student-name").value = data.name;
    if (data.uin) document.getElementById("student-uin").value = data.uin;
    if (data.year) currentYearEl.value = data.year;
    if (data.sem) currentSemEl.value = data.sem;

    updateSemesterInputsState();

    if (data.sgpas) {
      Object.entries(data.sgpas).forEach(([sem, val]) => {
        const input = getSgpaInput(parseInt(sem, 10));
        if (input && !input.disabled) input.value = val;
      });
    }
  } catch (_) {
    /* ignore corrupt data */
  }
}

function clearAll() {
  form.reset();
  for (let i = 1; i <= TOTAL_SEMS; i++) {
    clearFieldError(`error-sgpa-${i}`);
    const input = getSgpaInput(i);
    if (input) input.classList.remove("invalid");
  }
  clearFieldError("error-name");
  clearFieldError("error-uin");
  clearFieldError("error-year");
  clearFieldError("error-sem");
  showBanner(null);
  resultsSection.classList.add("hidden");
  if (sgpaChart) {
    sgpaChart.destroy();
    sgpaChart = null;
  }
  updateSemesterInputsState();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
}
