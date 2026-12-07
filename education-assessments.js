
(function () {
  "use strict";

  if (window.__strezlessAssessmentsLoaded) return;
  window.__strezlessAssessmentsLoaded = true;

  const TABLE = "education_assessment_attempts";
  const passedWeeks = new Set();
  let submitted = false;

  const $ = id => document.getElementById(id);

  function french() {
    return typeof getLanguage === "function" && getLanguage() === "fr";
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
   * Carefully authored Arabic answer-choice questions
   * for the first four MSA foundation weeks.
   *
   * Each question contains:
   * [English prompt, French prompt, Arabic options,
   *  correct option index, English explanation, French explanation]
   */
  const msaFoundation = {
    0: [
      ["Which Arabic letter is called Alif?", "Quelle lettre arabe s'appelle Alif ?", ["بَاء", "أَلِف", "تَاء", "ثَاء"], 1, "أَلِف is the name of the Arabic letter ا.", "أَلِف est le nom de la lettre arabe ا."],
      ["Which letter is called Baa?", "Quelle lettre s'appelle Baa ?", ["تَاء", "ثَاء", "بَاء", "جِيم"], 2, "بَاء is the name of the letter ب.", "بَاء est le nom de la lettre ب."],
      ["Which letter is called Taa?", "Quelle lettre s'appelle Taa ?", ["تَاء", "بَاء", "نُون", "مِيم"], 0, "تَاء is the name of the letter ت.", "تَاء est le nom de la lettre ت."],
      ["Which letter is called Thaa?", "Quelle lettre s'appelle Thaa ?", ["سِين", "ثَاء", "تَاء", "بَاء"], 1, "ثَاء is the name of the letter ث.", "ثَاء est le nom de la lettre ث."],
      ["Which letter has one dot below it?", "Quelle lettre porte un point en dessous ?", ["بَاء", "تَاء", "ثَاء", "نُون"], 0, "بَاء has one dot below its basic shape.", "بَاء porte un point sous sa forme de base."],
      ["Which letter has two dots above it?", "Quelle lettre porte deux points au-dessus ?", ["بَاء", "تَاء", "ثَاء", "جِيم"], 1, "تَاء has two dots above its basic shape.", "تَاء porte deux points au-dessus de sa forme de base."],
      ["Which letter has three dots above it?", "Quelle lettre porte trois points au-dessus ?", ["ثَاء", "بَاء", "تَاء", "حَاء"], 0, "ثَاء has three dots above its basic shape.", "ثَاء porte trois points au-dessus de sa forme de base."],
      ["Which option is the Arabic letter Meem?", "Quelle option représente la lettre arabe Miim ?", ["نُون", "مِيم", "لَام", "كَاف"], 1, "مِيم is the name of the letter م.", "مِيم est le nom de la lettre م."],
      ["Which option is the Arabic letter Noon?", "Quelle option représente la lettre arabe Nuun ?", ["مِيم", "هَاء", "نُون", "وَاو"], 2, "نُون is the name of the letter ن.", "نُون est le nom de la lettre ن."],
      ["Which option is the Arabic letter Laam?", "Quelle option représente la lettre arabe Laam ?", ["رَاء", "لَام", "كَاف", "فَاء"], 1, "لَام is the name of the letter ل.", "لَام est le nom de la lettre ل."]
    ],

    1: [
      ["Which form shows Baa at the beginning of a connected word?", "Quelle forme montre Baa au début d'un mot lié ?", ["ـبـ", "بـ", "ـب", "ب"], 1, "بـ is the initial form of Baa when it connects to the following letter.", "بـ est la forme initiale de Baa lorsqu'elle se lie à la lettre suivante."],
      ["Which form shows Baa in the middle of a connected word?", "Quelle forme montre Baa au milieu d'un mot lié ?", ["بـ", "ـبـ", "ـب", "ب"], 1, "ـبـ is the medial form of Baa.", "ـبـ est la forme médiane de Baa."],
      ["Which form shows Baa at the end of a connected word?", "Quelle forme montre Baa à la fin d'un mot lié ?", ["ـب", "بـ", "ـبـ", "بـب"], 0, "ـب is the final connected form of Baa.", "ـب est la forme finale liée de Baa."],
      ["Which letter does not connect to the following letter?", "Quelle lettre ne se lie pas à la lettre suivante ?", ["ب", "م", "د", "س"], 2, "د is one of the Arabic letters that does not connect to the following letter.", "د fait partie des lettres arabes qui ne se lient pas à la lettre suivante."],
      ["Which letter does not connect to the following letter?", "Quelle lettre ne se lie pas à la lettre suivante ?", ["ر", "ب", "ن", "م"], 0, "ر does not connect to the letter that follows it.", "ر ne se lie pas à la lettre qui la suit."],
      ["Which letter does not connect to the following letter?", "Quelle lettre ne se lie pas à la lettre suivante ?", ["س", "و", "ب", "ت"], 1, "و does not connect to the letter that follows it.", "و ne se lie pas à la lettre qui la suit."],
      ["Which word means door?", "Quel mot signifie porte ?", ["كِتَابٌ", "بَابٌ", "قَلَمٌ", "بَيْتٌ"], 1, "بَابٌ means a door.", "بَابٌ signifie une porte."],
      ["Which word begins with the letter Baa?", "Quel mot commence par la lettre Baa ?", ["كِتَابٌ", "بَيْتٌ", "قَلَمٌ", "مَدْرَسَةٌ"], 1, "بَيْتٌ begins with Baa.", "بَيْتٌ commence par Baa."],
      ["Which option shows the isolated form of Baa?", "Quelle option montre la forme isolée de Baa ?", ["ب", "بـ", "ـبـ", "ـب"], 0, "ب is the isolated form of Baa.", "ب est la forme isolée de Baa."],
      ["Which option shows the medial form of Meem?", "Quelle option montre la forme médiane de Miim ?", ["مـ", "ـمـ", "ـم", "م"], 1, "ـمـ is the medial connected form of Meem.", "ـمـ est la forme médiane liée de Miim."]
    ],

    2: [
      ["Which mark represents Fatha?", "Quel signe représente la Fatha ?", ["بِ", "بُ", "بَ", "بْ"], 2, "Fatha is the short diagonal mark above a letter: بَ.", "La Fatha est le petit signe oblique au-dessus de la lettre : بَ."],
      ["Which mark represents Kasra?", "Quel signe représente la Kasra ?", ["بَ", "بِ", "بُ", "بْ"], 1, "Kasra is the short diagonal mark below a letter: بِ.", "La Kasra est le petit signe oblique sous la lettre : بِ."],
      ["Which mark represents Damma?", "Quel signe représente la Damma ?", ["بُ", "بَ", "بِ", "بْ"], 0, "Damma is the small curl above a letter: بُ.", "La Damma est le petit signe arrondi au-dessus de la lettre : بُ."],
      ["Which syllable has the short a sound?", "Quelle syllabe possède le son a bref ?", ["بِ", "بَ", "بُ", "بْ"], 1, "بَ is pronounced with the short a sound.", "بَ se prononce avec le son a bref."],
      ["Which syllable has the short i sound?", "Quelle syllabe possède le son i bref ?", ["بُ", "بْ", "بِ", "بَ"], 2, "بِ is pronounced with the short i sound.", "بِ se prononce avec le son i bref."],
      ["Which syllable has the short u sound?", "Quelle syllabe possède le son ou bref ?", ["بَ", "بِ", "بُ", "بْ"], 2, "بُ is pronounced with the short u sound.", "بُ se prononce avec le son ou bref."],
      ["Which option has no short vowel and carries Sukoon?", "Quelle option ne porte pas de voyelle brève et possède un Soukoun ?", ["بَ", "بِ", "بُ", "بْ"], 3, "بْ carries Sukoon, indicating that the consonant has no following short vowel.", "بْ porte le Soukoun, indiquant que la consonne n'a pas de voyelle brève après elle."],
      ["Which sequence shows Fatha, Kasra, then Damma?", "Quelle séquence montre Fatha, Kasra, puis Damma ?", ["بَ بِ بُ", "بِ بُ بَ", "بُ بَ بِ", "بْ بَ بِ"], 0, "The correct order is بَ then بِ then بُ.", "L'ordre correct est بَ puis بِ puis بُ."],
      ["Which option is pronounced Ba?", "Quelle option se prononce Ba ?", ["بُ", "بَ", "بِ", "بْ"], 1, "بَ is read Ba.", "بَ se lit Ba."],
      ["Which option is pronounced Bi?", "Quelle option se prononce Bi ?", ["بِ", "بَ", "بُ", "بْ"], 0, "بِ is read Bi.", "بِ se lit Bi."]
    ],

    3: [
      ["Which option shows Sukoon?", "Quelle option montre le Soukoun ?", ["بَّ", "بٌ", "بْ", "بَ"], 2, "بْ carries Sukoon, which marks the absence of a short vowel.", "بْ porte le Soukoun, qui indique l'absence de voyelle brève."],
      ["Which option shows Shaddah?", "Quelle option montre la Chaddah ?", ["بْ", "بَّ", "بٌ", "بٍ"], 1, "The Shaddah is the small doubled mark above the letter: بّ.", "La Chaddah est le petit signe de gémination au-dessus de la lettre : بّ."],
      ["Which option shows Tanween with Damma?", "Quelle option montre le Tanwiin avec Damma ?", ["بً", "بٍ", "بٌ", "بْ"], 2, "بٌ shows Tanween with Damma.", "بٌ montre le Tanwiin avec Damma."],
      ["Which option shows Tanween with Kasra?", "Quelle option montre le Tanwiin avec Kasra ?", ["بٌ", "بٍ", "بً", "بَ"], 1, "بٍ shows Tanween with Kasra.", "بٍ montre le Tanwiin avec Kasra."],
      ["Which option shows Tanween with Fatha?", "Quelle option montre le Tanwiin avec Fatha ?", ["بً", "بٌ", "بٍ", "بْ"], 0, "بً shows Tanween with Fatha.", "بً montre le Tanwiin avec Fatha."],
      ["Which word is the example for this week's lesson?", "Quel mot est l'exemple de la leçon de cette semaine ?", ["مُدَرِّسٌ", "بَابٌ", "كِتَابٌ", "نُورٌ"], 0, "مُدَرِّسٌ is the fully vowelled example in this lesson.", "مُدَرِّسٌ est l'exemple entièrement vocalisé de cette leçon."],
      ["Which word ends with Tanween Damma?", "Quel mot se termine par un Tanwiin Damma ?", ["مُدَرِّسٌ", "الْبَيْتُ", "كِتَابَ", "مَدْرَسَةِ"], 0, "مُدَرِّسٌ ends with the Damma Tanween mark ٌ.", "مُدَرِّسٌ se termine par le signe du Tanwiin Damma ٌ."],
      ["Which mark indicates a doubled consonant?", "Quel signe indique une consonne doublée ?", ["ـْ", "ـّ", "ـَ", "ـِ"], 1, "Shaddah ّ indicates that the consonant is doubled.", "La Chaddah ّ indique que la consonne est doublée."],
      ["Which mark indicates that a consonant has no short vowel?", "Quel signe indique qu'une consonne n'a pas de voyelle brève ?", ["ـٌ", "ـّ", "ـْ", "ـُ"], 2, "Sukoon ْ marks a consonant without a short vowel.", "Le Soukoun ْ marque une consonne sans voyelle brève."],
      ["Which set contains the three Tanween forms?", "Quel ensemble contient les trois formes du Tanwiin ?", ["ـَ ـِ ـُ", "ـً ـٍ ـٌ", "ـْ ـّ ـَ", "ـا ـو ـي"], 1, "The three Tanween forms are ـً, ـٍ and ـٌ.", "Les trois formes du Tanwiin sont ـً, ـٍ et ـٌ."]
    ]
  };

  function buildQuestions() {
    const weeks = courseWeeks();
    const current = weeks[activeWeek];

    if (activePathway === "msa" && msaFoundation[activeWeek]) {
      return msaFoundation[activeWeek].map(item => ({
        prompt: french() ? item[1] : item[0],
        options: item[2].slice(),
        correct: item[3],
        explanation: french() ? item[5] : item[4]
      }));
    }

    /*
     * Later weeks: Arabic answer choices are drawn from
     * the Arabic examples in the course curriculum.
     * These are preliminary recognition questions and
     * will be replaced with authored weekly question banks.
     */
    const examples = [...new Set(
      weeks.map(row => row[4]).filter(Boolean)
    )];

    const correct = current[4] || examples[0];
    const distractors = examples.filter(value => value !== correct);

    const prompts = [
      ["Which fully vowelled Arabic example appears in this week's lesson?", "Quel exemple arabe entièrement vocalisé apparaît dans la leçon de cette semaine ?"],
      ["Choose the Arabic example you studied this week.", "Choisissez l'exemple arabe étudié cette semaine."],
      ["Which Arabic text should you review from this lesson?", "Quel texte arabe devez-vous réviser dans cette leçon ?"],
      ["Identify the Arabic example associated with this week's topic.", "Identifiez l'exemple arabe associé au sujet de cette semaine."],
      ["Which option matches the lesson's Arabic example?", "Quelle option correspond à l'exemple arabe de la leçon ?"],
      ["Select the Arabic example from the current week.", "Sélectionnez l'exemple arabe de la semaine actuelle."],
      ["Which Arabic expression belongs to this lesson?", "Quelle expression arabe appartient à cette leçon ?"],
      ["Choose the example that you should practise reading.", "Choisissez l'exemple que vous devez vous entraîner à lire."],
      ["Which Arabic example is shown in the lesson?", "Quel exemple arabe est présenté dans la leçon ?"],
      ["Recognise the Arabic example for this week.", "Reconnaissez l'exemple arabe de cette semaine."]
    ];

    return prompts.map((prompt, index) => {
      const choices = [correct];

      for (let step = 0; step < distractors.length && choices.length < 4; step++) {
        const candidate = distractors[(activeWeek * 3 + index + step) % distractors.length];
        if (!choices.includes(candidate)) choices.push(candidate);
      }

      while (choices.length < 4) choices.push("لَا أَعْرِفُ");

      const correctPosition = (activeWeek + index) % 4;
      const answerOptions = choices.slice();
      const answer = answerOptions.shift();
      answerOptions.splice(correctPosition, 0, answer);

      return {
        prompt: french() ? prompt[1] : prompt[0],
        options: answerOptions,
        correct: correctPosition,
        explanation: french()
          ? "Cet exemple arabe figure dans le contenu de la leçon de cette semaine."
          : "This Arabic example appears in this week's lesson content."
      };
    });
  }

  function refreshLocks() {
    document.querySelectorAll(".week-button").forEach(button => {
      const index = Number(button.dataset.index);
      const locked = !isUnlocked(index);

      button.disabled = locked;
      button.classList.toggle("locked", locked);
      button.classList.toggle("done", passedWeeks.has(getProgressId(activePathway, index)));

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
    $("nextWeek").disabled = activeWeek >= 23 || !isUnlocked(activeWeek + 1);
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
      group.style.cssText = "margin:18px 0;padding:13px;border:1px solid rgba(255,255,255,.12);border-radius:9px";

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

        label.style.cssText = "display:block;margin:10px 0;overflow-wrap:anywhere";
        label.appendChild(input);
        label.appendChild(document.createTextNode(" " + option));
        group.appendChild(label);
      });

      container.appendChild(group);
    });

    $("quizMessage").textContent = "";
    $("checkQuiz").disabled = false;
    $("checkQuiz").textContent = french() ? "Soumettre l'examen" : "Submit examination";

    $("strezlessTryAgain")?.remove();
    $("strezlessExamReview")?.remove();
  }

  function showReview(questions, answers) {
    $("strezlessExamReview")?.remove();

    const review = document.createElement("div");
    review.id = "strezlessExamReview";
    review.style.cssText = "margin-top:20px";

    const heading = document.createElement("h3");
    heading.textContent = french() ? "Correction de votre examen" : "Your examination corrections";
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
      questionText.textContent = (index + 1) + ". " + question.prompt;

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
      explanation.style.cssText = "color:var(--muted);margin-top:8px";
      explanation.textContent =
        (french() ? "Explication : " : "Explanation: ") +
        question.explanation;

      card.append(status, questionText, studentAnswer, correctAnswer, explanation);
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

        button.textContent = french() ? "Examen terminé" : "Examination submitted";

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
