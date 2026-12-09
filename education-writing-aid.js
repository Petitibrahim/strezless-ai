
/* =========================================================
   STREZLESS EDUCATION
   ARABIC LETTER STUDY & WRITING AID — VERSION 6
   28 LETTERS | 4 FORMS | DOT/PART CHECKING
   AUTOMATIC SUPABASE PROGRESS SAVING
========================================================= */

(function () {
  "use strict";

  if (window.__strezlessWritingAidV6) return;
  window.__strezlessWritingAidV6 = true;

  const PANEL = "strezless-writing-aid";
  const STYLE = "strezless-writing-aid-v6-style";
  const PROGRESS_TABLE = "education_writing_progress";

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
  let studyIndex = 0;
  let activeStudy = "alphabet";
  let audioItems = [];
  let audioPosition = 0;
  let audioPaused = false;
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

  // Cloud progress state.
  let progressContextKey = null;
  let progressGeneration = 0;
  let progressQueues = new Map();
  let progressLoading = false;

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

  function getContext() {
    let user = null;
    let client = null;
    let pathway = "msa";
    let week = -1;

    try {
      if (typeof currentUser !== "undefined") user = currentUser;
    } catch (_) {}

    try {
      if (typeof supabaseClient !== "undefined") client = supabaseClient;
    } catch (_) {}

    try {
      if (typeof activePathway !== "undefined") pathway = activePathway;
    } catch (_) {}

    try {
      if (typeof activeWeek !== "undefined") week = Number(activeWeek);
    } catch (_) {}

    return { user, client, pathway, week };
  }

  function activeWeekNumber() {
    return getContext().week;
  }

  function currentGlyph() {
    return letters[currentIndex].slice(4, 8)[currentForm];
  }

  function currentFormKey() {
    return currentIndex + "-" + currentForm;
  }

  function letterIsComplete(index) {
    return [0,1,2,3].every(form =>
      completedForms.has(index + "-" + form)
    );
  }

  function setCloudStatus(message) {
    const status = document.querySelector("#" + PANEL + " #wa-cloud-status");
    if (status) status.textContent = message;
  }

  function getProgressSnapshot() {
    const context = getContext();

    return {
      user: context.user,
      client: context.client,
      pathway: context.pathway,
      week: context.week,
      completed_forms: Array.from(completedForms),
      current_letter_index: currentIndex,
      current_form_index: currentForm
    };
  }

  function saveProgress() {
    const snapshot = getProgressSnapshot();

    // Guests can practise, but their progress is not saved to an account.
    if (!snapshot.user || !snapshot.user.id || !snapshot.client ||
        !["msa", "quran"].includes(snapshot.pathway) ||
        snapshot.week < 0 || snapshot.week > 3) {
      return;
    }

    const key = [
      snapshot.user.id,
      snapshot.pathway,
      snapshot.week
    ].join("|");

    const row = {
      user_id: snapshot.user.id,
      pathway: snapshot.pathway,
      week_index: snapshot.week,
      completed_forms: snapshot.completed_forms,
      current_letter_index: snapshot.current_letter_index,
      current_form_index: snapshot.current_form_index,
      updated_at: new Date().toISOString()
    };

    const previous = progressQueues.get(key) || Promise.resolve();

    const next = previous
      .catch(() => {})
      .then(async () => {
        const result = await snapshot.client
          .from(PROGRESS_TABLE)
          .upsert(row, {
            onConflict: "user_id,pathway,week_index"
          });

        if (result.error) throw result.error;
      });

    progressQueues.set(key, next);

    next.then(() => {
      if (progressContextKey === key) {
        setCloudStatus(tr(
          "Progress saved to your account.",
          "Progression enregistrée dans votre compte."
        ));
      }
    }).catch(error => {
      console.error("Writing Aid progress save failed:", error);

      if (progressContextKey === key) {
        setCloudStatus(tr(
          "Could not save progress. Check your connection and sign-in.",
          "Impossible d’enregistrer. Vérifiez votre connexion et votre session."
        ));
      }
    });
  }

  async function loadProgress(context, key, generation) {
    if (!context.user || !context.user.id || !context.client) {
      setCloudStatus(tr(
        "Guest practice: progress stays on this page and is not saved to an account.",
        "Mode invité : la progression reste sur cette page et n’est pas enregistrée dans un compte."
      ));
      return;
    }

    setCloudStatus(tr(
      "Loading your saved progress…",
      "Chargement de votre progression enregistrée…"
    ));

    progressLoading = true;

    try {
      const result = await context.client
        .from(PROGRESS_TABLE)
        .select("completed_forms,current_letter_index,current_form_index")
        .eq("user_id", context.user.id)
        .eq("pathway", context.pathway)
        .eq("week_index", context.week)
        .maybeSingle();

      if (generation !== progressGeneration ||
          key !== progressContextKey) return;

      if (result.error) throw result.error;

      if (result.data) {
        const saved = Array.isArray(result.data.completed_forms)
          ? result.data.completed_forms
          : [];

        completedForms = new Set(
          saved.filter(value =>
            typeof value === "string" &&
            /^(?:[0-9]|1[0-9]|2[0-7])-[0-3]$/.test(value)
          )
        );

        const savedLetter = Number(result.data.current_letter_index);
        const savedForm = Number(result.data.current_form_index);

        currentIndex = Number.isInteger(savedLetter)
          ? Math.max(0, Math.min(27, savedLetter))
          : 0;

        currentForm = Number.isInteger(savedForm)
          ? Math.max(0, Math.min(3, savedForm))
          : 0;

        // Do not restore a letter if the preceding letter is incomplete.
        while (currentIndex > 0 && !letterIsComplete(currentIndex - 1)) {
          currentIndex--;
          currentForm = 0;
        }

        // If the selected form is already passed, move to the next unpassed form.
        while (currentForm < 3 &&
               completedForms.has(currentIndex + "-" + currentForm)) {
          currentForm++;
        }
      } else {
        completedForms = new Set();
        currentIndex = 0;
        currentForm = 0;
      }

      const section = document.getElementById(PANEL);
      if (section) renderTrace(section);

      setCloudStatus(tr(
        "Your progress is saved separately for this pathway and week.",
        "Votre progression est enregistrée séparément pour ce parcours et cette semaine."
      ));

    } catch (error) {
      console.error("Writing Aid progress load failed:", error);

      if (generation === progressGeneration) {
        setCloudStatus(tr(
          "Could not load saved progress. You can still practise.",
          "Impossible de charger la progression. Vous pouvez quand même vous entraîner."
        ));
      }
    } finally {
      if (generation === progressGeneration) progressLoading = false;
    }
  }

  function syncProgressContext() {
    const context = getContext();

    if (context.week < 0 || context.week > 3) return;

    const userId = context.user && context.user.id
      ? context.user.id
      : "guest";

    const key = [
      userId,
      context.pathway,
      context.week
    ].join("|");

    if (key === progressContextKey) return;

    progressContextKey = key;
    progressGeneration++;

    completedForms = new Set();
    currentIndex = 0;
    currentForm = 0;

    const section = document.getElementById(PANEL);
    if (section) renderTrace(section);

    loadProgress(context, key, progressGeneration);
  }

  function styles() {
    if (document.getElementById(STYLE)) return;

    const style = document.createElement("style");
    style.id = STYLE;

    style.textContent = `
      #${PANEL} {
        margin:24px 0;padding:16px;
        border:1px solid rgba(56,217,194,.4);
        border-radius:16px;background:#0b1929;color:#f4f8fc;
      }
      #${PANEL} * {box-sizing:border-box}
      #${PANEL} h3,#${PANEL} h4 {color:#38d9c2}
      #${PANEL} .wa-muted {
        color:#a9b8c9;line-height:1.6;font-size:.92rem;
      }
      #${PANEL} .wa-controls {
        display:flex;flex-wrap:wrap;gap:9px;margin:12px 0;
      }
      #${PANEL} button,#${PANEL} select {
        padding:10px 13px;border-radius:9px;
        border:1px solid rgba(255,255,255,.17);
        background:#14263b;color:#fff;font:inherit;cursor:pointer;
      }
      #${PANEL} button.wa-primary {
        background:#38d9c2;color:#07111f;font-weight:700;
      }
      #${PANEL} button:disabled {opacity:.4;cursor:not-allowed}
      #${PANEL} .wa-progress {
        height:9px;border-radius:20px;background:#23374b;
        overflow:hidden;margin:9px 0 16px;
      }
      #${PANEL} .wa-progress-fill {
        height:100%;width:0;background:#38d9c2;transition:width .25s;
      }
      #${PANEL} .wa-stage {
        display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));
        gap:14px;
      }
      #${PANEL} .wa-card {
        min-width:0;padding:14px;background:#101e30;
        border:1px solid rgba(255,255,255,.1);border-radius:13px;
      }
      #${PANEL} .wa-letter {
        min-height:140px;display:flex;align-items:center;justify-content:center;
        border-radius:12px;background:#f8fbff;color:#14263b;
        font-size:100px;font-family:"Noto Naskh Arabic","Amiri",serif;
        direction:rtl;margin:10px 0;
      }
      #${PANEL} .wa-form-grid {
        display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;
      }
      #${PANEL} .wa-form {
        padding:8px;border-radius:9px;background:#14263b;
        border:1px solid rgba(255,255,255,.12);text-align:center;
      }
      #${PANEL} .wa-form.active {border:2px solid #38d9c2}
      #${PANEL} .wa-form strong {display:block;font-size:30px;color:white;direction:rtl}
      #${PANEL} .wa-canvas-wrap {width:100%;background:white;border-radius:11px;overflow:hidden}
      #${PANEL} canvas {
        width:100%;height:220px;display:block;touch-action:none;background:white;
      }
      #${PANEL} .wa-status {
        min-height:44px;line-height:1.5;color:#38d9c2;margin-top:10px;
      }
      #${PANEL} .wa-score {font-size:25px;font-weight:800;margin:8px 0}
      #${PANEL} .wa-navigation,#${PANEL} .wa-study-navigation {
        display:flex;gap:10px;margin-top:16px;
      }
      #${PANEL} .wa-navigation button,#${PANEL} .wa-study-navigation button {flex:1}
      @media(max-width:480px) {#${PANEL} {padding:12px}}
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
      <h3>${tr("Arabic Letter Study & Writing Aid","Étude des lettres arabes et aide à l’écriture")}</h3>
      <p class="wa-muted">
        ${tr(
          "Study the alphabet in three activities, then practise each letter in the separate Writing Aid. Each traced form requires at least 80% similarity and every visible part, including dots.",
          "Étudiez l’alphabet en trois activités, puis entraînez-vous dans l’aide à l’écriture séparée. Chaque forme exige au moins 80 % de similarité et le tracé de chaque partie visible, y compris les points."
        )}
      </p>

      <div class="wa-controls" id="wa-tabs">
        <button type="button" data-study="alphabet" class="wa-primary">Study 1: Full alphabet</button>
        <button type="button" data-study="individual">Study 2: Individual letters</button>
        <button type="button" data-study="forms">Study 3: Letter forms</button>
        <button type="button" data-study="trace">Writing Aid: Trace</button>
      </div>

      <div id="wa-study-area" class="wa-card">
        <div id="wa-study-content"></div>
        <div class="wa-controls">
          <button type="button" id="wa-play-all" class="wa-primary">▶ ${tr("Play All","Tout écouter")}</button>
          <button type="button" id="wa-pause-audio" disabled>${tr("Pause","Pause")}</button>
          <button type="button" id="wa-stop-audio" disabled>${tr("Stop","Arrêter")}</button>
        </div>
        <p class="wa-muted" id="wa-audio-status" aria-live="polite"></p>
      </div>

      <div id="wa-trace-area" class="wa-card" style="display:none;margin-top:14px">
        <h4>${tr("Writing Aid — Trace the letter","Aide à l’écriture — Tracez la lettre")}</h4>
        <p class="wa-muted">
          ${tr(
            "Trace the faint form with your finger. Check it to move automatically to the next form. The next letter unlocks only after all four forms pass.",
            "Repassez sur la forme pâle avec votre doigt. Vérifiez-la pour passer automatiquement à la forme suivante. La lettre suivante se débloque après la réussite des quatre formes."
          )}
        </p>
        <strong id="wa-progress-label"></strong>
        <div class="wa-progress"><div class="wa-progress-fill" id="wa-progress-fill"></div></div>
<div class="wa-card" id="wa-achievements" style="margin:14px 0">
  <h4>🏆 Student Achievements</h4>
<div id="wa-achievement-summary" style="
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:10px;
  margin:12px 0;
">
</div>
  <p class="wa-muted">Complete your writing lessons to unlock achievements.</p>
  <div id="wa-achievement-list"></div>
</div>


        <p class="wa-muted" id="wa-cloud-status" aria-live="polite">
          ${tr("Checking saved progress…","Vérification de la progression…")}
        </p>
        <div class="wa-controls">
          <label>${tr("Letter","Lettre")} <select id="wa-letter-select"></select></label>
        </div>
        <div class="wa-letter" id="wa-main-letter"></div>
        <p id="wa-letter-name"></p>
        <p class="wa-muted" id="wa-letter-sound"></p>
        <h4 id="wa-form-heading"></h4>
        <div class="wa-canvas-wrap">
          <canvas id="wa-writing-canvas" width="600" height="330"></canvas>
        </div>
        <div class="wa-controls">
          <button type="button" id="wa-check" class="wa-primary">${tr("Check my handwriting","Vérifier mon écriture")}</button>
          <button type="button" id="wa-retry">${tr("Try Again","Réessayer")}</button>
        </div>
        <div class="wa-score" id="wa-score"></div>
        <p class="wa-status" id="wa-status" aria-live="polite">
          ${tr("Trace the letter, then check your handwriting.","Tracez la lettre, puis vérifiez votre écriture.")}
        </p>
        <div class="wa-navigation">
          <button type="button" id="wa-previous">← ${tr("Previous letter","Lettre précédente")}</button>
          <button type="button" id="wa-next" class="wa-primary" disabled>${tr("Next letter","Lettre suivante")} →</button>
        </div>
        <p class="wa-muted" id="wa-help"></p>
      </div>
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
    inkCtx = inkCanvas.getContext("2d", {willReadFrequently:true});

    targetCanvas = document.createElement("canvas");
    targetCanvas.width = WIDTH;
    targetCanvas.height = HEIGHT;
    targetCtx = targetCanvas.getContext("2d", {willReadFrequently:true});

    select.addEventListener("change", () => {
      const next = Number(select.value);

      if (next === currentIndex) return;

      if (next < currentIndex ||
          (next === currentIndex + 1 && letterIsComplete(currentIndex))) {
        currentIndex = next;
        currentForm = 0;
        renderTrace(section);
        saveProgress();
      } else {
        select.value = currentIndex;
      }
    });

    section.querySelectorAll("[data-study]").forEach(btn => {
      btn.addEventListener("click", () => {
        stopAudio(section);
        activeStudy = btn.dataset.study;

        section.querySelectorAll("[data-study]").forEach(b => {
          b.classList.toggle("wa-primary", b === btn);
        });

        section.querySelector("#wa-study-area").style.display =
          activeStudy === "trace" ? "none" : "block";

        section.querySelector("#wa-trace-area").style.display =
          activeStudy === "trace" ? "block" : "none";

        if (activeStudy === "trace") renderTrace(section);
        else renderStudy(section);
      });
    });

    section.querySelector("#wa-play-all").addEventListener("click", () => playAll(section));

    section.querySelector("#wa-pause-audio").addEventListener("click", () => {
      if (!("speechSynthesis" in window)) return;

      if (audioPaused) {
        speechSynthesis.resume();
        audioPaused = false;
        section.querySelector("#wa-pause-audio").textContent = tr("Pause","Pause");
      } else {
        speechSynthesis.pause();
        audioPaused = true;
        section.querySelector("#wa-pause-audio").textContent = tr("Resume","Reprendre");
      }
    });

    section.querySelector("#wa-stop-audio").addEventListener("click", () => stopAudio(section));

    section.querySelector("#wa-previous").addEventListener("click", () => {
      if (currentIndex > 0) {
        currentIndex--;
        currentForm = 0;
        renderTrace(section);
        saveProgress();
      }
    });

    section.querySelector("#wa-next").addEventListener("click", () => {
      if (letterIsComplete(currentIndex) && currentIndex < letters.length - 1) {
        currentIndex++;
        currentForm = 0;
        renderTrace(section);
        saveProgress();
      }
    });

    section.querySelector("#wa-check").addEventListener("click", () => checkHandwriting(section));

    section.querySelector("#wa-retry").addEventListener("click", () => {
      completedForms.delete(currentFormKey());
      renderTrace(section);
      saveProgress();
    });

    setupDrawing(section);
    renderStudy(section);
    renderTrace(section);
  }

  /* ===================== STUDY ===================== */

  function renderStudy(section) {
    const area = section.querySelector("#wa-study-content");

    if (activeStudy === "alphabet") {
      area.innerHTML = `
        <h4>${tr("Study 1 — The complete Arabic alphabet","Étude 1 — L’alphabet arabe complet")}</h4>
        <p class="wa-muted">${tr(
          "Select any letter to hear it. Play All reads the 28 letters in order.",
          "Sélectionnez une lettre pour l’écouter. Tout écouter lit les 28 lettres dans l’ordre."
        )}</p>
        <div class="wa-form-grid" id="wa-alphabet-grid"></div>
      `;

      const grid = area.querySelector("#wa-alphabet-grid");

      letters.forEach((item, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = `<strong style="font-size:1.8em">${item[0]}</strong><br><small>${item[1]}</small>`;
        b.addEventListener("click", () => speakItem(section, i, 0));
        grid.appendChild(b);
      });

    } else if (activeStudy === "individual") {
      const item = letters[studyIndex];

      area.innerHTML = `
        <h4>${tr("Study 2 — Individual letters","Étude 2 — Lettres individuelles")}</h4>
        <div style="font-size:6rem;text-align:center;direction:rtl">${item[0]}</div>
        <h4 style="text-align:center">${item[1]} — ${item[2]}</h4>
        <p style="text-align:center">${tr("Sound","Son")}: ${item[3]}</p>
        <div class="wa-controls">
          <button id="wa-study-prev">← ${tr("Previous","Précédent")}</button>
          <button id="wa-study-speak" class="wa-primary">🔊 ${tr("Listen to this letter","Écouter cette lettre")}</button>
          <button id="wa-study-next">${tr("Next","Suivant")} →</button>
        </div>
        <p class="wa-muted" style="text-align:center">${studyIndex + 1} / 28</p>
      `;

      area.querySelector("#wa-study-prev").disabled = studyIndex === 0;
      area.querySelector("#wa-study-next").disabled = studyIndex === 27;

      area.querySelector("#wa-study-prev").onclick = () => {
        stopAudio(section); studyIndex--; renderStudy(section);
      };
      area.querySelector("#wa-study-next").onclick = () => {
        stopAudio(section); studyIndex++; renderStudy(section);
      };
      area.querySelector("#wa-study-speak").onclick = () => speakItem(section, studyIndex, 0);

    } else if (activeStudy === "forms") {
      const item = letters[studyIndex];

      area.innerHTML = `
        <h4>${tr("Study 3 — The four forms of each letter","Étude 3 — Les quatre formes de chaque lettre")}</h4>
        <p class="wa-muted">${item[1]} — ${item[2]}</p>
        <div class="wa-form-grid" id="wa-study-forms"></div>
        <div class="wa-controls">
          <button id="wa-study-prev">← ${tr("Previous letter","Lettre précédente")}</button>
          <button id="wa-study-next">${tr("Next letter","Lettre suivante")} →</button>
        </div>
        <p class="wa-muted">${studyIndex + 1} / 28</p>
      `;

      const grid = area.querySelector("#wa-study-forms");

      item.slice(4, 8).forEach((form, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = `<small>${formNames[i][0]}</small><br><strong style="font-size:2.5rem">${form}</strong><br><small>${formNames[i][1]}</small>`;
        b.onclick = () => speakItem(section, studyIndex, i + 1);
        grid.appendChild(b);
      });

      area.querySelector("#wa-study-prev").disabled = studyIndex === 0;
      area.querySelector("#wa-study-next").disabled = studyIndex === 27;

      area.querySelector("#wa-study-prev").onclick = () => {
        stopAudio(section); studyIndex--; renderStudy(section);
      };
      area.querySelector("#wa-study-next").onclick = () => {
        stopAudio(section); studyIndex++; renderStudy(section);
      };
    }
  }

  /* ===================== AUDIO ===================== */

  function speakItem(section, index, formIndex) {
    stopAudio(section);
    if (!("speechSynthesis" in window)) return;

    const text = formIndex === 0
      ? letters[index][0]
      : letters[index][formIndex + 3];

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ar";
    utterance.rate = 0.72;
    speechSynthesis.speak(utterance);
  }

  function sequenceForStudy() {
    if (activeStudy === "forms") return letters[studyIndex].slice(4, 8);
    return letters.map(item => item[0]);
  }

  function playAll(section) {
    stopAudio(section);
    if (!("speechSynthesis" in window)) return;

    audioItems = sequenceForStudy();
    audioPosition = 0;
    audioPaused = false;

    section.querySelector("#wa-play-all").disabled = true;
    section.querySelector("#wa-pause-audio").disabled = false;
    section.querySelector("#wa-stop-audio").disabled = false;
    section.querySelector("#wa-pause-audio").textContent = tr("Pause","Pause");

    const speakNext = () => {
      if (audioPosition >= audioItems.length) {
        section.querySelector("#wa-audio-status").textContent =
          tr("Finished listening.","Écoute terminée.");
        stopAudio(section, false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(audioItems[audioPosition++]);
      utterance.lang = "ar";
      utterance.rate = 0.72;
      utterance.onend = speakNext;
      utterance.onerror = speakNext;
      speechSynthesis.speak(utterance);
    };

    section.querySelector("#wa-audio-status").textContent =
      tr("Playing in order…","Lecture dans l’ordre…");

    speakNext();
  }

  function stopAudio(section, cancel = true) {
    if ("speechSynthesis" in window && cancel) speechSynthesis.cancel();

    audioItems = [];
    audioPosition = 0;
    audioPaused = false;

    if (section) {
      const play = section.querySelector("#wa-play-all");
      const pause = section.querySelector("#wa-pause-audio");
      const stop = section.querySelector("#wa-stop-audio");

      if (play) play.disabled = false;
      if (pause) {
        pause.disabled = true;
        pause.textContent = tr("Pause","Pause");
      }
      if (stop) stop.disabled = true;
    }
  }

  /* ===================== WRITING AID ===================== */

  function renderTrace(section) {
    const item = letters[currentIndex];

    hasChecked = false;
    drawing = false;

    section.querySelector("#wa-letter-select").value = currentIndex;
    section.querySelector("#wa-main-letter").textContent = item[0];
    section.querySelector("#wa-letter-name").textContent = item[1] + " — " + item[2];
    section.querySelector("#wa-letter-sound").textContent =
      tr("Pronunciation guide: ","Guide de prononciation : ") + item[3];

    section.querySelector("#wa-form-heading").textContent =
      tr("Form ","Forme ") + (currentForm + 1) + " / 4 — " +
      formNames[currentForm][0] + " (" + formNames[currentForm][1] + ")";

    drawTarget();
    clearInk();
    drawDisplay();

    section.querySelector("#wa-score").textContent = "";
    section.querySelector("#wa-status").textContent =
      tr("Trace the letter, then check your handwriting.",
         "Tracez la lettre, puis vérifiez votre écriture.");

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
      x: (event.clientX - rect.left) * WIDTH / rect.width,
      y: (event.clientY - rect.top) * HEIGHT / rect.height
    };
  }

  function setupDrawing() {
    canvas.addEventListener("pointerdown", event => {
      if (hasChecked) return;

      drawing = true;
      lastPoint = pointFromEvent(event);

      try { canvas.setPointerCapture(event.pointerId); } catch (_) {}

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

  function dilate(mask, radius) {
    const result = new Uint8Array(mask.length);
    const offsets = [];

    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        if (x * x + y * y <= radius * radius) offsets.push([x, y]);
      }
    }

    for (let index = 0; index < mask.length; index++) {
      if (!mask[index]) continue;

      const x = index % WIDTH;
      const y = Math.floor(index / WIDTH);

      for (const offset of offsets) {
        const nx = x + offset[0];
        const ny = y + offset[1];

        if (nx >= 0 && nx < WIDTH && ny >= 0 && ny < HEIGHT) {
          result[ny * WIDTH + nx] = 1;
        }
      }
    }

    return result;
  }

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

          if (Math.abs(nx - x) > 1 || Math.abs(ny - y) > 1) continue;

          if (mask[next] && !visited[next]) {
            visited[next] = 1;
            stack.push(next);
          }
        }
      }

      if (pixels.length >= 18) components.push(pixels);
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
      return {score:0,partsPassed:0,partsTotal:0,missingParts:[]};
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
      : Math.round((2 * precision * recall / (precision + recall)) * 100);

    const components = getComponents(target);
    const missingParts = [];
    let partsPassed = 0;

    components.forEach((pixels, index) => {
      let matched = 0;

      for (const pixel of pixels) {
        if (studentNear[pixel]) matched++;
      }

      if (matched / pixels.length >= 0.45) {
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
        tr("Finish drawing before checking.","Terminez le tracé avant de vérifier.");
      return;
    }

    const target = getMask(targetCanvas);
    const student = getMask(inkCanvas);

    if (student.reduce((sum, value) => sum + value, 0) < 40) {
      section.querySelector("#wa-status").textContent =
        tr("No sufficient handwriting detected. Please trace the letter.",
           "Écriture insuffisante détectée. Veuillez tracer la lettre.");
      return;
    }

    const result = compareMasks(target, student);
    const score = result.score;

    section.querySelector("#wa-score").textContent =
      score + "% " + tr("similarity","de similarité") + " · " +
      result.partsPassed + "/" + result.partsTotal + " " +
      tr("parts traced","parties tracées");

    hasChecked = true;

    const everyPartPassed =
      result.partsTotal > 0 &&
      result.partsPassed === result.partsTotal;

    if (score >= PASS_SCORE && everyPartPassed) {
      completedForms.add(currentFormKey());

      if (currentForm < 3) {
        section.querySelector("#wa-status").textContent =
          tr("Excellent! Form passed. Moving to the next form…",
             "Excellent ! Forme réussie. Passage à la forme suivante…");

        currentForm++;
        saveProgress();
        updateNavigation(section);

        setTimeout(() => {
          if (document.getElementById(PANEL) === section) {
            renderTrace(section);
          }
        }, 700);

      } else {
        section.querySelector("#wa-status").textContent =
          tr("Excellent! All four forms of this letter are complete. You may now move to the next letter.",
             "Excellent ! Les quatre formes de cette lettre sont terminées. Vous pouvez maintenant passer à la lettre suivante.");

        saveProgress();
        updateNavigation(section);
      }

    } else {
      completedForms.delete(currentFormKey());

      let reason = "";

      if (!everyPartPassed) {
        reason = tr(
          " One or more separate parts or dots are missing or misplaced. Check every dot and try again.",
          " Une ou plusieurs parties séparées ou points sont absents ou mal placés. Vérifiez chaque point et réessayez."
        );
      } else if (score < PASS_SCORE) {
        reason = tr(
          " The overall shape needs more accurate tracing.",
          " La forme générale doit être tracée plus précisément."
        );
      }

      section.querySelector("#wa-status").textContent =
        tr(
          "Not passed. You need at least 80% similarity and every visible part must be traced.",
          "Pas encore réussi. Vous devez obtenir au moins 80 % de similarité et tracer chaque partie visible."
        ) + reason;

      saveProgress();
      updateNavigation(section);
    }
  }


  
function renderAchievements(section) {
  const list = section.querySelector("#wa-achievement-list");
  const summary = section.querySelector("#wa-achievement-summary");

  if (!list) return;

  const completedCount = completedForms.size;

  const masteredLetters = letters.filter((_, i) =>
    letterIsComplete(i)
  ).length;

  const achievements = [
    {
      name: "First Step",
      icon: "🌱",
      description: "Pass your first letter form.",
      unlocked: completedCount >= 1
    },
    {
      name: "First Letter",
      icon: "⭐",
      description: "Master all four forms of one letter.",
      unlocked: masteredLetters >= 1
    },
    {
      name: "Halfway Hero",
      icon: "🥈",
      description: "Master 14 Arabic letters.",
      unlocked: masteredLetters >= 14
    },
    {
      name: "Alphabet Master",
      icon: "🥇",
      description: "Master all 28 Arabic letters.",
      unlocked: masteredLetters >= 28
    },
    {
      name: "Writing Master",
      icon: "🏆",
      description: "Complete all 112 letter forms.",
      unlocked: completedCount >= 112
    }
  ];

  const unlockedCount = achievements.filter(
    item => item.unlocked
  ).length;

  const completionPercentage = Math.round(
    (completedCount / 112) * 100
  );

  if (summary) {
    const stats = [
      {
        label: "Achievements",
        value: `${unlockedCount} / 5`,
        icon: "🏆"
      },
      {
        label: "Letters Mastered",
        value: `${masteredLetters} / 28`,
        icon: "🔤"
      },
      {
        label: "Forms Completed",
        value: `${completedCount} / 112`,
        icon: "✍️"
      },
      {
        label: "Overall Progress",
        value: `${completionPercentage}%`,
        icon: "📊"
      }
    ];

    summary.innerHTML = stats.map(stat => `
      <div style="
        padding:12px;
        border-radius:10px;
        background:#14263b;
        border:1px solid #34465a;
        min-width:0;
      ">
        <div style="font-size:21px">${stat.icon}</div>
        <strong style="
          display:block;
          font-size:20px;
          color:#38d9c2;
          margin:5px 0;
        ">${stat.value}</strong>
        <div class="wa-muted" style="font-size:12px">
          ${stat.label}
        </div>
      </div>
    `).join("");
  }

  list.innerHTML = achievements.map(item => `
    <div style="
      display:flex;
      align-items:center;
      gap:12px;
      padding:11px;
      margin:8px 0;
      border-radius:10px;
      background:${item.unlocked ? "#123b38" : "#14263b"};
      border:1px solid ${item.unlocked ? "#38d9c2" : "#34465a"};
      opacity:${item.unlocked ? "1" : "0.65"};
    ">
      <span style="font-size:28px">${item.icon}</span>
      <div style="flex:1">
        <strong>${item.name}</strong>
        <div class="wa-muted">${item.description}</div>
      </div>
      <strong style="color:${item.unlocked ? "#38d9c2" : "#a9b8c9"}">
        ${item.unlocked ? "UNLOCKED ✓" : "LOCKED"}
      </strong>
    </div>
  `).join("");
}

    const list = section.querySelector("#wa-achievement-list");
    if (!list) return;

    const completedCount = completedForms.size;
    const masteredLetters = letters.filter((_, i) =>
      letterIsComplete(i)
    ).length;

    const achievements = [
      {
        name: "First Step",
        icon: "🌱",
        description: "Pass your first letter form.",
        unlocked: completedCount >= 1
      },
      {
        name: "First Letter",
        icon: "⭐",
        description: "Master all four forms of one letter.",
        unlocked: masteredLetters >= 1
      },
      {
        name: "Halfway Hero",
        icon: "🥈",
        description: "Master 14 Arabic letters.",
        unlocked: masteredLetters >= 14
      },
      {
        name: "Alphabet Master",
        icon: "🥇",
        description: "Master all 28 Arabic letters.",
        unlocked: masteredLetters >= 28
      },
      {
        name: "Writing Master",
        icon: "🏆",
        description: "Complete all 112 letter forms.",
        unlocked: completedCount >= 112
      }
    ];

    list.innerHTML = achievements.map(item => `
      <div style="
        display:flex;
        align-items:center;
        gap:12px;
        padding:11px;
        margin:8px 0;
        border-radius:10px;
        background:${item.unlocked ? "#123b38" : "#14263b"};
        border:1px solid ${item.unlocked ? "#38d9c2" : "#34465a"};
        opacity:${item.unlocked ? "1" : "0.65"};
      ">
        <span style="font-size:28px">${item.icon}</span>
        <div style="flex:1">
          <strong>${item.name}</strong>
          <div class="wa-muted">${item.description}</div>
        </div>
        <strong style="color:${item.unlocked ? "#38d9c2" : "#a9b8c9"}">
          ${item.unlocked ? "UNLOCKED ✓" : "LOCKED"}
        </strong>
      </div>
    `).join("");
  }


  function updateNavigation(section) {
    const formsPassed = completedForms.size;
    const totalForms = letters.length * 4;

    const whole = letters.filter((_, i) => letterIsComplete(i)).length;

    section.querySelector("#wa-progress-label").textContent =
      tr("Letters fully mastered: ","Lettres entièrement maîtrisées : ") +
      whole + " / 28 · " +
      tr("Forms passed: ","Formes réussies : ") +
      formsPassed + " / " + totalForms;

    section.querySelector("#wa-progress-fill").style.width =
      (formsPassed / totalForms * 100) + "%";

    section.querySelector("#wa-previous").disabled = currentIndex === 0;

    section.querySelector("#wa-next").disabled =
      !letterIsComplete(currentIndex) || currentIndex === 27;

    section.querySelector("#wa-letter-select").value = currentIndex;

    section.querySelector("#wa-help").textContent = tr(
      "Pass rule: all four forms must pass. Each form requires at least 80% visual similarity AND every separate visible part, including dots. This is a local visual template comparison, not trained handwriting AI.",
      "Règle : les quatre formes doivent être réussies. Chaque forme exige au moins 80 % de similarité visuelle ET le tracé de chaque partie visible, y compris les points. Il s’agit d’une comparaison visuelle locale, pas d’une IA entraînée."
    );
    renderAchievements(section);
  }

  function checkLesson() {
    const week = activeWeekNumber();
    const existing = document.getElementById(PANEL);

    if (week >= 0 && week <= 3) {
      if (!existing) makePanel();

      const section = document.getElementById(PANEL);
      if (section) syncProgressContext();

    } else if (existing) {
      stopAudio(existing);
      existing.remove();

      canvas = null;
      ctx = null;
      inkCanvas = null;
      targetCanvas = null;
      targetCtx = null;
      progressContextKey = null;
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
      if (element) element.addEventListener("change", checkLesson);
    });

    // Detect login/logout changes made by the main education page.
    const studentStatus = document.getElementById("studentStatus");

    if (studentStatus) {
      const authObserver = new MutationObserver(() => {
        syncProgressContext();
      });

      authObserver.observe(studentStatus, {
        childList:true,
        subtree:true,
        characterData:true,
        attributes:true
      });
    }

    // Also check periodically in case the authentication status changes
    // without changing the visible student status element.
    setInterval(() => {
      if (document.getElementById(PANEL)) syncProgressContext();
    }, 1500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

})();
