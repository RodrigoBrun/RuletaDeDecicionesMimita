/* ==========================================================
   ✨ Las Decisiones de Mimita — Ruleta Pro
   - Cálculo preciso del sector bajo la flecha
   - Animación suave con easing
   - Opciones editables y guardadas en localStorage
   ========================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  // --------- DOM CACHE ---------
  const canvas = document.getElementById("rouletteCanvas");
  const ctx = canvas.getContext("2d");

  const spinButton = document.getElementById("spinButton");
  const resultBox = document.getElementById("resultBox");

  const optionsList = document.getElementById("optionsList");
  const newOptionInput = document.getElementById("newOptionInput");
  const addOptionButton = document.getElementById("addOptionButton");
  const resetOptionsButton = document.getElementById("resetOptionsButton");

  // --------- ESTADO ---------
  const STORAGE_KEY = "mimita-roulette-options-v1";
  const TWO_PI = Math.PI * 2;

  let options = loadOptions() || ["Sí", "No", "Capaz", "Mimita decide"];
  let rotationOffset = 0; // en radianes
  let isSpinning = false;
  let highlightedIndex = null;

  // --------- HELPERS ---------

  function loadOptions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function saveOptions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
    } catch {
      // Si falla, no rompemos nada
    }
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function randomPastelColor(index, total) {
    const hue = (index * 360) / total;
    return `hsl(${hue}, 70%, 70%)`;
  }

  // --------- DIBUJAR RULETA ---------

  function drawWheel() {
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) / 2 - 10;

    ctx.clearRect(0, 0, w, h);

    if (options.length === 0) return;

    const sliceAngle = TWO_PI / options.length;

    for (let i = 0; i < options.length; i++) {
      const startAngle = rotationOffset + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      // Sector
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = randomPastelColor(i, options.length);
      ctx.fill();

      // Contorno extra si es el ganador
      if (i === highlightedIndex) {
        ctx.lineWidth = 6;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.stroke();
      }

      // Texto de la opción
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#111827";
      ctx.font = "20px Poppins, system-ui, sans-serif";
      ctx.fillText(options[i], radius - 24, 8);
      ctx.restore();
    }
  }

  // --------- ACTUALIZAR LISTA UI ---------

  function renderOptionsList() {
    optionsList.innerHTML = "";

    options.forEach((opt, index) => {
      const li = document.createElement("li");
      li.className = "options-item";
      if (index === highlightedIndex) {
        li.classList.add("options-item--winner");
      }

      const label = document.createElement("span");
      label.className = "options-item__label";
      label.textContent = opt;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "options-item__delete";
      button.setAttribute("aria-label", `Eliminar opción "${opt}"`);
      button.textContent = "×";
      button.dataset.index = index.toString();

      li.appendChild(label);
      li.appendChild(button);
      optionsList.appendChild(li);
    });
  }

  // --------- RESULTADO ---------

  function computeWinnerIndex() {
    if (options.length === 0) return null;

    const sliceAngle = TWO_PI / options.length;
    const pointerAngle = -Math.PI / 2; // 12 en punto (flecha arriba)

    // Ajustamos por la rotación actual
    const relativeAngle = (pointerAngle - rotationOffset + TWO_PI) % TWO_PI;

    const index = Math.floor(relativeAngle / sliceAngle);
    return index;
  }

  function showResult() {
  const index = computeWinnerIndex();
  if (index == null) return;

  highlightedIndex = index;
  const winner = options[index];

  // Actualizamos UI
  drawWheel();
  renderOptionsList();

  resultBox.innerHTML = `<span class="result-box__label">Resultado:</span> ${winner}`;
  resultBox.classList.add("result-box--visible");

  // ---- ANIMACIÓN DEL SELECTOR ("TAC") ----
  const pointer = document.querySelector(".roulette-pointer");

  // Reiniciar animación por si estaba activa
  pointer.classList.remove("tap");
  void pointer.offsetWidth; // fuerza reflow → resetea la animación
  pointer.classList.add("tap");
}


  // --------- SPIN ---------

  function spinWheel() {
    if (isSpinning) return;
    if (options.length < 2) {
      resultBox.textContent = "Agregá al menos 2 opciones 😉";
      resultBox.classList.add("result-box--visible");
      return;
    }

    isSpinning = true;
    spinButton.disabled = true;
    resultBox.classList.remove("result-box--visible");
    highlightedIndex = null;
    renderOptionsList();
    drawWheel();

    const initialRotation = rotationOffset;
    const extraSpins = 5 + Math.random() * 2; // 5 a 7 vueltas completas
    const randomOffset = Math.random() * TWO_PI;
    const targetRotation = initialRotation + extraSpins * TWO_PI + randomOffset;
    const duration = 4500;
    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = easeOutCubic(t);

      rotationOffset = initialRotation + (targetRotation - initialRotation) * eased;
      drawWheel();

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        // Normalizamos la rotación
        rotationOffset = rotationOffset % TWO_PI;
        isSpinning = false;
        spinButton.disabled = false;
        showResult();
        saveOptions();
      }
    }

    requestAnimationFrame(frame);
  }

  // --------- MANEJO DE OPCIONES ---------

  function addOptionFromInput() {
    const value = newOptionInput.value.trim();
    if (!value) return;
    options.push(value);
    newOptionInput.value = "";
    highlightedIndex = null;
    saveOptions();
    renderOptionsList();
    drawWheel();
  }

  function deleteOption(index) {
    if (index < 0 || index >= options.length) return;
    options.splice(index, 1);
    highlightedIndex = null;
    saveOptions();
    renderOptionsList();
    drawWheel();
  }

  function resetDefaultOptions() {
    options = ["Sí", "No", "Capaz", "Mimita decide"];
    rotationOffset = 0;
    highlightedIndex = null;
    saveOptions();
    renderOptionsList();
    drawWheel();
    resultBox.classList.remove("result-box--visible");
  }

  // --------- EVENTOS ---------

  spinButton.addEventListener("click", spinWheel);

  addOptionButton.addEventListener("click", addOptionFromInput);

  newOptionInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addOptionFromInput();
    }
  });

  optionsList.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (!target.classList.contains("options-item__delete")) return;

    const idx = Number(target.dataset.index);
    deleteOption(idx);
  });

  resetOptionsButton.addEventListener("click", resetDefaultOptions);

  // --------- INICIALIZACIÓN ---------
  renderOptionsList();
  drawWheel();
  if (options.length >= 2) {
    showResult(); // mostrar algo de arranque
  }
});
