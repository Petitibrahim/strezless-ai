
(function () {
  "use strict";

  if (window.__strezlessAssessmentsLoaded) return;
  window.__strezlessAssessmentsLoaded = true;

  const TABLE = "education_assessment_attempts";
  const passedWeeks = new Set();
  let submitted = false;

  const $ = id => document.getElementById(id);

  function language() {
    return typeof getLanguage === "function" ? getLanguage() : "en";
  }

  function french() {
    return language() === "fr";
  }

  function courseWeeks() {
    return activePathway === "msa" ? msaWeeks : quranWeeks;
  }

  function courseId(index) {
    return getProgressId(activePathway, index);
  }

  function isUnlocked(index) {
    if (index === 0) return true;

    for (let i = 0; i < index; i++) {
      if (!passedWeeks.has(getProgressId(activePathway, i))) {
        return false;
      }
    }

    return true;
  }

  function isExamWeek() {
    return activeWeek >= 0 && activeWeek < 24;
  }

  /*
   * Build curriculum-linked questions from the actual
   * weekly objectives, study content, practice and examples.
   * Each week receives ten questions.
   */
  function buildQuestions() {
    const weeks = courseWeeks();
    const current = weeks[activeWeek];
    const otherWeeks = weeks.filter((_, i) => i !== activeWeek);

    const fields = [
      {
        correct: current[1],
        distractor: row => row[1],
        en: "What is the main learning objective for this week?",
        fr: "Quel est l'objectif principal de cette semaine ?",
        explanation: "This is the stated learning objective for this week."
      },
      {
        correct: current[0],
        distractor: row => row[0],
        en: "Which topic is being studied this week?",
        fr: "Quel sujet est étudié cette semaine ?",
        explanation: "This is the title and central topic of the current week."
      },
      {
        correct: current[2],
        distractor: row => row[2],
        en: "Which study content belongs to this week's lesson?",
        fr: "Quel contenu appartient à la leçon de cette semaine ?",
        explanation: "This is the study content specified for this week."
      },
      {
        correct: current[3],
        distractor: row => row[3],
        en: "Which practice activity is assigned for this week?",
        fr: "Quel exercice est prévu pour cette semaine ?",
        explanation: "This is the practice activity assigned in the curriculum."
      },
      {
        correct: current[4],
        distractor: row => row[4],
        en: "Which Arabic example appears in this week's lesson?",
        fr: "Quel exemple arabe apparaît dans cette leçon ?",
        explanation: "This Arabic example is included in the current week's lesson."
      }
    ];

    const questionStyles = [
      [0, "Choose the correct weekly objective:", "Choisissez le bon objectif hebdomadaire :"],
      [1, "Identify this week's main topic:", "Identifiez le sujet principal de cette semaine :"],
      [2, "Select the material taught in this lesson:", "Sélectionnez le contenu enseigné dans cette leçon :"],
      [3, "Choose the correct weekly practice:", "Choisissez le bon exercice hebdomadaire :"],
      [4, "Recognise the Arabic example from this lesson:", "Reconnaissez l'exemple arabe de cette leçon :"],
      [0, "What should a student understand by the end of this week?", "Que doit comprendre l'étudiant à la fin de cette semaine ?"],
      [1, "Which subject should the student focus on now?", "Sur quel sujet l'étudiant doit-il se concentrer maintenant ?"],
      [2, "Which explanation matches the current week's study material?", "Quelle explication correspond au contenu de cette semaine ?"],
      [3, "Which activity helps practise this week's learning?", "Quelle activité permet de pratiquer l'apprentissage de cette semaine ?"],
      [4, "Which example should the student review?", "Quel exemple l'étudiant doit-il réviser ?"]
    ];

    return questionStyles.map((style, questionIndex) => {
      const field = fields[style[0]];
      const correct = field.correct;

      const distractors = otherWeeks
        .map(row => field.distractor(row))
        .filter(value => value && value !== correct);

      const unique = [...new Set(distractors)];
      const start = (activeWeek * 3 + questionIndex) % unique.length;

      const choices = [correct];

      for (let i = 0; i < unique.length && choices.length < 4; i++) {
        const candidate = unique[(start + i) % unique.length];
        if (!choices.includes(candidate)) choices.push(candidate);
      }

      while (choices.length < 4) {
        choices.push(
          french()
            ? "Aucune de ces réponses"
            : "None of these answers"
        );
      }

      const correctPosition = (activeWeek + questionIndex) % 4;
      const answerOptions = choices.slice();
      const correctValue = answerOptions.shift();

      answerOptions.splice(correctPosition, 0, correctValue);

      return {
        prompt: french() ? style[2] : style[1],
        options: answerOptions,
        correct: correctPosition,
        explanation: field.explanation
      };
    });
  }

  function refreshLocks() {
    document.querySelectorAll(".week-button").forEach(button => {
      const index = Number(button.dataset.index);
      const locked = !isUnlocked(index);

      button.disabled = locked;
      button.classList.toggle("locked", locked);

      button.classList.toggle(
        "done",
        passedWeeks.has(getProgressId(activePathway, index))
      );

      button.title = locked
        ? (french()
          ? "Réussissez l'examen précédent avec 100 %."
          : "Pass the previous weekly examination with 100%.")
        : "";
    });

    Array.from(weekSelect.options).forEach(option => {
      option.disabled = !isUnlocked(Number(option.value));
    });

    $("completeWeek").hidden = true;

    $("nextWeek").disabled =
      activeWeek >= 23 || !isUnlocked(activeWeek + 1);
  }

  function renderAssessment() {
    if (!isExamWeek()) return;

    submitted = false;

    const questions = buildQuestions();
    const container = $("quizOptions");

    container.replaceChildren();

    $("quizHeading").textContent = french()
      ? "Examen général — 10 questions"
      : "Weekly general examination — 10 questions";

    $("quizQuestion").textContent = french()
      ? "Répondez aux dix questions. Vous devez obtenir 10/10 pour débloquer la semaine suivante."
      : "Answer all ten questions. You must score 10/10 to unlock the next week.";

    questions.forEach((question, index) => {
      const group = document.createElement("div");
      group.style.cssText =
        "margin:18px 0;padding:13px;border:1px solid rgba(255,255,255,.12);border-radius:9px";

      const heading = document.createElement("p");
      heading.style.cssText = "font-weight:bold;margin-bottom:10px";
      heading.textContent = (index + 1) + ". " + question.prompt;

      group.appendChild(heading);

      question.options.forEach((option, optionIndex) => {
        const label = document.createElement("label");
        const input = document.createElement("input");

        input.type = "radio";
        input.name = "strezlessExam" + index;
        input.value = String(optionIndex);

        label.style.cssText =
          "display:block;margin:10px 0;overflow-wrap:anywhere";

        label.appendChild(input);
        label.appendChild(document.createTextNode(" " + option));
        group.appendChild(label);
      });

      container.appendChild(group);
    });

    $("quizMessage").textContent = "";

    $("checkQuiz").disabled = false;
    $("checkQuiz").textContent = french()
      ? "Soumettre l'examen"
      : "Submit examination";

    $("strezlessTryAgain")?.remove();
    $("strezlessExamReview")?.remove();
  }

  function showReview(questions, answers) {
    const oldReview = $("strezlessExamReview");
    if (oldReview) oldReview.remove();

    const review = document.createElement("div");
    review.id = "strezlessExamReview";
    review.style.cssText = "margin-top:20px";

    const heading = document.createElement("h3");
    heading.textContent = french()
      ? "Correction de votre examen"
      : "Your examination corrections";

    review.appendChild(heading);

    questions.forEach((question, index) => {
      const selected = answers[index];
      const correct = selected === question.correct;

      const card = document.createElement("div");
      card.style.cssText =
        "padding:13px;margin:12px 0;border-radius:9px;border:1px solid " +
        (correct ? "#38d9c2" : "#e58b8b");

      const status = document.createElement("strong");
      status.style.color = correct ? "#38d9c2" : "#ff9b9b";
      status.textContent = correct
        ? (french() ? "✓ Bonne réponse" : "✓ Correct answer")
        : (french() ? "✗ Mauvaise réponse" : "✗ Incorrect answer");

      const questionText = document.createElement("p");
      questionText.style.margin = "8px 0";
      questionText.textContent =
        (index + 1) + ". " + question.prompt;

      const studentAnswer = document.createElement("p");
      studentAnswer.textContent =
        (french() ? "Votre réponse : " : "Your answer: ") +
        question.options[selected];

      const correctAnswer = document.createElement("p");
      correctAnswer.style.color = "#38d9c2";
      correctAnswer.textContent =
        (french() ? "Bonne réponse : " : "Correct answer: ") +
        question.options[question.correct];

      const explanation = document.createElement("p");
      explanation.style.cssText =
        "color:var(--muted);margin-top:8px";
      explanation.textContent =
        (french() ? "Explication : " : "Explanation: ") +
        question.explanation;

      card.append(
        status,
        questionText,
        studentAnswer,
        correctAnswer,
        explanation
      );

      review.appendChild(card);
    });

    $("quizOptions").after(review);
  }

  async function savePassedWeek() {
    const id = courseId(activeWeek);

    if (typeof currentUser === "undefined" || !currentUser || !supabaseClient) {
      return false;
    }

    const { error } = await supabaseClient
      .from("education_progress")
      .upsert({
        user_id: currentUser.id,
        course_id: id,
        progress_percent: 100,
        completed: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: "user_id,course_id"
      });

    if (error) {
      console.error("Weekly progress save failed:", error.message);
      return false;
    }

    completedLessons.add(id);
    updateProgressDisplay();
    return true;
  }

  async function loadAssessmentPasses() {
    if (!supabaseClient || !currentUser) {
      passedWeeks.clear();
      renderWeekSelectors();
      renderLesson();
      return;
    }

    const { data, error } = await supabaseClient
      .from(TABLE)
      .select("course_id,passed")
      .eq("user_id", currentUser.id)
      .eq("passed", true);

    if (error) {
      console.error("Could not load examination history:", error.message);
      $("authMessage").textContent = french()
        ? "Impossible de charger l'historique des examens."
        : "Could not load examination history.";
      return;
    }

    passedWeeks.clear();

    (data || []).forEach(row => {
      if (row.passed === true) passedWeeks.add(row.course_id);
    });

    if (!isUnlocked(activeWeek)) activeWeek = 0;

    renderWeekSelectors();
    renderLesson();
  }

  async function submitAssessment() {
    if (submitted) return;

    const questions = buildQuestions();
    const answers = [];
    const message = $("quizMessage");

    for (let i = 0; i < questions.length; i++) {
      const selected = document.querySelector(
        'input[name="strezlessExam' + i + '"]:checked'
      );

      if (!selected) {
        message.textContent = french()
          ? "Veuillez répondre aux dix questions avant de soumettre."
          : "Please answer all ten questions before submitting.";
        return;
      }

      answers.push(Number(selected.value));
    }

    if (!currentUser || !supabaseClient) {
      message.textContent = french()
        ? "Connectez-vous pour enregistrer votre résultat et débloquer la semaine suivante."
        : "Please sign in to save your result and unlock the next week.";
      return;
    }

    const button = $("checkQuiz");
    button.disabled = true;
    button.textContent = french() ? "Enregistrement..." : "Saving...";

    const score = questions.reduce(
      (total, question, index) =>
        total + (answers[index] === question.correct ? 1 : 0),
      0
    );

    const passed = score === 10;

    try {
      const { error } = await supabaseClient
        .from(TABLE)
        .insert({
          user_id: currentUser.id,
          course_id: courseId(activeWeek),
          score,
          total_questions: 10,
          passed
        });

      if (error) throw error;

      submitted = true;

      showReview(questions, answers);

      if (passed) {
        passedWeeks.add(courseId(activeWeek));
        await savePassedWeek();

        message.textContent = french()
          ? "Félicitations ! Vous avez obtenu 100 %. La semaine suivante est débloquée."
          : "Congratulations! You scored 100%. The next week is unlocked.";

        button.textContent = french() ? "Examen réussi" : "Exam passed";

        $("strezlessTryAgain")?.remove();
        renderWeekSelectors();
        refreshLocks();

      } else {
        message.textContent = french()
          ? "Résultat : " + score + "/10. Il faut 10/10 pour réussir. Révisez les corrections et réessayez."
          : "Score: " + score + "/10. You need 10/10 to pass. Review your corrections and try again.";

        button.textContent = french()
          ? "Examen terminé"
          : "Examination submitted";

        const retry = document.createElement("button");
        retry.type = "button";
        retry.id = "strezlessTryAgain";
        retry.className = "engine-button primary";
        retry.style.marginTop = "14px";
        retry.textContent = french() ? "Réessayer" : "Try Again";

        retry.addEventListener("click", () => {
          renderAssessment();
          $("quizMessage").textContent = french()
            ? "Nouvelle tentative. Bonne chance !"
            : "New attempt. Good luck!";
          $("quizHeading").scrollIntoView({
            behavior: "smooth",
            block: "center"
          });
        });

        $("quizMessage").after(retry);
      }

    } catch (error) {
      console.error("Examination submission failed:", error);

      message.textContent = french()
        ? "Impossible d'enregistrer l'examen. Vérifiez votre connexion et réessayez."
        : "Could not save your examination. Check your connection and try again.";

      button.disabled = false;
      button.textContent = french()
        ? "Réessayer de soumettre"
        : "Try submitting again";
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

  $("checkQuiz").addEventListener("click", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    submitAssessment();
  }, true);

  $("completeWeek").addEventListener("click", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  $("nextWeek").addEventListener("click", event => {
    const next = activeWeek + 1;

    if (next < 24 && !isUnlocked(next)) {
      event.preventDefault();
      event.stopImmediatePropagation();

      $("lessonMessage").textContent = french()
        ? "Réussissez l'examen de cette semaine avec 100 % pour continuer."
        : "Pass this week's examination with 100% to continue.";
    }
  }, true);

  weekSelect.addEventListener("change", event => {
    const requested = Number(weekSelect.value);

    if (!isUnlocked(requested)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      weekSelect.value = String(activeWeek);

      $("lessonMessage").textContent = french()
        ? "Cette semaine est verrouillée. Réussissez les examens précédents."
        : "This week is locked. Pass the previous examinations first.";
    }
  }, true);

  weekList.addEventListener("click", event => {
    const button = event.target.closest(".week-button");
    if (!button) return;

    const requested = Number(button.dataset.index);

    if (!isUnlocked(requested)) {
      event.preventDefault();
      event.stopImmediatePropagation();

      $("lessonMessage").textContent = french()
        ? "Cette semaine est verrouillée. Réussissez les examens précédents avec 100 %."
        : "This week is locked. Pass the previous examinations with 100%.";
    }
  }, true);

  pathwaySelect.addEventListener("change", () => {
    submitted = false;
    renderWeekSelectors();
    renderLesson();
  });

  languageSelect.addEventListener("change", () => {
    submitted = false;
    renderLesson();
  });

  if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        passedWeeks.clear();
        activeWeek = 0;
        renderWeekSelectors();
        renderLesson();
      } else {
        Promise.resolve().then(loadAssessmentPasses);
      }
    });
  }

  renderLesson();

  if (currentUser) {
    loadAssessmentPasses();
  }
})();
