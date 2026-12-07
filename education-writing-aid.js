
/* =========================================================
   STREZLESS EDUCATION
   COMPLETE 28-LETTER ARABIC WRITING AID
   Previous / Next / Try Again / Touch Tracing
========================================================= */

(function () {
  "use strict";

  if (window.__strezlessWritingAidV2) return;
  window.__strezlessWritingAidV2 = true;

  const PANEL_ID = "strezless-writing-aid";
  const STYLE_ID = "strezless-writing-aid-v2-style";

  /*
    Forms are listed in this order:
    isolated, beginning, middle, ending.

    Letters that do not connect to the following letter
    have forms that may look identical in some positions.
  */

  const letters = [
    ["ا","Alif","أَلِف","a","ا","ا","ـا","ـا"],
    ["ب","Baa","بَاء","b","ب","بـ","ـبـ","ـب"],
    ["ت","Taa","تَاء","t","ت","تـ","ـتـ","ـت"],
    ["ث","Thaa","ثَاء","th","ث","ثـ","ـثـ","ـث"],
    ["ج","Jeem","جِيم","j","ج","جـ","ـجـ","ـج"],
    ["ح","Haa","حَاء","ḥ","ح","حـ","ـحـ","ـح"],
    ["خ","Khaa","خَاء","kh","خ","خـ","ـخـ","ـخ"],
    ["د","Daal","دَال","d","د","د","ـد","ـد"],
    ["ذ","Dhaal","ذَال","dh","ذ","ذ","ـذ","ـذ"],
    ["ر","Raa","رَاء","r","ر","ر","ـر","ـر"],
    ["ز","Zaay","زَاي","z","ز","ز","ـز","ـز"],
    ["س","Seen","سِين","s","س","سـ","ـسـ","ـس"],
    ["ش","Sheen","شِين","sh","ش","شـ","ـشـ","ـش"],
    ["ص","Saad","صَاد","ṣ","ص","صـ","ـصـ","ـص"],
    ["ض","Daad","ضَاد","ḍ","ض","ضـ","ـضـ","ـض"],
    ["ط","Taa","طَاء","ṭ","ط","طـ","ـطـ","ـط"],
    ["ظ","Dhaa","ظَاء","ẓ","ظ","ظـ","ـظـ","ـظ"],
    ["ع","Ayn","عَيْن","ʿ","ع","عـ","ـعـ","ـع"],
    ["غ","Ghayn","غَيْن","gh","غ","غـ","ـغـ","ـغ"],
    ["ف","Faa","فَاء","f","ف","فـ","ـفـ","ـف"],
    ["ق","Qaaf","قَاف","q","ق","قـ","ـقـ","ـق"],
    ["ك","Kaaf","كَاف","k","ك","كـ","ـكـ","ـك"],
    ["ل","Laam","لَام","l","ل","لـ","ـلـ","ـل"],
    ["م","Meem","مِيم","m","م","مـ","ـمـ","ـم"],
    ["ن","Noon","نُون","n","ن","نـ","ـنـ","ـن"],
    ["ه","Haa","هَاء","h","ه","هـ","ـهـ","ـه"],
    ["و","Waaw","وَاو","w","و","و","ـو","ـو"],
    ["ي","Yaa","يَاء","y","ي","يـ","ـيـ","ـي"]
  ];

  const formNames = [
    ["Isolated","مُنْفَصِلَة"],
    ["Beginning","أَوَّل"],
    ["Middle","وَسَط"],
    ["Ending","آخِر"]
  ];

  let currentIndex = 0;
  let currentForm = 0;
  let completed = new Set();
  let drawing = false;
  let drawingDistance = 0;
  let lastPoint = null;
  let canvas = null;
  let ctx = null;
  let observer = null;

  function language() {
    try {
      return typeof getLanguage === "function" ? getLanguage() : "en";
    } catch (_) {
      return "en";
    }
  }

  function tr(en, fr) {
    return language() === "fr" ? fr : en;
  }

  function currentWeek() {
    try {
      return typeof activeWeek !== "undefined" ? activeWeek : -1;
    } catch (_) {
      return -1;
    }
  }

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;

    style.textContent = `
      #${PANEL_ID} {
        margin: 24px 0;
        padding: 17px;
        border: 1px solid rgba(56,217,194,.4);
        border-radius: 16px;
        background: #0b1929;
        color: #f4f8fc;
        font-family: inherit;
      }

      #${PANEL_ID} * {
        box-sizing: border-box;
      }

      #${PANEL_ID} h3,
      #${PANEL_ID} h4 {
        color: #38d9c2;
      }

      #${PANEL_ID} .wa-muted {
        color: #a9b8c9;
        font-size: .92rem;
        line-height: 1.6;
      }

      #${PANEL_ID} .wa-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 9px;
        margin: 13px 0;
      }

      #${PANEL_ID} button,
      #${PANEL_ID} select {
        padding: 10px 13px;
        border-radius: 9px;
        border: 1px solid rgba(255,255,255,.18);
        background: #14263b;
        color: #fff;
        font: inherit;
        cursor: pointer;
        max-width: 100%;
      }

      #${PANEL_ID} button.wa-primary {
        background: #38d9c2;
        color: #07111f;
        font-weight: 700;
      }

      #${PANEL_ID} button:disabled {
        opacity: .4;
        cursor: not-allowed;
      }

      #${PANEL_ID} .wa-progress-track {
        height: 9px;
        background: #23374b;
        border-radius: 20px;
        overflow: hidden;
        margin: 9px 0;
      }

      #${PANEL_ID} .wa-progress-fill {
        height: 100%;
        width: 0;
        background: #38d9c2;
        transition: width .25s ease;
      }

      #${PANEL_ID} .wa-stage {
        display: grid;
        grid-template-columns: repeat(auto-fit,minmax(230px,1fr));
        gap: 14px;
        margin-top: 16px;
      }

      #${PANEL_ID} .wa-card {
        min-width: 0;
        padding: 14px;
        background: #101e30;
        border: 1px solid rgba(255,255,255,.09);
        border-radius: 13px;
      }

      #${PANEL_ID} .wa-letter {
        min-height: 145px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #f8fbff;
        color: #14263b;
        border-radius: 12px;
        font-family: "Noto Naskh Arabic", "Amiri", serif;
        font-size: 100px;
        direction: rtl;
        margin: 10px 0;
        padding: 12px;
      }

      #${PANEL_ID} .wa-form-grid {
        display: grid;
        grid-template-columns: repeat(2,minmax(0,1fr));
        gap: 8px;
        margin-top: 12px;
      }

      #${PANEL_ID} .wa-form {
        background: #14263b;
        border: 1px solid rgba(255,255,255,.12);
        border-radius: 9px;
        padding: 9px;
        text-align: center;
        cursor: pointer;
      }

      #${PANEL_ID} .wa-form.active {
        border: 2px solid #38d9c2;
      }

      #${PANEL_ID} .wa-form strong {
        display: block;
        font-size: 31px;
        color: #fff;
        direction: rtl;
        font-family: "Noto Naskh Arabic", "Amiri", serif;
      }

      #${PANEL_ID} .wa-canvas-wrap {
        width: 100%;
        background: white;
        border-radius: 11px;
        overflow: hidden;
      }

      #${PANEL_ID} canvas {
        width: 100%;
        height: 220px;
        display: block;
        touch-action: none;
        background-color: white;
      }

      #${PANEL_ID} .wa-status {
        min-height: 27px;
        color: #38d9c2;
        font-size: .92rem;
        margin-top: 10px;
      }

      #${PANEL_ID} .wa-navigation {
        display: flex;
        gap: 10px;
        margin-top: 16px;
      }

      #${PANEL_ID} .wa-navigation button {
        flex: 1;
      }

      @media(max-width:480px) {
        #${PANEL_ID} {
          padding: 12px;
        }
        #${PANEL_ID} .wa-navigation {
          flex-wrap: wrap;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function createPanel() {
    const host = document.getElementById("lessonContent");
    if (!host || document.getElementById(PANEL_ID)) return;

    addStyles();

    const panel = document.createElement("section");
    panel.id = PANEL_ID;

    panel.innerHTML = `
      <h3>${tr("Animated Arabic Writing Aid","Aide animée à l’écriture arabe")}</h3>

      <p class="wa-muted">
        ${tr(
          "Learn all 28 Arabic letters. Watch the model, study the letter forms and practise writing with your finger.",
          "Apprenez les 28 lettres arabes. Observez le modèle, étudiez les formes et entraînez-vous avec votre doigt."
        )}
      </p>

      <div>
        <strong id="wa-progress-label"></strong>
        <div class="wa-progress-track">
          <div class="wa-progress-fill" id="wa-progress-fill"></div>
        </div>
      </div>

      <div class="wa-controls">
        <label>
          ${tr("Select letter","Choisir une lettre")}
          <select id="wa-letter-select"></select>
        </label>
      </div>

      <div class="wa-stage">
        <div class="wa-card">
          <h4>${tr("1. Study the letter","1. Étudier la lettre")}</h4>

          <div class="wa-letter" id="wa-main-letter"></div>

          <p id="wa-letter-name"></p>
          <p class="wa-muted" id="wa-letter-sound"></p>

          <button type="button" class="wa-primary" id="wa-play-sound">
            ${tr("Listen to letter","Écouter la lettre")}
          </button>

          <h4>${tr("Four writing positions","Les quatre positions")}</h4>
          <div class="wa-form-grid" id="wa-form-grid"></div>
        </div>

        <div class="wa-card">
          <h4>${tr("2. Watch and practise","2. Observer et pratiquer")}</h4>

          <p class="wa-muted">
            ${tr(
              "Trace the light letter model below with your finger.",
              "Repassez avec votre doigt sur le modèle clair ci-dessous."
            )}
          </p>

          <div class="wa-canvas-wrap">
            <canvas id="wa-writing-canvas" width="600" height="330"></canvas>
          </div>

          <div class="wa-controls">
            <button type="button" id="wa-clear">
              ${tr("Try Again","Réessayer")}
            </button>
            <button type="button" id="wa-speak-again">
              ${tr("Play sound","Écouter")}
            </button>
          </div>

          <p class="wa-status" id="wa-status" aria-live="polite">
            ${tr("Trace the letter to complete your practice.","Tracez la lettre pour terminer l’exercice.")}
          </p>
        </div>
      </div>

      <div class="wa-navigation">
        <button type="button" id="wa-previous">
          ← ${tr("Previous","Précédent")}
        </button>

        <button type="button" class="wa-primary" id="wa-next" disabled>
          ${tr("Next","Suivant")} →
        </button>
      </div>

      <p class="wa-muted" id="wa-navigation-help">
        ${tr(
          "Complete the tracing practice to unlock the Next button.",
          "Terminez l’exercice de traçage pour débloquer le bouton Suivant."
        )}
      </p>
    `;

    host.appendChild(panel);
    setup(panel);
  }

  function setup(panel) {
    const select = panel.querySelector("#wa-letter-select");

    letters.forEach((item, index) => {
      const option = document.createElement("option");
      option.value = index;
      option.textContent = item[0] + " — " + item[1];
      select.appendChild(option);
    });

    canvas = panel.querySelector("#wa-writing-canvas");
    ctx = canvas.getContext("2d");

    select.addEventListener("change", () => {
      currentIndex = Number(select.value);
      currentForm = 0;
      render(panel);
    });

    panel.querySelector("#wa-previous").addEventListener("click", () => {
      if (currentIndex <= 0) return;
      currentIndex--;
      currentForm = 0;
      render(panel);
    });

    panel.querySelector("#wa-next").addEventListener("click", () => {
      if (!completed.has(currentIndex)) return;

      if (currentIndex === letters.length - 1) {
        panel.querySelector("#wa-status").textContent =
          tr(
            "Congratulations! You have practised all 28 Arabic letters.",
            "Félicitations ! Vous avez pratiqué les 28 lettres arabes."
          );
        return;
      }

      currentIndex++;
      currentForm = 0;
      render(panel);
    });

    panel.querySelector("#wa-clear").addEventListener("click", () => {
      completed.delete(currentIndex);
      resetCanvas();
      updateNavigation(panel);

      panel.querySelector("#wa-status").textContent =
        tr(
          "Try again. Trace the letter model.",
          "Réessayez. Repassez sur le modèle de la lettre."
        );
    });

    panel.querySelector("#wa-play-sound").addEventListener("click", speak);
    panel.querySelector("#wa-speak-again").addEventListener("click", speak);

    setupCanvas(panel);
    render(panel);
  }

  function render(panel) {
    const item = letters[currentIndex];
    if (!item) return;

    panel.querySelector("#wa-letter-select").value = currentIndex;
    panel.querySelector("#wa-main-letter").textContent = item[0];
    panel.querySelector("#wa-letter-name").textContent =
      item[1] + " — " + item[2];

    panel.querySelector("#wa-letter-sound").textContent =
      tr("Pronunciation guide: ","Guide de prononciation : ") + item[3];

    const grid = panel.querySelector("#wa-form-grid");
    grid.replaceChildren();

    const forms = item.slice(4, 8);

    forms.forEach((form, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "wa-form" + (index === currentForm ? " active" : "");
      button.innerHTML =
        "<span>" + formNames[index][0] + "</span>" +
        "<strong>" + form + "</strong>" +
        "<small>" + formNames[index][1] + "</small>";

      button.addEventListener("click", () => {
        currentForm = index;
        render(panel);
      });

      grid.appendChild(button);
    });

    resetCanvas();
    updateNavigation(panel);

    if (completed.has(currentIndex)) {
      panel.querySelector("#wa-status").textContent =
        tr("Practice completed. You may continue.","Exercice terminé. Vous pouvez continuer.");
    } else {
      panel.querySelector("#wa-status").textContent =
        tr("Trace the letter model to unlock Next.","Repassez sur le modèle pour débloquer Suivant.");
    }
  }

  function updateNavigation(panel) {
    const previous = panel.querySelector("#wa-previous");
    const next = panel.querySelector("#wa-next");

    previous.disabled = currentIndex === 0;
    next.disabled = !completed.has(currentIndex);

    const count = completed.size;
    panel.querySelector("#wa-progress-label").textContent =
      tr("Letters practised: ","Lettres pratiquées : ") +
      count + " / 28";

    panel.querySelector("#wa-progress-fill").style.width =
      (count / 28 * 100) + "%";

    panel.querySelector("#wa-navigation-help").textContent =
      currentIndex === letters.length - 1 && completed.has(currentIndex)
        ? tr("You have completed all 28 letters!","Vous avez terminé les 28 lettres !")
        : tr(
            "Complete the tracing practice to unlock the Next button.",
            "Terminez le traçage pour débloquer le bouton Suivant."
          );
  }

  function drawGuide() {
    if (!ctx || !canvas) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "190px 'Noto Naskh Arabic', 'Amiri', serif";
    ctx.fillStyle = "#d8e1e8";

    const item = letters[currentIndex];
    const glyph = item.slice(4, 8)[currentForm];

    ctx.fillText(glyph, canvas.width / 2, canvas.height / 2 + 5);
    ctx.restore();
  }

  function resetCanvas() {
    if (!ctx || !canvas) return;

    drawing = false;
    drawingDistance = 0;
    lastPoint = null;

    drawGuide();
  }

  function getPoint(event) {
    const rect = canvas.getBoundingClientRect();

    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height
    };
  }

  function setupCanvas(panel) {
    const status = panel.querySelector("#wa-status");

    canvas.addEventListener("pointerdown", event => {
      drawing = true;
      lastPoint = getPoint(event);

      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (_) {}

      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.strokeStyle = "#087e78";
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    });

    canvas.addEventListener("pointermove", event => {
      if (!drawing || !lastPoint) return;

      const point = getPoint(event);

      const dx = point.x - lastPoint.x;
      const dy = point.y - lastPoint.y;

      drawingDistance += Math.sqrt(dx * dx + dy * dy);

      ctx.lineTo(point.x, point.y);
      ctx.stroke();

      lastPoint = point;
    });

    function stopDrawing() {
      if (!drawing) return;

      drawing = false;
      lastPoint = null;

      /*
        This is a minimum-practice-distance check.
        It does not claim to recognise correct handwriting.
      */
      if (drawingDistance >= 120) {
        completed.add(currentIndex);

        status.textContent = tr(
          "Practice completed! The Next button is now unlocked.",
          "Exercice terminé ! Le bouton Suivant est maintenant débloqué."
        );

        updateNavigation(panel);
      } else {
        status.textContent = tr(
          "Keep practising. Trace more of the letter before continuing.",
          "Continuez à pratiquer. Tracez davantage la lettre avant de continuer."
        );
      }
    }

    canvas.addEventListener("pointerup", stopDrawing);
    canvas.addEventListener("pointercancel", stopDrawing);
    canvas.addEventListener("lostpointercapture", stopDrawing);
  }

  function speak() {
    const item = letters[currentIndex];

    if (!item || !("speechSynthesis" in window)) {
      const panel = document.getElementById(PANEL_ID);
      if (panel) {
        panel.querySelector("#wa-status").textContent =
          tr(
            "Audio pronunciation is not supported by this browser.",
            "La prononciation audio n’est pas prise en charge par ce navigateur."
          );
      }
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(item[0]);
    utterance.lang = "ar";
    utterance.rate = 0.7;

    window.speechSynthesis.speak(utterance);
  }

  function checkLesson() {
    const week = currentWeek();
    const existing = document.getElementById(PANEL_ID);

    if (week === 0 || week === 1) {
      if (!existing) createPanel();
    } else if (existing) {
      existing.remove();
      canvas = null;
      ctx = null;
    }
  }

  function start() {
    checkLesson();

    const host = document.getElementById("lessonContent");
    if (!host) return;

    if (observer) observer.disconnect();

    observer = new MutationObserver(() => {
      checkLesson();
    });

    observer.observe(host, {
      childList: true,
      subtree: true
    });

    ["pathwaySelect", "weekSelect", "explanationLanguage"].forEach(id => {
      const element = document.getElementById(id);
      if (element) element.addEventListener("change", checkLesson);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
