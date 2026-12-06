
/* =========================================================
   STREZLESS EDUCATION — AUDIO LEARNING ASSISTANT
   Version 1.0
   Free browser-based speech using built-in device voices.
   Supports Arabic, English and French.
========================================================= */

(function () {
  "use strict";

  if (window.__strezlessAudioLoaded) return;
  window.__strezlessAudioLoaded = true;

  const synth = window.speechSynthesis;

  let selectedLanguage = "en";
  let selectedRate = 0.85;
  let currentUtterance = null;

  const translations = {
    en: {
      title: "STREZLESS Audio Learning Assistant",
      description: "Listen to your lesson and learn through audio.",
      explanation: "Listen to lesson explanations",
      arabic: "Listen to Arabic example",
      repeat: "Repeat",
      pause: "Pause",
      resume: "Resume",
      stop: "Stop",
      language: "Explanation language",
      speed: "Speaking speed",
      ready: "Audio assistant is ready.",
      unavailable: "Audio is not supported by this browser.",
      noText: "There is no lesson text available to read.",
      voices: "If a voice is unavailable, check your device's text-to-speech settings."
    },
    fr: {
      title: "Assistant audio STREZLESS",
      description: "Écoutez votre leçon et apprenez grâce à l'audio.",
      explanation: "Écouter les explications",
      arabic: "Écouter l'exemple arabe",
      repeat: "Répéter",
      pause: "Pause",
      resume: "Reprendre",
      stop: "Arrêter",
      language: "Langue des explications",
      speed: "Vitesse de lecture",
      ready: "L'assistant audio est prêt.",
      unavailable: "La lecture audio n'est pas prise en charge par ce navigateur.",
      noText: "Aucun texte de leçon n'est disponible.",
      voices: "Si une voix n'est pas disponible, vérifiez les paramètres de synthèse vocale de votre appareil."
    },
    ar: {
      title: "مُسَاعِدُ سْتْرِزْلِسْ لِلتَّعَلُّمِ الصَّوْتِيِّ",
      description: "اِسْتَمِعْ إِلَى دَرْسِكَ وَتَعَلَّمْ بِالصَّوْتِ.",
      explanation: "اِسْتَمِعْ إِلَى شَرْحِ الدَّرْسِ",
      arabic: "اِسْتَمِعْ إِلَى الْمِثَالِ الْعَرَبِيِّ",
      repeat: "أَعِدِ التَّشْغِيلَ",
      pause: "إِيقَافٌ مُؤَقَّتٌ",
      resume: "مُتَابَعَةٌ",
      stop: "إِيقَافٌ",
      language: "لُغَةُ الشَّرْحِ",
      speed: "سُرْعَةُ الْقِرَاءَةِ",
      ready: "مُسَاعِدُ الصَّوْتِ جَاهِزٌ.",
      unavailable: "الْمُتَصَفِّحُ لَا يَدْعَمُ الْقِرَاءَةَ الصَّوْتِيَّةَ.",
      noText: "لَا يُوجَدُ نَصٌّ مُتَاحٌ لِلْقِرَاءَةِ.",
      voices: "إِذَا لَمْ تَتَوَفَّرْ صَوْتِيَّةٌ، فَتَحَقَّقْ مِنْ إِعْدَادَاتِ الصَّوْتِ فِي جِهَازِكَ."
    }
  };

  function getVoice(language) {
    const voices = synth.getVoices();

    const prefixes = {
      en: ["en"],
      fr: ["fr"],
      ar: ["ar"]
    };

    const matches = voices.filter(voice =>
      prefixes[language].some(prefix =>
        voice.lang.toLowerCase().startsWith(prefix)
      )
    );

    if (!matches.length) return null;

    if (language === "en") {
      return matches.find(v => v.lang.toLowerCase() === "en-gb") ||
        matches.find(v => v.lang.toLowerCase() === "en-us") ||
        matches[0];
    }

    if (language === "fr") {
      return matches.find(v => v.lang.toLowerCase() === "fr-fr") ||
        matches[0];
    }

    return matches.find(v => v.lang.toLowerCase() === "ar-sa") ||
      matches.find(v => v.lang.toLowerCase() === "ar") ||
      matches[0];
  }

  function speak(text, language) {
    if (!synth) {
      updateStatus(translations[selectedLanguage].unavailable);
      return;
    }

    const cleanText = String(text || "").trim();

    if (!cleanText) {
      updateStatus(translations[selectedLanguage].noText);
      return;
    }

    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voice = getVoice(language);

    utterance.lang = {
      en: "en-GB",
      fr: "fr-FR",
      ar: "ar-SA"
    }[language];

    if (voice) utterance.voice = voice;

    utterance.rate = selectedRate;
    utterance.pitch = 1;
    utterance.volume = 1;

    currentUtterance = utterance;

    utterance.onstart = () => {
      updateStatus("Playing audio...");
    };

    utterance.onend = () => {
      updateStatus(translations[selectedLanguage].ready);
    };

    utterance.onerror = () => {
      updateStatus(
        "Audio could not play. Check whether your device has this language voice installed."
      );
    };

    synth.speak(utterance);
  }

  function updateStatus(message) {
    const status = document.getElementById("strezlessAudioStatus");
    if (status) status.textContent = message;
  }

  function getLessonParagraphs() {
    const container = document.getElementById("lessonContent");
    if (!container) return [];

    return Array.from(container.querySelectorAll("p"))
      .filter(p => !p.closest("#strezlessAudioPanel"));
  }

  function readExplanations() {
    const paragraphs = getLessonParagraphs();

    const text = paragraphs
      .filter(p => !p.classList.contains("arabic-example"))
      .map(p => p.innerText)
      .join(". ");

    speak(text, selectedLanguage);
  }

  function readArabicExample() {
    const paragraphs = getLessonParagraphs();

    const arabic = paragraphs
      .filter(p =>
        p.classList.contains("arabic-example") ||
        p.lang === "ar"
      )
      .map(p => p.innerText)
      .join(". ");

    speak(arabic, "ar");
  }

  function createButton(label, callback) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.style.cssText = `
      background:#38d9c2;
      color:#07111f;
      border:0;
      border-radius:9px;
      padding:12px 15px;
      font-weight:700;
      cursor:pointer;
      min-height:44px;
    `;
    button.addEventListener("click", callback);
    return button;
  }

  function renderAudioAssistant() {
    const lessonContent = document.getElementById("lessonContent");
    if (!lessonContent) return;

    let panel = document.getElementById("strezlessAudioPanel");

    if (panel) panel.remove();

    const t = translations[selectedLanguage];

    panel = document.createElement("section");
    panel.id = "strezlessAudioPanel";
    panel.style.cssText = `
      margin-top:24px;
      padding:18px;
      background:#102235;
      border:1px solid #285064;
      border-radius:14px;
      color:#ffffff;
    `;

    const heading = document.createElement("h3");
    heading.textContent = t.title;
    heading.style.marginTop = "0";

    const description = document.createElement("p");
    description.textContent = t.description;

    const languageLabel = document.createElement("label");
    languageLabel.textContent = t.language;
    languageLabel.style.display = "block";
    languageLabel.style.marginTop = "14px";

    const languageSelect = document.createElement("select");
    languageSelect.id = "strezlessAudioLanguage";
    languageSelect.style.cssText = `
      display:block;
      width:100%;
      padding:12px;
      margin-top:7px;
      border-radius:8px;
      background:#07111f;
      color:white;
      border:1px solid #527083;
    `;

    [
      ["en", "English"],
      ["fr", "Français"],
      ["ar", "العَرَبِيَّةُ"]
    ].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = value === selectedLanguage;
      languageSelect.appendChild(option);
    });

    languageSelect.addEventListener("change", () => {
      selectedLanguage = languageSelect.value;
      renderAudioAssistant();
    });

    const speedLabel = document.createElement("label");
    speedLabel.textContent = t.speed;
    speedLabel.style.display = "block";
    speedLabel.style.marginTop = "14px";

    const speedSelect = document.createElement("select");
    speedSelect.style.cssText = languageSelect.style.cssText;

    [
      ["0.65", "Very slow"],
      ["0.85", "Slow"],
      ["1", "Normal"],
      ["1.15", "Fast"]
    ].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = Number(value) === selectedRate;
      speedSelect.appendChild(option);
    });

    speedSelect.addEventListener("change", () => {
      selectedRate = Number(speedSelect.value);
    });

    const buttons = document.createElement("div");
    buttons.style.cssText = `
      display:flex;
      flex-wrap:wrap;
      gap:9px;
      margin-top:16px;
    `;

    buttons.appendChild(
      createButton(t.explanation, readExplanations)
    );

    buttons.appendChild(
      createButton(t.arabic, readArabicExample)
    );

    buttons.appendChild(
      createButton(t.pause, () => {
        if (synth && synth.speaking) synth.pause();
        updateStatus("Audio paused.");
      })
    );

    buttons.appendChild(
      createButton(t.resume, () => {
        if (synth && synth.paused) synth.resume();
      })
    );

    buttons.appendChild(
      createButton(t.stop, () => {
        if (synth) synth.cancel();
        updateStatus("Audio stopped.");
      })
    );

    const status = document.createElement("p");
    status.id = "strezlessAudioStatus";
    status.setAttribute("role", "status");
    status.style.cssText = `
      margin:16px 0 0;
      color:#9deee0;
      font-size:14px;
    `;
    status.textContent = t.ready;

    const note = document.createElement("p");
    note.textContent = t.voices;
    note.style.cssText = `
      margin-bottom:0;
      font-size:12px;
      color:#b7c9d8;
    `;

    panel.append(
      heading,
      description,
      languageLabel,
      languageSelect,
      speedLabel,
      speedSelect,
      buttons,
      status,
      note
    );

    lessonContent.appendChild(panel);
  }

  function install() {
    if (!document.getElementById("lessonContent")) return;

    const originalRenderLesson = window.renderLesson;

    if (typeof originalRenderLesson === "function" &&
        !originalRenderLesson.__audioWrapped) {
      const wrappedRenderLesson = function () {
        originalRenderLesson.apply(this, arguments);
        renderAudioAssistant();
      };

      wrappedRenderLesson.__audioWrapped = true;
      window.renderLesson = wrappedRenderLesson;
    }

    renderAudioAssistant();

    if (synth && synth.onvoiceschanged !== undefined) {
      synth.onvoiceschanged = () => {
        // Refresh voice availability when the browser loads its voices.
      };
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", install);
  } else {
    install();
  }

  window.strezlessAudio = {
    speak,
    stop: () => synth && synth.cancel(),
    readExplanations,
    readArabicExample
  };
})();
