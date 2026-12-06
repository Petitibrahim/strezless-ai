
/* =========================================================
   STREZLESS EDUCATION — EXAM QUESTION AUDIO
   Adds audio buttons to every exam question and answer.
   Uses the existing education-audio.js speech engine.
========================================================= */

(function () {
  "use strict";

  if (window.__strezlessExamAudioLoaded) return;
  window.__strezlessExamAudioLoaded = true;

  const ARABIC_PATTERN = /[\u0600-\u06FF]/;

  function getLanguage() {
    const audioLanguage = document.getElementById(
      "strezlessAudioLanguage"
    );

    if (audioLanguage && audioLanguage.value) {
      return audioLanguage.value;
    }

    const pageLanguage = document.getElementById("languageSelect");

    if (pageLanguage && pageLanguage.value === "fr") {
      return "fr";
    }

    return "en";
  }

  function detectLanguage(text) {
    return ARABIC_PATTERN.test(text) ? "ar" : getLanguage();
  }

  function speak(text) {
    const cleanText = String(text || "").trim();

    if (!cleanText) return;

    if (
      !window.strezlessAudio ||
      typeof window.strezlessAudio.speak !== "function"
    ) {
      console.warn("STREZLESS audio assistant is not ready.");
      return;
    }

    window.strezlessAudio.speak(
      cleanText,
      detectLanguage(cleanText)
    );
  }

  function createAudioButton(text) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "strezlessExamAudioButton";
    button.textContent = "🔊 Listen";
    button.setAttribute("aria-label", "Listen to this text");
    button.title = "Listen to this text";

    button.style.cssText = `
      display:inline-flex;
      align-items:center;
      justify-content:center;
      gap:5px;
      margin:5px 4px;
      padding:7px 11px;
      min-height:36px;
      border:1px solid #38d9c2;
      border-radius:8px;
      background:#102b38;
      color:#9deee0;
      font-size:13px;
      font-weight:700;
      cursor:pointer;
      white-space:nowrap;
    `;

    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      speak(text);
    });

    return button;
  }

  function addQuestionAudio(element) {
    if (!element || element.dataset.audioAdded === "true") {
      return;
    }

    const text = element.textContent.trim();

    if (!text) return;

    element.dataset.audioAdded = "true";

    element.style.display = "flex";
    element.style.alignItems = "center";
    element.style.flexWrap = "wrap";
    element.style.gap = "6px";

    element.appendChild(createAudioButton(text));
  }

  function addAnswerAudio(label) {
    if (!label || label.dataset.audioAdded === "true") {
      return;
    }

    const text = label.textContent.trim();

    if (!text) return;

    label.dataset.audioAdded = "true";

    const row = document.createElement("div");

    row.style.cssText = `
      display:flex;
      align-items:center;
      justify-content:space-between;
      flex-wrap:wrap;
      gap:7px;
      margin:8px 0;
      width:100%;
    `;

    label.parentNode.insertBefore(row, label);
    row.appendChild(label);

    label.style.cssText += `
      flex:1;
      min-width:180px;
      margin:5px 0;
      overflow-wrap:anywhere;
    `;

    row.appendChild(createAudioButton(text));
  }

  function processExam() {
    const quizOptions = document.getElementById("quizOptions");

    if (quizOptions) {
      Array.from(quizOptions.children).forEach(group => {
        const question = group.querySelector(":scope > p");

        if (question) {
          addQuestionAudio(question);
        }

        group.querySelectorAll("label").forEach(addAnswerAudio);
      });
    }

    const review = document.getElementById(
      "strezlessExamReview"
    );

    if (review) {
      review.querySelectorAll("p").forEach(addQuestionAudio);
    }
  }

  function start() {
    const quiz = document.querySelector(".quiz");

    if (!quiz) return;

    processExam();

    const observer = new MutationObserver(function () {
      processExam();
    });

    observer.observe(quiz, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

})();
