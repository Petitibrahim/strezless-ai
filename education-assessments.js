
(function () {
  "use strict";

  if (window.__strezlessAssessmentsLoaded) return;
  window.__strezlessAssessmentsLoaded = true;

  const TABLE = "education_assessment_attempts";
  const passedWeeks = new Set();

  const questions = {
    1: [
      {
        en: "Which letter begins the traditional Arabic alphabet order?",
        fr: "Quelle lettre commence l'ordre traditionnel de l'alphabet arabe ?",
        options: ["ا", "ب", "ت", "ث"],
        correct: 0
      },
      {
        en: "Which letter comes immediately after ب?",
        fr: "Quelle lettre vient immédiatement après ب ?",
        options: ["ث", "ت", "ج", "ا"],
        correct: 1
      },
      {
        en: "Which letter has three dots above it?",
        fr: "Quelle lettre porte trois points au-dessus ?",
        options: ["ب", "ت", "ث", "ن"],
        correct: 2
      },
      {
        en: "Which letter has one dot above it?",
        fr: "Quelle lettre porte un point au-dessus ?",
        options: ["ب", "خ", "ت", "ج"],
        correct: 1
      },
      {
        en: "Which letter has one dot below it?",
        fr: "Quelle lettre porte un point en dessous ?",
        options: ["ب", "ت", "ث", "ن"],
        correct: 0
      },
      {
        en: "Which letter has two dots above it?",
        fr: "Quelle lettre porte deux points au-dessus ?",
        options: ["ن", "ت", "ب", "خ"],
        correct: 1
      },
      {
        en: "Which letter has no dots?",
        fr: "Quelle lettre ne porte aucun point ?",
        options: ["ب", "ج", "د", "ن"],
        correct: 2
      },
      {
        en: "Which letter comes after ج?",
        fr: "Quelle lettre vient après ج ?",
        options: ["ح", "خ", "د", "ث"],
        correct: 0
      },
      {
        en: "Which letter is at the end of the traditional Arabic alphabet order?",
        fr: "Quelle lettre termine l'ordre traditionnel de l'alphabet arabe ?",
        options: ["و", "ه", "ي", "ن"],
        correct: 2
      },
      {
        en: "How many letters are traditionally counted in the Arabic alphabet?",
        fr: "Combien de lettres compte traditionnellement l'alphabet arabe ?",
        options: ["26", "27", "28", "29"],
        correct: 2
      }
    ],

    2: [
      {
        en: "Which is the isolated form of ب?",
        fr: "Quelle est la forme isolée de ب ?",
        options: ["ب", "بـ", "ـبـ", "ـب"],
        correct: 0
      },
      {
        en: "Which is the initial form of ب?",
        fr: "Quelle est la forme initiale de ب ?",
        options: ["ـب", "بـ", "ـبـ", "ب"],
        correct: 1
      },
      {
        en: "Which is the medial form of ب?",
        fr: "Quelle est la forme médiane de ب ?",
        options: ["ب", "بـ", "ـبـ", "ـب"],
        correct: 2
      },
      {
        en: "Which is the final connected form of ب?",
        fr: "Quelle est la forme finale attachée de ب ?",
        options: ["ـب", "بـ", "ـبـ", "ب"],
        correct: 0
      },
      {
        en: "Which group contains letters that do not connect to the following letter?",
        fr: "Quel groupe contient des lettres qui ne se lient pas à la lettre suivante ?",
        options: [
          "ب ت ث ج",
          "ا د ذ ر ز و",
          "س ش ص ض",
          "ف ق ك ل"
        ],
        correct: 1
      },
      {
        en: "Does د connect to the following letter?",
        fr: "La lettre د se lie-t-elle à la lettre suivante ?",
        options: [
          "Yes, always",
          "No",
          "Only at the beginning",
          "Only in the middle"
        ],
        correct: 1
      },
      {
        en: "What is the connected combination of ب followed by ا?",
        fr: "Quelle est la combinaison attachée de ب suivie de ا ?",
        options: ["با", "اب", "بب", "تا"],
        correct: 0
      },
      {
        en: "In which direction is Arabic normally written?",
        fr: "Dans quelle direction l'arabe s'écrit-il normalement ?",
        options: [
          "Left to right",
          "Right to left",
          "Top to bottom",
          "Bottom to top"
        ],
        correct: 1
      },
      {
        en: "Why can an Arabic letter have different shapes?",
        fr: "Pourquoi une lettre arabe peut-elle avoir différentes formes ?",
        options: [
          "Because of its position in a word",
          "Because the language changes direction",
          "Because every word has a different alphabet",
          "Because letters have no fixed forms"
        ],
        correct: 0
      },
      {
        en: "Which letter does not connect to the following letter?",
        fr: "Quelle lettre ne se lie pas à la lettre suivante ?",
        options: ["ب", "م", "ر", "س"],
        correct: 2
      }
    ],

    3: [
      {
        en: "What short vowel sound does Fatha represent?",
        fr: "Quel son de voyelle brève représente la Fatha ?",
        options: ["/a/", "/i/", "/u/", "/n/"],
        correct: 0
      },
      {
        en: "What short vowel sound does Kasra represent?",
        fr: "Quel son de voyelle brève représente la Kasra ?",
        options: ["/u/", "/a/", "/i/", "/n/"],
        correct: 2
      },
      {
        en: "What short vowel sound does Damma represent?",
        fr: "Quel son de voyelle brève représente la Damma ?",
        options: ["/i/", "/u/", "/a/", "/s/"],
        correct: 1
      },
      {
        en: "Where is Fatha normally written?",
        fr: "Où écrit-on normalement la Fatha ?",
        options: [
          "Below the letter",
          "Above the letter",
          "Before the word",
          "After the word"
        ],
        correct: 1
      },
      {
        en: "Where is Kasra normally written?",
        fr: "Où écrit-on normalement la Kasra ?",
        options: [
          "Below the letter",
          "Above the letter",
          "Above the next word",
          "At the end of a sentence"
        ],
        correct: 0
      },
      {
        en: "Where is Damma normally written?",
        fr: "Où écrit-on normalement la Damma ?",
        options: [
          "Below the letter",
          "Above the letter",
          "Inside the letter",
          "Before the letter"
        ],
        correct: 1
      },
      {
        en: "How is بَ pronounced?",
        fr: "Comment prononce-t-on بَ ?",
        options: ["bi", "bu", "ba", "ban"],
        correct: 2
      },
      {
        en: "How is بِ pronounced?",
        fr: "Comment prononce-t-on بِ ?",
        options: ["ba", "bi", "bu", "ban"],
        correct: 1
      },
      {
        en: "How is بُ pronounced?",
        fr: "Comment prononce-t-on بُ ?",
        options: ["bu", "ba", "bi", "bin"],
        correct: 0
      },
      {
        en: "What is the main purpose of short vowel marks?",
        fr: "Quel est le rôle principal des voyelles brèves ?",
        options: [
          "To show short vowel sounds",
          "To change Arabic into English",
          "To separate every letter",
          "To indicate a question"
        ],
        correct: 0
      }
    ],

    4: [
      {
        en: "What does Sukoon indicate?",
        fr: "Qu'indique le Sukoon ?",
        options: [
          "A long vowel",
          "No vowel after the consonant",
          "A doubled consonant",
          "A question"
        ],
        correct: 1
      },
      {
        en: "What does Shaddah indicate?",
        fr: "Qu'indique la Shaddah ?",
        options: [
          "A doubled consonant",
          "A silent letter only",
          "A long vowel",
          "A pause between words"
        ],
        correct: 0
      },
      {
        en: "What sound does Tanween Fath (ً) generally add?",
        fr: "Quel son le Tanween Fath (ً) ajoute-t-il généralement ?",
        options: ["an", "in", "un", "aa"],
        correct: 0
      },
      {
        en: "What sound does Tanween Kasr (ٍ) generally add?",
        fr: "Quel son le Tanween Kasr (ٍ) ajoute-t-il généralement ?",
        options: ["un", "an", "in", "uu"],
        correct: 2
      },
      {
        en: "What sound does Tanween Damm (ٌ) generally add?",
        fr: "Quel son le Tanween Damm (ٌ) ajoute-t-il généralement ?",
        options: ["in", "un", "an", "ii"],
        correct: 1
      },
      {
        en: "Which symbol represents Sukoon?",
        fr: "Quel signe représente le Sukoon ?",
        options: ["َ", "ِ", "ْ", "ّ"],
        correct: 2
      },
      {
        en: "Which symbol represents Shaddah?",
        fr: "Quel signe représente la Shaddah ?",
        options: ["ّ", "ْ", "ً", "ِ"],
        correct: 0
      },
      {
        en: "What does Tanween add to the end of a word?",
        fr: "Qu'ajoute le Tanween à la fin d'un mot ?",
        options: [
          "A nasal n sound",
          "A long aa sound",
          "A question sound",
          "A silent pause"
        ],
        correct: 0
      },
      {
        en: "In مُدَرِّسٌ, which letter carries Shaddah?",
        fr: "Dans مُدَرِّسٌ, quelle lettre porte la Shaddah ?",
        options: ["م", "د", "ر", "س"],
        correct: 2
      },
      {
        en: "What is the best way to learn these reading marks?",
        fr: "Quelle est la meilleure façon d'apprendre ces signes de lecture ?",
        options: [
          "Memorise their names only",
          "Practise reading fully marked words",
          "Ignore the marks",
          "Read without looking at the letters"
        ],
        correct: 1
      }
    ]
  };

  function language() {
    return typeof getLanguage === "function" ? getLanguage() : "en";
  }

  function isAssessmentWeek() {
    return activePathway === "msa" && activeWeek >= 0 && activeWeek < 4;
  }

  function isUnlocked(index) {
    if (activePathway !== "msa" || index === 0) return true;

    const required = Math.min(index, 4);

    for (let i = 1; i <= required; i++) {
      if (!passedWeeks.has(i)) return false;
    }

    return true;
  }

  function refreshLocks() {
    if (activePathway !== "msa") return;

    document.querySelectorAll(".week-button").forEach(button => {
      const index = Number(button.dataset.index);
      const locked = !isUnlocked(index);

      button.disabled = locked;
      button.classList.toggle("locked", locked);
      button.classList.toggle(
        "done",
        index < 4
          ? passedWeeks.has(index + 1)
          : completedLessons.has(getProgressId("msa", index))
      );

      button.title = locked
        ? "Pass the previous weekly exam with 100% to unlock this week."
        : "";
    });

    Array.from(weekSelect.options).forEach(option => {
      option.disabled = !isUnlocked(Number(option.value));
    });

    const completeButton = document.getElementById("completeWeek");

    if (isAssessmentWeek()) {
      completeButton.hidden = true;
    } else {
      completeButton.hidden = false;
    }
  }

  function renderAssessment() {
    if (!isAssessmentWeek()) return;

    const lang = language();
    const bank = questions[activeWeek + 1];

    document.getElementById("quizHeading").textContent =
      lang === "fr"
        ? "Examen de maîtrise — 10 questions"
        : "Mastery examination — 10 questions";

    document.getElementById("quizQuestion").textContent =
      lang === "fr"
        ? "Répondez correctement aux 10 questions pour obtenir 100 % et débloquer la semaine suivante."
        : "Answer all 10 questions correctly to earn 100% and unlock the next week.";

    const container = document.getElementById("quizOptions");
    container.replaceChildren();

    bank.forEach((question, index) => {
      const group = document.createElement("div");
      group.style.margin = "18px 0";
      group.style.padding = "12px";
      group.style.border = "1px solid rgba(255,255,255,.12)";
      group.style.borderRadius = "8px";

      const heading = document.createElement("strong");
      heading.textContent =
        (index + 1) + ". " + (lang === "fr" ? question.fr : question.en);

      group.appendChild(heading);

      question.options.forEach((option, optionIndex) => {
        const label = document.createElement("label");
        const input = document.createElement("input");

        input.type = "radio";
        input.name = "msaExamQuestion" + index;
        input.value = String(optionIndex);

        label.appendChild(input);
        label.appendChild(document.createTextNode(" " + option));
        group.appendChild(label);
      });

      container.appendChild(group);
    });

    const checkButton = document.getElementById("checkQuiz");
    checkButton.textContent =
      lang === "fr" ? "Soumettre l'examen" : "Submit examination";

    document.getElementById("quizMessage").textContent = "";
  }

  async function loadAssessmentPasses() {
    if (!supabaseClient || !currentUser) {
      passedWeeks.clear();
      return;
    }

    const { data, error } = await supabaseClient
      .from(TABLE)
      .select("course_id,passed")
      .eq("user_id", currentUser.id)
      .eq("passed", true);

    if (error) {
      console.error("Assessment history could not be loaded:", error.message);
      return;
    }

    passedWeeks.clear();

    (data || []).forEach(row => {
      const match = /^msa-week-0([1-4])$/.exec(row.course_id || "");

      if (match && row.passed === true) {
        passedWeeks.add(Number(match[1]));
      }
    });

    if (activePathway === "msa" && !isUnlocked(activeWeek)) {
      activeWeek = 0;
    }

    renderWeekSelectors();
    renderLesson();
  }

  async function submitAssessment() {
    const bank = questions[activeWeek + 1];
    const message = document.getElementById("quizMessage");
    const button = document.getElementById("checkQuiz");

    let score = 0;
    let unanswered = false;

    bank.forEach((question, index) => {
      const selected = document.querySelector(
        'input[name="msaExamQuestion' + index + '"]:checked'
      );

      if (!selected) {
        unanswered = true;
        return;
      }

      if (Number(selected.value) === question.correct) {
        score++;
      }
    });

    if (unanswered) {
      message.textContent =
        language() === "fr"
          ? "Répondez à toutes les questions avant de soumettre."
          : "Please answer all 10 questions before submitting.";
      return;
    }

    if (!currentUser || !supabaseClient) {
      message.textContent =
        language() === "fr"
          ? "Votre résultat est de " + score + "/10. Connectez-vous pour enregistrer votre résultat et débloquer la suite."
          : "Your score is " + score + "/10. Sign in to save your result and unlock the next week.";
      return;
    }

    button.disabled = true;
    message.textContent =
      language() === "fr" ? "Enregistrement du résultat..." : "Saving your result...";

    const passed = score === bank.length;

    try {
      const { error } = await supabaseClient
        .from(TABLE)
        .insert({
          user_id: currentUser.id,
          course_id: getProgressId("msa", activeWeek),
          score: score,
          total_questions: bank.length,
          passed: passed
        });

      if (error) throw error;

      if (passed) {
        passedWeeks.add(activeWeek + 1);

        await saveWeekProgress();

        message.textContent =
          language() === "fr"
            ? "Excellent ! 100 %. Examen réussi. La semaine suivante est débloquée."
            : "Excellent! 100%. Exam passed. The next week is now unlocked.";
      } else {
        message.textContent =
          language() === "fr"
            ? "Résultat : " + score + "/10. Il faut 10/10 pour réussir. Vous pouvez réessayer sans limite."
            : "Score: " + score + "/10. You need 10/10 to pass. You may retake the exam without limit.";
      }

      refreshLocks();
    } catch (error) {
      console.error("Assessment save failed:", error);
      message.textContent =
        language() === "fr"
          ? "Impossible d'enregistrer votre examen. Vérifiez votre connexion et réessayez."
          : "Your exam could not be saved. Check your connection and try again.";
    } finally {
      button.disabled = false;
    }
  }

  const originalRenderLesson = renderLesson;

  renderLesson = function () {
    originalRenderLesson();
    renderAssessment();
    refreshLocks();
  };

  const originalLoadProgress = loadProgress;

  loadProgress = async function () {
    await originalLoadProgress();
    await loadAssessmentPasses();
  };

  document.getElementById("checkQuiz").addEventListener("click", function (event) {
    if (!isAssessmentWeek()) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    submitAssessment();
  }, true);

  document.getElementById("completeWeek").addEventListener("click", function (event) {
    if (!isAssessmentWeek()) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    document.getElementById("lessonMessage").textContent =
      language() === "fr"
        ? "Réussissez d'abord l'examen avec 100 %."
        : "Pass the mastery examination with 100% first.";
  }, true);

  document.getElementById("nextWeek").addEventListener("click", function (event) {
    if (activePathway !== "msa") return;

    const nextIndex = activeWeek + 1;

    if (nextIndex < 24 && !isUnlocked(nextIndex)) {
      event.preventDefault();
      event.stopImmediatePropagation();

      document.getElementById("lessonMessage").textContent =
        language() === "fr"
          ? "Réussissez l'examen de la semaine précédente avec 100 % pour continuer."
          : "Pass the previous week's exam with 100% to continue.";
    }
  }, true);

  weekSelect.addEventListener("change", function (event) {
    if (activePathway !== "msa") return;

    const requested = Number(weekSelect.value);

    if (!isUnlocked(requested)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      weekSelect.value = String(activeWeek);

      document.getElementById("lessonMessage").textContent =
        language() === "fr"
          ? "Cette semaine est verrouillée. Réussissez d'abord les examens précédents."
          : "This week is locked. Pass the earlier examinations first.";
    }
  }, true);

  weekList.addEventListener("click", function (event) {
    if (activePathway !== "msa") return;

    const button = event.target.closest(".week-button");
    if (!button) return;

    const requested = Number(button.dataset.index);

    if (!isUnlocked(requested)) {
      event.preventDefault();
      event.stopImmediatePropagation();

      document.getElementById("lessonMessage").textContent =
        language() === "fr"
          ? "Cette semaine est verrouillée. Obtenez 100 % à l'examen précédent."
          : "This week is locked. Earn 100% on the previous exam first.";
    }
  }, true);

  if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        passedWeeks.clear();

        if (activePathway === "msa" && activeWeek > 0) {
          activeWeek = 0;
          renderWeekSelectors();
          renderLesson();
        }
      }
    });
  }

  renderLesson();

  if (currentUser) {
    loadAssessmentPasses();
  }
})();
