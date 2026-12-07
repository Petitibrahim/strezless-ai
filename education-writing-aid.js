
/* =========================================================
   STREZLESS EDUCATION
   ARABIC LETTER STUDY & WRITING AID — VERSION 4
   28 LETTERS | 4 FORMS | DOT/PART CHECKING
   LOCAL VISUAL TEMPLATE COMPARISON
========================================================= */

(function () {
  "use strict";

  if (window.__strezlessWritingAidV4) return;
  window.__strezlessWritingAidV4 = true;

  const PANEL = "strezless-writing-aid";
  const STYLE = "strezless-writing-aid-v4-style";

  // Isolated, beginning, middle, ending forms.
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

  const WIDTH = 600;
  const HEIGHT = 330;
  const PASS_SCORE = 80;

  let currentIndex = 0;
  let currentForm = 0;
// Track every letter form independently.
let completedForms = new Set();

  let canvas = null;
  let ctx = null;
  let inkCanvas = null;
  let inkCtx = null;
  let targetCanvas = null;
  let targetCtx = null;

  let drawing = false;
  let lastPoint = null;
  let hasChecked = false;

  function lang() {
    try {
      return typeof getLanguage === "function" ? getLanguage() : "en";
    } catch (_) {
      return "en";
    }
  }

  function tr(en, fr) {
    return lang() === "fr" ? fr : en;
  }

  function activeWeekNumber() {
    try {
      return typeof activeWeek !== "undefined" ? activeWeek : -1;
    } catch (_) {
      return -1;
    }
  }

  function styles() {
    if (document.getElementById(STYLE)) return;

    const style = document.createElement("style");
    style.id = STYLE;

    style.textContent = `
      #${PANEL} {
        margin:24px 0;
        padding:16px;
        border:1px solid rgba(56,217,194,.4);
        border-radius:16px;
        background:#0b1929;
        color:#f4f8fc;
      }

      #${PANEL} * { box-sizing:border-box; }

      #${PANEL} h3,
      #${PANEL} h4 { color:#38d9c2; }

      #${PANEL} .wa-muted {
        color:#a9b8c9;
        line-height:1.6;
        font-size:.92rem;
      }

      #${PANEL} .wa-controls {
        display:flex;
        flex-wrap:wrap;
        gap:9px;
        margin:12px 0;
      }

      #${PANEL} button,
      #${PANEL} select {
        padding:10px 13px;
        border-radius:9px;
        border:1px solid rgba(255,255,255,.17);
        background:#14263b;
        color:#fff;
        font:inherit;
        cursor:pointer;
      }

      #${PANEL} button.wa-primary {
        background:#38d9c2;
        color:#07111f;
        font-weight:700;
      }

      #${PANEL} button:disabled {
        opacity:.4;
        cursor:not-allowed;
      }

      #${PANEL} .wa-progress {
        height:9px;
        border-radius:20px;
        background:#23374b;
        overflow:hidden;
        margin:9px 0 16px;
      }

      #${PANEL} .wa-progress-fill {
        height:100%;
        width:0;
        background:#38d9c2;
        transition:width .25s;
      }

      #${PANEL} .wa-stage {
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(230px,1fr));
        gap:14px;
      }

      #${PANEL} .wa-card {
        min-width:0;
        padding:14px;
        background:#101e30;
        border:1px solid rgba(255,255,255,.1);
        border-radius:13px;
      }

      #${PANEL} .wa-letter {
        min-height:140px;
        display:flex;
        align-items:center;
        justify-content:center;
        border-radius:12px;
        background:#f8fbff;
        color:#14263b;
        font-size:100px;
        font-family:"Noto Naskh Arabic","Amiri",serif;
        direction:rtl;
        margin:10px 0;
      }

      #${PANEL} .wa-form-grid {
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        gap:8px;
      }

      #${PANEL} .wa-form {
        padding:8px;
        border-radius:9px;
        background:#14263b;
        border:1px solid rgba(255,255,255,.12);
        text-align:center;
      }

      #${PANEL} .wa-form.active {
        border:2px solid #38d9c2;
      }

      #${PANEL} .wa-form strong {
        display:block;
        font-size:30px;
        color:white;
        direction:rtl;
      }

      #${PANEL} .wa-canvas-wrap {
        width:100%;
        background:white;
        border-radius:11px;
        overflow:hidden;
      }

      #${PANEL} canvas {
        width:100%;
        height:220px;
        display:block;
        touch-action:none;
        background:white;
      }

      #${PANEL} .wa-status {
        min-height:44px;
        line-height:1.5;
        color:#38d9c2;
        margin-top:10px;
      }

      #${PANEL} .wa-score {
        font-size:25px;
        font-weight:800;
        margin:8px 0;
      }

      #${PANEL} .wa-navigation,
      #${PANEL} .wa-study-navigation {
        display:flex;
        gap:10px;
        margin-top:16px;
      }

      #${PANEL} .wa-navigation button,
      #${PANEL} .wa-study-navigation button {
        flex:1;
      }

      @media(max-width:480px) {
        #${PANEL} { padding:12px; }
      }
    `;

    document.head.appendChild(style);
  }

  function makePanel() {
    const host = document.getElementById("lessonContent");
    if (!host || document.getElementById(PANEL)) return;

    styles();

    const section = document.createElement("section");
    section.id = PANEL;

    section.innerHTML = `
      <h3>${tr(
        "Arabic Letter Study & Writing Aid",
        "Étude des lettres arabes et aide à l’écriture"
      )}</h3>

      <p class="wa-muted">
        ${tr(
          "Study each letter, trace the faint model and check the whole shape and every separate part, including dots. You need at least 80% similarity and all parts traced to unlock the next letter.",
          "Étudiez chaque lettre, repassez sur le modèle et vérifiez la forme entière ainsi que chaque partie séparée, y compris les points. Vous devez obtenir au moins 80 % de similarité et tracer toutes les parties pour débloquer la lettre suivante."
        )}
      </p>

      <strong id="wa-progress-label"></strong>

      <div class="wa-progress">
        <div class="wa-progress-fill" id="wa-progress-fill"></div>
      </div>

      <div class="wa-controls">
        <label>
          ${tr("Choose a letter","Choisir une lettre")}
          <select id="wa-letter-select"></select>
        </label>
      </div>

      <div class="wa-stage">

        <div class="wa-card">
          <h4>${tr("1. Study the letter","1. Étudiez la lettre")}</h4>

          <div class="wa-letter" id="wa-main-letter"></div>
          <p id="wa-letter-name"></p>
          <p class="wa-muted" id="wa-letter-sound"></p>

          <button type="button" class="wa-primary" id="wa-speak">
            ${tr("Listen to pronunciation","Écouter la prononciation")}
          </button>

          <h4>${tr("Four letter forms","Les quatre formes")}</h4>
          <div class="wa-form-grid" id="wa-form-grid"></div>

          <div class="wa-study-navigation">
            <button type="button" id="wa-study-previous">
              ← ${tr("Previous letter","Lettre précédente")}
            </button>

            <button type="button" id="wa-study-next" class="wa-primary">
              ${tr("Next letter","Lettre suivante")} →
            </button>
          </div>

          <p class="wa-muted" id="wa-study-position"></p>
        </div>

        <div class="wa-card">
          <h4>${tr("2. Trace the letter","2. Tracez la lettre")}</h4>

          <p class="wa-muted">
            ${tr(
              "Trace the faint letter carefully with your finger. Remember to trace every dot.",
              "Repassez soigneusement sur la lettre pâle avec votre doigt. N'oubliez pas de tracer chaque point."
            )}
          </p>

          <div class="wa-canvas-wrap">
            <canvas id="wa-writing-canvas" width="600" height="330"></canvas>
          </div>

          <div class="wa-controls">
            <button type="button" id="wa-check" class="wa-primary">
              ${tr("Check my handwriting","Vérifier mon écriture")}
            </button>

            <button type="button" id="wa-retry">
              ${tr("Try Again","Réessayer")}
            </button>
          </div>

          <div class="wa-score" id="wa-score"></div>

          <p class="wa-status" id="wa-status" aria-live="polite">
            ${tr(
              "Trace the letter, then check your handwriting.",
              "Tracez la lettre, puis vérifiez votre écriture."
            )}
          </p>
        </div>
      </div>

      <div class="wa-navigation">
        <button type="button" id="wa-previous">
          ← ${tr("Previous","Précédent")}
        </button>

        <button type="button" id="wa-next" class="wa-primary" disabled>
          ${tr("Next","Suivant")} →
        </button>
      </div>

      <p class="wa-muted" id="wa-help"></p>
    `;

    host.appendChild(section);
    setup(section);
  }

  function setup(section) {
    const select = section.querySelector("#wa-letter-select");

    letters.forEach((item, index) => {
      const option = document.createElement("option");
      option.value = index;
      option.textContent = item[0] + " — " + item[1];
      select.appendChild(option);
    });

    canvas = section.querySelector("#wa-writing-canvas");
    ctx = canvas.getContext("2d");

    inkCanvas = document.createElement("canvas");
    inkCanvas.width = WIDTH;
    inkCanvas.height = HEIGHT;
    inkCtx = inkCanvas.getContext("2d", {
      willReadFrequently:true
    });

    targetCanvas = document.createElement("canvas");
    targetCanvas.width = WIDTH;
    targetCanvas.height = HEIGHT;
    targetCtx = targetCanvas.getContext("2d", {
      willReadFrequently:true
    });

    select.addEventListener("change", () => {
      currentIndex = Number(select.value);
      currentForm = 0;
      render(section);
    });

    section.querySelector("#wa-previous")
      .addEventListener("click", () => {
        goPrevious(section);
      });

    section.querySelector("#wa-next")
      .addEventListener("click", () => {
        goNext(section);
      });

    section.querySelector("#wa-study-previous")
      .addEventListener("click", () => {
        goPrevious(section);
      });

    section.querySelector("#wa-study-next")
      .addEventListener("click", () => {
        goStudyNext(section);
      });

    section.querySelector("#wa-check")
      .addEventListener("click", () => {
        checkHandwriting(section);
      });

    section.querySelector("#wa-retry")
      .addEventListener("click", () => {
        completedForms.delete(currentFormKey());
        render(section);
      });

    section.querySelector("#wa-speak")
      .addEventListener("click", speak);

    setupDrawing(section);
    render(section);
  }

  function goPrevious(section) {
    if (currentIndex <= 0) return;

    currentIndex--;
    currentForm = 0;
    render(section);
  }

  // Writing-aid Next is locked until the current letter passes.
  function goNext(section) {
    if (!letterIsComplete(currentIndex)) return;

    if (currentIndex === letters.length - 1) {
      section.querySelector("#wa-status").textContent =
        tr(
          "Congratulations! You completed all 28 letters.",
          "Félicitations ! Vous avez terminé les 28 lettres."
        );
      return;
    }

    currentIndex++;
    currentForm = 0;
    render(section);
  }

  // Study navigation is free; students can preview the next letter.
  function goStudyNext(section) {
    if (currentIndex >= letters.length - 1) return;

    currentIndex++;
    currentForm = 0;
    render(section);
  }

  function currentGlyph() {
  return letters[currentIndex].slice(4, 8)[currentForm];
}

function currentFormKey() {
  return currentIndex + "-" + currentForm;
}

function letterIsComplete(letterIndex) {
  return [0, 1, 2, 3].every(formIndex =>
    completedForms.has(letterIndex + "-" + formIndex)
  );
}

  function render(section) {
    const item = letters[currentIndex];

    hasChecked = false;
    drawing = false;

    section.querySelector("#wa-letter-select").value = currentIndex;

    section.querySelector("#wa-main-letter").textContent = item[0];

    section.querySelector("#wa-letter-name").textContent =
      item[1] + " — " + item[2];

    section.querySelector("#wa-letter-sound").textContent =
      tr("Pronunciation guide: ","Guide de prononciation : ") + item[3];

    const grid = section.querySelector("#wa-form-grid");
    grid.replaceChildren();

    item.slice(4, 8).forEach((form, index) => {
      const button = document.createElement("button");

      button.type = "button";
      button.className =
        "wa-form" + (index === currentForm ? " active" : "");

      const name = formNames[index];

      button.innerHTML =
        "<span>" + name[0] + "</span>" +
        "<strong>" + form + "</strong>" +
        "<small>" + name[1] + "</small>";

      button.addEventListener("click", () => {
        currentForm = index;
        render(section);
      });

      grid.appendChild(button);
    });

    drawTarget();
    clearInk();
    drawDisplay();

    section.querySelector("#wa-score").textContent = "";

    section.querySelector("#wa-status").textContent =
      tr(
        "Trace the letter, then check your handwriting.",
        "Tracez la lettre, puis vérifiez votre écriture."
      );

    updateNavigation(section);
  }

  function drawTarget() {
    targetCtx.clearRect(0, 0, WIDTH, HEIGHT);

    targetCtx.save();
    targetCtx.direction = "rtl";
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";
    targetCtx.font = "190px 'Noto Naskh Arabic', 'Amiri', serif";
    targetCtx.fillStyle = "#000";
    targetCtx.fillText(currentGlyph(), WIDTH / 2, HEIGHT / 2);
    targetCtx.restore();
  }

  function clearInk() {
    inkCtx.clearRect(0, 0, WIDTH, HEIGHT);
  }

  function drawDisplay() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(targetCanvas, 0, 0);

    const image = ctx.getImageData(0, 0, WIDTH, HEIGHT);

    for (let i = 0; i < image.data.length; i += 4) {
      if (image.data[i + 3] > 0) {
        image.data[i] = 216;
        image.data[i + 1] = 225;
        image.data[i + 2] = 234;
        image.data[i + 3] = 255;
      }
    }

    ctx.putImageData(image, 0, 0);
    ctx.drawImage(inkCanvas, 0, 0);
  }

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();

    return {
      x:(event.clientX - rect.left) * WIDTH / rect.width,
      y:(event.clientY - rect.top) * HEIGHT / rect.height
    };
  }

  function setupDrawing(section) {
    canvas.addEventListener("pointerdown", event => {
      if (hasChecked) return;

      drawing = true;
      lastPoint = pointFromEvent(event);

      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (_) {}

      inkCtx.beginPath();
      inkCtx.moveTo(lastPoint.x, lastPoint.y);
      inkCtx.lineWidth = 15;
      inkCtx.lineCap = "round";
      inkCtx.lineJoin = "round";
      inkCtx.strokeStyle = "#087e78";
    });

    canvas.addEventListener("pointermove", event => {
      if (!drawing || !lastPoint) return;

      const point = pointFromEvent(event);

      inkCtx.lineTo(point.x, point.y);
      inkCtx.stroke();

      lastPoint = point;
      drawDisplay();
    });

    function stop() {
      drawing = false;
      lastPoint = null;
    }

    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointercancel", stop);
    canvas.addEventListener("lostpointercapture", stop);
  }

  function getMask(sourceCanvas) {
    const data = sourceCanvas.getContext("2d").getImageData(
      0, 0, WIDTH, HEIGHT
    ).data;

    const mask = new Uint8Array(WIDTH * HEIGHT);

    for (let i = 0; i < mask.length; i++) {
      if (data[i * 4 + 3] > 35) mask[i] = 1;
    }

    return mask;
  }

  /*
    Compare two pixel masks using a tolerance radius.
    This is a local visual comparison, not trained AI.
  */

  function dilate(mask, radius) {
    const result = new Uint8Array(mask.length);
    const offsets = [];

    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        if (x*x + y*y <= radius*radius) {
          offsets.push([x,y]);
        }
      }
    }

    for (let index = 0; index < mask.length; index++) {
      if (!mask[index]) continue;

      const x = index % WIDTH;
      const y = Math.floor(index / WIDTH);

      for (const offset of offsets) {
        const nx = x + offset[0];
        const ny = y + offset[1];

        if (
          nx >= 0 && nx < WIDTH &&
          ny >= 0 && ny < HEIGHT
        ) {
          result[ny * WIDTH + nx] = 1;
        }
      }
    }

    return result;
  }

  /*
    Find disconnected pieces in the printed target glyph.
    Separate dots are checked as independent components.
  */

  function getComponents(mask) {
    const visited = new Uint8Array(mask.length);
    const components = [];

    const neighbours = [
      -WIDTH - 1, -WIDTH, -WIDTH + 1,
      -1, 1,
      WIDTH - 1, WIDTH, WIDTH + 1
    ];

    for (let start = 0; start < mask.length; start++) {
      if (!mask[start] || visited[start]) continue;

      const stack = [start];
      const pixels = [];

      visited[start] = 1;

      while (stack.length) {
        const index = stack.pop();
        pixels.push(index);

        const x = index % WIDTH;
        const y = Math.floor(index / WIDTH);

        for (const offset of neighbours) {
          const next = index + offset;

          if (next < 0 || next >= mask.length) continue;

          const nx = next % WIDTH;
          const ny = Math.floor(next / WIDTH);

          if (
            Math.abs(nx - x) > 1 ||
            Math.abs(ny - y) > 1
          ) continue;

          if (mask[next] && !visited[next]) {
            visited[next] = 1;
            stack.push(next);
          }
        }
      }

      // Ignore tiny rendering noise, but retain normal letter dots.
      if (pixels.length >= 18) {
        components.push(pixels);
      }
    }

    return components;
  }

  function compareMasks(target, student) {
    let targetCount = 0;
    let studentCount = 0;

    for (let i = 0; i < target.length; i++) {
      targetCount += target[i];
      studentCount += student[i];
    }

    if (targetCount < 10 || studentCount < 10) {
      return {
        score:0,
        partsPassed:0,
        partsTotal:0,
        missingParts:[]
      };
    }

    const targetNear = dilate(target, 15);
    const studentNear = dilate(student, 12);

    let matchedStudent = 0;
    let matchedTarget = 0;

    for (let i = 0; i < target.length; i++) {
      if (student[i] && targetNear[i]) matchedStudent++;
      if (target[i] && studentNear[i]) matchedTarget++;
    }

    const precision = matchedStudent / studentCount;
    const recall = matchedTarget / targetCount;

    const score = precision + recall === 0
      ? 0
      : Math.round(
          (2 * precision * recall / (precision + recall)) * 100
        );

    const components = getComponents(target);
    const missingParts = [];

    let partsPassed = 0;

    components.forEach((pixels, index) => {
      let matched = 0;

      for (const pixel of pixels) {
        if (studentNear[pixel]) matched++;
      }

      const coverage = matched / pixels.length;

      if (coverage >= 0.45) {
        partsPassed++;
      } else {
        missingParts.push(index + 1);
      }
    });

    return {
      score,
      partsPassed,
      partsTotal:components.length,
      missingParts
    };
  }

  function checkHandwriting(section) {
    if (drawing) {
      section.querySelector("#wa-status").textContent =
        tr(
          "Finish drawing before checking.",
          "Terminez le tracé avant de vérifier."
        );
      return;
    }

    const target = getMask(targetCanvas);
    const student = getMask(inkCanvas);

    if (student.reduce((sum, value) => sum + value, 0) < 40) {
      section.querySelector("#wa-status").textContent =
        tr(
          "No sufficient handwriting detected. Please trace the letter.",
          "Écriture insuffisante détectée. Veuillez tracer la lettre."
        );
      return;
    }

    const result = compareMasks(target, student);
    const score = result.score;

    section.querySelector("#wa-score").textContent =
      score + "% " +
      tr("similarity","de similarité") +
      " · " + result.partsPassed + "/" + result.partsTotal +
      " " + tr("parts traced","parties tracées");

    hasChecked = true;

    const everyPartPassed =
      result.partsTotal > 0 &&
      result.partsPassed === result.partsTotal;

    if (score >= PASS_SCORE && everyPartPassed) {
      completedForms.add(currentFormKey());

      section.querySelector("#wa-status").textContent =
        tr(
          "Excellent! This form passed. Complete the other forms of this letter before moving to the next letter.",
"Excellent ! Cette forme est réussie. Terminez les autres formes de cette lettre avant de passer à la lettre suivante."
        );

      updateNavigation(section);

    } else {
      
completedForms.delete(currentFormKey());

      let reason = "";

      if (!everyPartPassed) {
        reason = tr(
          " One or more separate parts or dots are missing or not in the correct position. Check every dot and try again.",
          " Une ou plusieurs parties séparées ou points sont absents ou mal positionnés. Vérifiez chaque point et réessayez."
        );
      } else if (score < PASS_SCORE) {
        reason = tr(
          " The overall shape needs more accurate tracing.",
          " La forme générale doit être tracée plus précisément."
        );
      }

      section.querySelector("#wa-status").textContent =
        tr(
          "Not passed yet. You need at least 80% similarity and every visible part must be traced.",
          "Pas encore réussi. Vous devez obtenir au moins 80 % de similarité et tracer chaque partie visible."
        ) + reason;

      updateNavigation(section);
    }
  }

  function updateNavigation(section) {
    const formsPassed = completedForms.size;
const totalForms = letters.length * 4;
const wholeLettersPassed = letters.filter((_, index) =>
  letterIsComplete(index)
).length;

section.querySelector("#wa-progress-label").textContent =
  tr("Letters fully mastered: ","Lettres entièrement maîtrisées : ") +
  wholeLettersPassed + " / 28 · " +
  tr("Forms passed: ","Formes réussies : ") +
  formsPassed + " / " + totalForms;

section.querySelector("#wa-progress-fill").style.width =
  (formsPassed / totalForms * 100) + "%";

    // Writing Aid navigation: previous is available, next requires passing.
    section.querySelector("#wa-previous").disabled =
      currentIndex === 0;

    section.querySelector("#wa-next").disabled =
      
!letterIsComplete(currentIndex)
    // Study navigation: students can browse without passing.
    section.querySelector("#wa-study-previous").disabled =
      currentIndex === 0;

    section.querySelector("#wa-study-next").disabled =
      currentIndex === letters.length - 1;

    section.querySelector("#wa-study-position").textContent =
      tr("Letter ","Lettre ") +
      (currentIndex + 1) + " / 28";

    section.querySelector("#wa-help").textContent =
      tr(
        "Pass rule: pass all four forms of this letter. Each form needs at least 80% visual similarity AND every separate visible part (including dots) must be traced. This is a local template comparison, not trained handwriting AI.",
"Règle de réussite : réussissez les quatre formes de cette lettre. Chaque forme exige au moins 80 % de similarité visuelle ET le tracé de chaque partie séparée (y compris les points). Il s’agit d’une comparaison locale avec un modèle, pas d’une IA entraînée à reconnaître l’écriture.");
  }

  function speak() {
    const item = letters[currentIndex];

    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(item[0]);
    utterance.lang = "ar";
    utterance.rate = 0.7;

    window.speechSynthesis.speak(utterance);
  }

  function checkLesson() {
    const week = activeWeekNumber();
    const existing = document.getElementById(PANEL);

    if (week === 0 || week === 1) {
      if (!existing) makePanel();

    } else if (existing) {
      existing.remove();

      canvas = null;
      ctx = null;
      inkCanvas = null;
      targetCanvas = null;
    }
  }

  function start() {
    checkLesson();

    const host = document.getElementById("lessonContent");
    if (!host) return;

    const observer = new MutationObserver(checkLesson);

    observer.observe(host, {
      childList:true,
      subtree:true
    });

    [
      "pathwaySelect",
      "weekSelect",
      "explanationLanguage"
    ].forEach(id => {
      const element = document.getElementById(id);

      if (element) {
        element.addEventListener("change", checkLesson);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

})();
