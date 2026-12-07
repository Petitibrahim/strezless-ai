
/* =========================================================
   STREZLESS EDUCATION
   ANIMATED ARABIC WRITING AID — WEEKS 1 AND 2
   Touch tracing, animated strokes, replay, speed and audio.
========================================================= */

(function () {
  "use strict";

  if (window.__strezlessWritingAidLoaded) return;
  window.__strezlessWritingAidLoaded = true;

  const STYLE_ID = "strezless-writing-aid-styles";
  const PANEL_ID = "strezless-writing-aid";

  const letters = [
    {
      letter: "ا",
      name: "Alif",
      sound: "aa",
      description: "A vertical stroke from top to bottom.",
      paths: ["M75 18 Q72 48 75 92"],
      dots: []
    },
    {
      letter: "ب",
      name: "Baa",
      sound: "ba",
      description: "Draw the curved body, then add one dot below.",
      paths: ["M25 48 Q35 83 70 83 Q103 83 115 48"],
      dots: [[70, 105]]
    },
    {
      letter: "ت",
      name: "Taa",
      sound: "ta",
      description: "Draw the curved body, then add two dots above.",
      paths: ["M25 65 Q35 91 70 91 Q103 91 115 65"],
      dots: [[61, 35], [81, 35]]
    },
    {
      letter: "ث",
      name: "Thaa",
      sound: "tha",
      description: "Draw the curved body, then add three dots above.",
      paths: ["M25 68 Q35 94 70 94 Q103 94 115 68"],
      dots: [[53, 35], [70, 27], [87, 35]]
    },
    {
      letter: "ج",
      name: "Jeem",
      sound: "ja",
      description: "Draw the curved body and its lower curve, then add one dot.",
      paths: ["M28 35 Q52 20 92 35 Q112 45 91 66 Q72 85 54 103"],
      dots: [[56, 113]]
    },
    {
      letter: "ح",
      name: "Haa",
      sound: "ha",
      description: "Practise the curved body without a dot.",
      paths: ["M28 35 Q52 20 92 35 Q112 45 91 66 Q72 85 54 103"],
      dots: []
    },
    {
      letter: "خ",
      name: "Khaa",
      sound: "kha",
      description: "Draw the curved body, then add one dot above.",
      paths: ["M28 35 Q52 20 92 35 Q112 45 91 66 Q72 85 54 103"],
      dots: [[76, 12]]
    },
    {
      letter: "د",
      name: "Daal",
      sound: "da",
      description: "Draw the short curved stroke.",
      paths: ["M30 35 Q58 24 82 45 Q99 62 112 68"],
      dots: []
    },
    {
      letter: "ر",
      name: "Raa",
      sound: "ra",
      description: "Draw the curved stroke downwards.",
      paths: ["M30 35 Q65 28 88 54 Q100 70 82 103"],
      dots: []
    },
    {
      letter: "س",
      name: "Seen",
      sound: "sa",
      description: "Practise the three small upward teeth and the final curve.",
      paths: ["M18 65 Q28 35 39 65 Q49 35 60 65 Q72 35 83 65 Q99 91 119 65"],
      dots: []
    }
  ];

  let selectedLetter = 0;
  let animationSpeed = 1;
  let animationTimer = null;
  let drawing = false;
  let canvas = null;
  let ctx = null;

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${PANEL_ID} {
        margin-top: 22px;
        padding: 18px;
        border: 1px solid rgba(56,217,194,.35);
        border-radius: 16px;
        background: #0b1929;
        color: #f4f8fc;
        font-family: inherit;
      }

      #${PANEL_ID} * { box-sizing: border-box; }

      #${PANEL_ID} h3,
      #${PANEL_ID} h4 { color: #38d9c2; }

      #${PANEL_ID} .wa-muted {
        color: #a9b8c9;
        font-size: .92rem;
      }

      #${PANEL_ID} .wa-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 12px 0;
      }

      #${PANEL_ID} button,
      #${PANEL_ID} select {
        border: 1px solid rgba(255,255,255,.16);
        border-radius: 9px;
        padding: 10px 13px;
        background: #14263b;
        color: #f4f8fc;
        font: inherit;
        cursor: pointer;
      }

      #${PANEL_ID} button.wa-primary {
        background: #38d9c2;
        color: #07111f;
        font-weight: 700;
      }

      #${PANEL_ID} .wa-stage {
        display: grid;
        grid-template-columns: repeat(auto-fit,minmax(220px,1fr));
        gap: 14px;
        margin-top: 14px;
      }

      #${PANEL_ID} .wa-card {
        padding: 14px;
        border-radius: 12px;
        background: #101e30;
        border: 1px solid rgba(255,255,255,.09);
        min-width: 0;
      }

      #${PANEL_ID} .wa-model {
        width: 100%;
        max-width: 260px;
        display: block;
        margin: 8px auto;
        background: #f8fbff;
        border-radius: 12px;
        touch-action: manipulation;
      }

      #${PANEL_ID} .wa-model path {
        fill: none;
        stroke: #10243a;
        stroke-width: 7;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      #${PANEL_ID} .wa-model path.wa-animated {
        stroke: #087e78;
        stroke-dasharray: 500;
        stroke-dashoffset: 500;
        animation: wa-draw 2.8s ease forwards;
      }

      #${PANEL_ID} .wa-model circle {
        fill: #d33b42;
      }

      @keyframes wa-draw {
        to { stroke-dashoffset: 0; }
      }

      #${PANEL_ID} .wa-big-letter {
        font-size: 64px;
        text-align: center;
        color: #38d9c2;
        direction: rtl;
        padding: 8px;
      }

      #${PANEL_ID} .wa-canvas-wrap {
        position: relative;
        width: 100%;
        overflow: hidden;
        border-radius: 10px;
        background: #fff;
      }

      #${PANEL_ID} canvas {
        display: block;
        width: 100%;
        height: 220px;
        touch-action: none;
        background-color: #fff;
        background-image:
          linear-gradient(#dce5ee 1px, transparent 1px),
          linear-gradient(90deg, #dce5ee 1px, transparent 1px);
        background-size: 25px 25px;
      }

      #${PANEL_ID} .wa-status {
        min-height: 24px;
        color: #38d9c2;
        font-size: .9rem;
      }

      @media(max-width:480px) {
        #${PANEL_ID} { padding: 12px; }
        #${PANEL_ID} .wa-controls button {
          flex: 1 1 auto;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function currentWeek() {
    try {
      return typeof activeWeek !== "undefined" ? activeWeek : -1;
    } catch (_) {
      return -1;
    }
  }

  function currentLanguage() {
    try {
      return typeof getLanguage === "function" ? getLanguage() : "en";
    } catch (_) {
      return "en";
    }
  }

  function t(en, fr) {
    return currentLanguage() === "fr" ? fr : en;
  }

  function makePanel() {
    if (document.getElementById(PANEL_ID)) return;

    const host = document.getElementById("lessonContent");
    if (!host || currentWeek() > 1 || currentWeek() < 0) return;

    addStyles();

    const panel = document.createElement("section");
    panel.id = PANEL_ID;
    panel.innerHTML = `
      <h3>${t("Animated Arabic Writing Aid","Aide animée à l’écriture arabe")}</h3>
      <p class="wa-muted">
        ${t(
          "Watch the letter being written, listen to its sound, then trace it with your finger.",
          "Regardez la lettre s’écrire, écoutez son son, puis tracez-la avec votre doigt."
        )}
      </p>

      <div class="wa-controls">
        <label>
          ${t("Choose a letter","Choisir une lettre")}
          <select id="wa-letter"></select>
        </label>
        <label>
          ${t("Speed","Vitesse")}
          <select id="wa-speed">
            <option value="0.5">${t("Slow","Lente")}</option>
            <option value="1" selected>${t("Normal","Normale")}</option>
            <option value="1.5">${t("Fast","Rapide")}</option>
          </select>
        </label>
      </div>

      <div class="wa-stage">
        <div class="wa-card">
          <h4>${t("1. Watch the model","1. Observez le modèle")}</h4>
          <div id="wa-model-holder"></div>
          <p id="wa-description" class="wa-muted"></p>
          <div class="wa-controls">
            <button type="button" class="wa-primary" id="wa-replay">
              ${t("Replay animation","Rejouer")}
            </button>
            <button type="button" id="wa-speak">
              ${t("Play sound","Écouter")}
            </button>
          </div>
        </div>

        <div class="wa-card">
          <h4>${t("2. Trace the letter","2. Tracez la lettre")}</h4>
          <div class="wa-big-letter" id="wa-trace-model"></div>
          <div class="wa-canvas-wrap">
            <canvas id="wa-canvas" width="600" height="330"></canvas>
          </div>
          <div class="wa-controls">
            <button type="button" id="wa-clear">
              ${t("Clear and retry","Effacer et recommencer")}
            </button>
          </div>
          <p class="wa-status" id="wa-status" aria-live="polite"></p>
        </div>
      </div>
      <p class="wa-muted">
        ${t(
          "Tip: follow the model carefully. Practise each letter several times before moving on.",
          "Conseil : suivez attentivement le modèle. Répétez chaque lettre plusieurs fois avant de continuer."
        )}
      </p>
    `;

    host.appendChild(panel);
    setupPanel(panel);
  }

  function setupPanel(panel) {
    const select = panel.querySelector("#wa-letter");
    letters.forEach((item, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = item.letter + " — " + item.name;
      select.appendChild(option);
    });

    canvas = panel.querySelector("#wa-canvas");
    ctx = canvas.getContext("2d");

    select.addEventListener("change", () => {
      selectedLetter = Number(select.value);
      renderLetter(panel);
    });

    panel.querySelector("#wa-speed").addEventListener("change", event => {
      animationSpeed = Number(event.target.value) || 1;
      renderLetter(panel);
    });

    panel.querySelector("#wa-replay").addEventListener("click", () => {
      renderLetter(panel);
    });

    panel.querySelector("#wa-speak").addEventListener("click", speakLetter);

    panel.querySelector("#wa-clear").addEventListener("click", () => {
      clearCanvas();
      panel.querySelector("#wa-status").textContent =
        t("Canvas cleared. Try writing the letter again.",
          "Zone effacée. Essayez d’écrire la lettre à nouveau.");
    });

    setupDrawing(panel);
    renderLetter(panel);
  }

  function renderLetter(panel) {
    const item = letters[selectedLetter];
    if (!item) return;

    const holder = panel.querySelector("#wa-model-holder");
    const paths = item.paths.map(path =>
      `<path class="wa-animated" style="animation-duration:${2.8 / animationSpeed}s" d="${path}"></path>`
    ).join("");

    const dots = item.dots.map(dot =>
      `<circle cx="${dot[0]}" cy="${dot[1]}" r="5"></circle>`
    ).join("");

    holder.innerHTML = `
      <svg class="wa-model" viewBox="0 0 140 135"
           role="img" aria-label="${item.name} ${item.letter}">
        ${paths}
        ${dots}
      </svg>
    `;

    panel.querySelector("#wa-description").textContent =
      item.name + " — " + item.description;

    panel.querySelector("#wa-trace-model").textContent = item.letter;
    clearCanvas();
  }

  function speakLetter() {
    const item = letters[selectedLetter];
    if (!item || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(item.letter);
    utterance.lang = "ar";
    utterance.rate = 0.75;
    window.speechSynthesis.speak(utterance);
  }

  function clearCanvas() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function setupDrawing(panel) {
    const status = panel.querySelector("#wa-status");

    canvas.addEventListener("pointerdown", event => {
      drawing = true;
      canvas.setPointerCapture(event.pointerId);
      const point = getPoint(event);
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#087e78";
    });

    canvas.addEventListener("pointermove", event => {
      if (!drawing) return;
      const point = getPoint(event);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    });

    function stopDrawing() {
      if (!drawing) return;
      drawing = false;
      status.textContent = t(
        "Good practice! Compare your writing with the model above.",
        "Bon travail ! Comparez votre écriture avec le modèle ci-dessus."
      );
    }

    canvas.addEventListener("pointerup", stopDrawing);
    canvas.addEventListener("pointercancel", stopDrawing);
    canvas.addEventListener("lostpointercapture", stopDrawing);
  }

  function getPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function checkAndRender() {
    const week = currentWeek();
    const existing = document.getElementById(PANEL_ID);

    if (week === 0 || week === 1) {
      makePanel();
    } else if (existing) {
      existing.remove();
      canvas = null;
      ctx = null;
    }
  }

  function start() {
    checkAndRender();

    const host = document.getElementById("lessonContent");
    if (!host) return;

    const observer = new MutationObserver(() => {
      checkAndRender();
    });

    observer.observe(host, {
      childList: true,
      subtree: true
    });

    const pathway = document.getElementById("pathwaySelect");
    const week = document.getElementById("weekSelect");
    const language = document.getElementById("explanationLanguage");

    if (pathway) pathway.addEventListener("change", checkAndRender);
    if (week) week.addEventListener("change", checkAndRender);
    if (language) language.addEventListener("change", checkAndRender);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
