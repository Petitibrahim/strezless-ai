/* ============================================================
   STREZLESS EDUCATION
   BEGINNER ARABIC PROGRAMME
   Seven-week الْقَاعِدَةُ النُّورَانِيَّةُ-BASED PATHWAY

   Version: 1.0
   Languages: English / French
   Existing MSA and Quran courses remain separate.

   Uses existing Supabase tables:
   - education_progress
   - education_assessment_attempts

   IMPORTANT:
   Teacher confirmation in this version is a learning-record
   safeguard, not secure teacher-role verification.
   ============================================================ */

(function () {
  "use strict";

  if (window.__strezBeginnerArabicLoaded) return;
  window.__strezBeginnerArabicLoaded = true;

  const COURSE_PREFIX = "beginner-week-";

  const LETTERS = [
    {
      letter: "ا",
      name: "الْأَلِفُ",
      en: "Alif",
      fr: "Alif",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Alif is used in long-vowel spelling. Distinguish it from hamzah.",
      soundFr: "Alif intervient dans l'écriture des voyelles longues. Distinguez-le de la hamzah.",
      forms: ["ا", "ا", "ـا", "ـا"],
      joinsForward: false,
      group: 1
    },
    {
      letter: "ب",
      name: "الْبَاءُ",
      en: "Baa",
      fr: "Baa",
      dots: "One dot below",
      dotsFr: "Un point en dessous",
      sound: "Both lips close and release.",
      soundFr: "Les deux lèvres se ferment puis s'ouvrent.",
      forms: ["ب", "بـ", "ـبـ", "ـب"],
      joinsForward: true,
      group: 1
    },
    {
      letter: "ت",
      name: "التَّاءُ",
      en: "Taa",
      fr: "Taa",
      dots: "Two dots above",
      dotsFr: "Deux points au-dessus",
      sound: "Tongue tip contacts the upper front teeth or gum area.",
      soundFr: "La pointe de la langue touche la zone des dents supérieures.",
      forms: ["ت", "تـ", "ـتـ", "ـت"],
      joinsForward: true,
      group: 1
    },
    {
      letter: "ث",
      name: "الثَّاءُ",
      en: "Thaa",
      fr: "Thaa",
      dots: "Three dots above",
      dotsFr: "Trois points au-dessus",
      sound: "Tongue tip approaches or comes lightly between the teeth with airflow.",
      soundFr: "La pointe de la langue s'approche des dents ou se place légèrement entre elles avec un passage d'air.",
      forms: ["ث", "ثـ", "ـثـ", "ـث"],
      joinsForward: true,
      group: 1
    },
    {
      letter: "ج",
      name: "الْجِيمُ",
      en: "Jeem",
      fr: "Jim",
      dots: "One dot below",
      dotsFr: "Un point en dessous",
      sound: "Middle of the tongue approaches the corresponding palate area.",
      soundFr: "Le milieu de la langue s'approche de la zone correspondante du palais.",
      forms: ["ج", "جـ", "ـجـ", "ـج"],
      joinsForward: true,
      group: 2
    },
    {
      letter: "ح",
      name: "الْحَاءُ",
      en: "Haa",
      fr: "Haa",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Produced from the middle of the throat.",
      soundFr: "Se prononce au milieu de la gorge.",
      forms: ["ح", "حـ", "ـحـ", "ـح"],
      joinsForward: true,
      group: 2
    },
    {
      letter: "خ",
      name: "الْخَاءُ",
      en: "Khaa",
      fr: "Kha",
      dots: "One dot above",
      dotsFr: "Un point au-dessus",
      sound: "Produced from the upper throat, nearer the mouth.",
      soundFr: "Se prononce dans la partie supérieure de la gorge, près de la bouche.",
      forms: ["خ", "خـ", "ـخـ", "ـخ"],
      joinsForward: true,
      group: 2
    },
    {
      letter: "د",
      name: "الدَّالُ",
      en: "Daal",
      fr: "Dal",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Tongue tip contacts the upper front teeth or gum area.",
      soundFr: "La pointe de la langue touche la zone des dents supérieures.",
      forms: ["د", "د", "ـد", "ـد"],
      joinsForward: false,
      group: 3
    },
    {
      letter: "ذ",
      name: "الذَّالُ",
      en: "Dhaal",
      fr: "Dhal",
      dots: "One dot above",
      dotsFr: "Un point au-dessus",
      sound: "Tongue tip approaches or lightly comes between the teeth.",
      soundFr: "La pointe de la langue s'approche des dents ou se place légèrement entre elles.",
      forms: ["ذ", "ذ", "ـذ", "ـذ"],
      joinsForward: false,
      group: 3
    },
    {
      letter: "ر",
      name: "الرَّاءُ",
      en: "Raa",
      fr: "Ra",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Tongue tip produces the appropriate Arabic tap or trill.",
      soundFr: "La pointe de la langue produit le battement ou le roulement arabe approprié.",
      forms: ["ر", "ر", "ـر", "ـر"],
      joinsForward: false,
      group: 3
    },
    {
      letter: "ز",
      name: "الزَّايُ",
      en: "Zaay",
      fr: "Zay",
      dots: "One dot above",
      dotsFr: "Un point au-dessus",
      sound: "Voiced airflow with the tongue near the front teeth.",
      soundFr: "Un souffle sonore avec la langue près des dents de devant.",
      forms: ["ز", "ز", "ـز", "ـز"],
      joinsForward: false,
      group: 3
    },
    {
      letter: "س",
      name: "السِّينُ",
      en: "Seen",
      fr: "Sin",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Tongue approaches the area behind the upper front teeth.",
      soundFr: "La langue s'approche de la zone située derrière les dents supérieures.",
      forms: ["س", "سـ", "ـسـ", "ـس"],
      joinsForward: true,
      group: 4
    },
    {
      letter: "ش",
      name: "الشِّينُ",
      en: "Sheen",
      fr: "Shin",
      dots: "Three dots above",
      dotsFr: "Trois points au-dessus",
      sound: "Middle of the tongue approaches the palate.",
      soundFr: "Le milieu de la langue s'approche du palais.",
      forms: ["ش", "شـ", "ـشـ", "ـش"],
      joinsForward: true,
      group: 4
    },
    {
      letter: "ص",
      name: "الصَّادُ",
      en: "Saad",
      fr: "Sad",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "An emphatic sound with a raised tongue posture.",
      soundFr: "Un son emphatique avec une position relevée de la langue.",
      forms: ["ص", "صـ", "ـصـ", "ـص"],
      joinsForward: true,
      group: 4
    },
    {
      letter: "ض",
      name: "الضَّادُ",
      en: "Daad",
      fr: "Dad",
      dots: "One dot above",
      dotsFr: "Un point au-dessus",
      sound: "An emphatic Arabic letter involving the side of the tongue and upper molar region.",
      soundFr: "Une lettre emphatique arabe impliquant le côté de la langue et la région des molaires supérieures.",
      forms: ["ض", "ضـ", "ـضـ", "ـض"],
      joinsForward: true,
      group: 4
    },
    {
      letter: "ط",
      name: "الطَّاءُ",
      en: "Taa emphatic",
      fr: "Ta emphatique",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Tongue tip contacts the upper front teeth or gum area with emphatic articulation.",
      soundFr: "La pointe de la langue touche la zone supérieure des dents avec une articulation emphatique.",
      forms: ["ط", "طـ", "ـطـ", "ـط"],
      joinsForward: true,
      group: 5
    },
    {
      letter: "ظ",
      name: "الظَّاءُ",
      en: "Dhaa emphatic",
      fr: "Dha emphatique",
      dots: "One dot above",
      dotsFr: "Un point au-dessus",
      sound: "Tongue tip approaches the teeth with emphatic articulation.",
      soundFr: "La pointe de la langue s'approche des dents avec une articulation emphatique.",
      forms: ["ظ", "ظـ", "ـظـ", "ـظ"],
      joinsForward: true,
      group: 5
    },
    {
      letter: "ع",
      name: "الْعَيْنُ",
      en: "Ayn",
      fr: "Ayn",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Produced from the middle of the throat.",
      soundFr: "Se prononce au milieu de la gorge.",
      forms: ["ع", "عـ", "ـعـ", "ـع"],
      joinsForward: true,
      group: 5
    },
    {
      letter: "غ",
      name: "الْغَيْنُ",
      en: "Ghayn",
      fr: "Ghayn",
      dots: "One dot above",
      dotsFr: "Un point au-dessus",
      sound: "Produced from the upper throat.",
      soundFr: "Se prononce dans la partie supérieure de la gorge.",
      forms: ["غ", "غـ", "ـغـ", "ـغ"],
      joinsForward: true,
      group: 5
    },
    {
      letter: "ف",
      name: "الْفَاءُ",
      en: "Faa",
      fr: "Fa",
      dots: "One dot above",
      dotsFr: "Un point au-dessus",
      sound: "Lower lip approaches the upper front teeth.",
      soundFr: "La lèvre inférieure s'approche des dents supérieures.",
      forms: ["ف", "فـ", "ـفـ", "ـف"],
      joinsForward: true,
      group: 6
    },
    {
      letter: "ق",
      name: "الْقَافُ",
      en: "Qaaf",
      fr: "Qaf",
      dots: "Two dots above",
      dotsFr: "Deux points au-dessus",
      sound: "Back of the tongue contacts the soft-palate region.",
      soundFr: "L'arrière de la langue touche la région du voile du palais.",
      forms: ["ق", "قـ", "ـقـ", "ـق"],
      joinsForward: true,
      group: 6
    },
    {
      letter: "ك",
      name: "الْكَافُ",
      en: "Kaaf",
      fr: "Kaf",
      dots: "Distinctive shape",
      dotsFr: "Forme distinctive",
      sound: "Back of the tongue contacts a region slightly forward of Qaaf.",
      soundFr: "L'arrière de la langue touche une zone légèrement en avant de celle du Qaf.",
      forms: ["ك", "كـ", "ـكـ", "ـك"],
      joinsForward: true,
      group: 6
    },
    {
      letter: "ل",
      name: "اللَّامُ",
      en: "Laam",
      fr: "Lam",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Tongue tip contacts the upper gum ridge.",
      soundFr: "La pointe de la langue touche la crête gingivale supérieure.",
      forms: ["ل", "لـ", "ـلـ", "ـل"],
      joinsForward: true,
      group: 6
    },
    {
      letter: "م",
      name: "الْمِيمُ",
      en: "Meem",
      fr: "Mim",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Both lips close with nasal resonance.",
      soundFr: "Les deux lèvres se ferment avec une résonance nasale.",
      forms: ["م", "مـ", "ـمـ", "ـم"],
      joinsForward: true,
      group: 7
    },
    {
      letter: "ن",
      name: "النُّونُ",
      en: "Noon",
      fr: "Nun",
      dots: "One dot above",
      dotsFr: "Un point au-dessus",
      sound: "Tongue tip contacts the upper gum ridge with nasal resonance.",
      soundFr: "La pointe de la langue touche la crête gingivale supérieure avec une résonance nasale.",
      forms: ["ن", "نـ", "ـنـ", "ـن"],
      joinsForward: true,
      group: 7
    },
    {
      letter: "ه",
      name: "الْهَاءُ",
      en: "Haa",
      fr: "Ha",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "A light breath sound from the throat.",
      soundFr: "Un son léger et soufflé provenant de la gorge.",
      forms: ["ه", "هـ", "ـهـ", "ـه"],
      joinsForward: true,
      group: 7
    },
    {
      letter: "و",
      name: "الْوَاوُ",
      en: "Waaw",
      fr: "Waw",
      dots: "No dot",
      dotsFr: "Aucun point",
      sound: "Rounded lips; can function as a consonant or long-vowel letter.",
      soundFr: "Les lèvres sont arrondies ; peut être une consonne ou une lettre de voyelle longue.",
      forms: ["و", "و", "ـو", "ـو"],
      joinsForward: false,
      group: 7
    },
    {
      letter: "ي",
      name: "الْيَاءُ",
      en: "Yaa",
      fr: "Ya",
      dots: "Two dots below",
      dotsFr: "Deux points en dessous",
      sound: "Middle of the tongue approaches the palate; it can also represent a long vowel.",
      soundFr: "Le milieu de la langue s'approche du palais ; elle peut aussi représenter une voyelle longue.",
      forms: ["ي", "يـ", "ـيـ", "ـي"],
      joinsForward: true,
      group: 7
    }
  ];

  const WEEK_DATA = [
    {
      title: "Week 1 — ا ب ت ث",
      objective: "Recognise the first four letters, identify their dots, practise articulation, short vowels and the special behaviour of alif.",
      drills: ["بَ بِ بُ", "تَ تِ تُ", "ثَ ثِ ثُ"],
      combinations: ["بَتَ", "تَبَ", "ثَبَ", "بَثَ", "تَثَ"],
      writing: ["ب، بـ، ـبـ، ـب", "ت، تـ، ـتـ، ـت", "ث، ثـ، ـثـ، ـث", "ا، ـا"],
      joining: "Alif does not connect to the following letter. It may connect from a preceding letter.",
      days: {
        en: [
          "Introduce ا، ب، ت، ث. Teach their names, shapes and dot positions. Demonstrate the articulation of ب، ت، ث. Explain alif and distinguish it from hamzah.",
          "Recognise each letter in random order. Identify one dot below, two dots above, three dots above and the shape of alif. Copy each letter five times.",
          "Listen and repeat the letters with fatḥah, kasrah and ḍammah. Read the sound combinations provided. These combinations are pronunciation drills, not necessarily vocabulary.",
          "Practise the connected forms of ب، ت، ث. Practise ا and ـا. Explain why alif does not connect forward.",
          "Complete the 100-mark weekly assessment. Teacher checks recognition, forms, pronunciation, reading and writing.",
          "Correct mistakes. Repeat weak sounds, dot identification and writing forms. Reassess students who need additional practice.",
          "Rest, or complete optional independent listening and recognition practice."
        ],
        fr: [
          "Présentez ا، ب، ت، ث. Enseignez leurs noms, leurs formes et la position des points. Montrez l'articulation de ب، ت، ث. Expliquez alif et distinguez-le de hamzah.",
          "Reconnaissez chaque lettre dans un ordre aléatoire. Identifiez un point en dessous, deux points au-dessus, trois points au-dessus et la forme de alif. Copiez chaque lettre cinq fois.",
          "Écoutez et répétez les lettres avec fatḥah, kasrah et ḍammah. Lisez les combinaisons sonores proposées. Ce sont des exercices de prononciation, pas nécessairement du vocabulaire.",
          "Pratiquez les formes liées de ب، ت، ث. Pratiquez ا et ـا. Expliquez pourquoi alif ne se lie pas à la lettre suivante.",
          "Effectuez l'évaluation hebdomadaire sur 100 points. L'enseignant vérifie la reconnaissance, les formes, la prononciation, la lecture et l'écriture.",
          "Corrigez les erreurs. Répétez les sons difficiles, l'identification des points et les formes écrites. Réévaluez les élèves qui ont besoin de pratique supplémentaire.",
          "Repos ou pratique individuelle facultative d'écoute et de reconnaissance."
        ]
      }
    },
    {
      title: "Week 2 — ج ح خ",
      objective: "Distinguish the three letters by their dots and practise their connected forms and articulation.",
      drills: ["جَ جِ جُ", "حَ حِ حُ", "خَ خِ خُ"],
      combinations: ["جَحَ", "حَجَ", "خَجَ", "جَخَ", "حَخَ"],
      writing: ["ج، جـ، ـجـ، ـج", "ح، حـ، ـحـ، ـح", "خ، خـ، ـخـ، ـخ"],
      joining: "All three letters can connect on both sides when neighbouring letters permit it.",
      days: {
        en: [
          "Introduce ج، ح، خ. Compare one dot below, no dot and one dot above. Demonstrate the articulation points.",
          "Identify each letter in random order. Practise dot recognition and copy each letter five times.",
          "Listen and repeat the three letters with short vowels. Read the sound combinations. Teacher listens to each student.",
          "Practise isolated, initial, medial and final forms. Connect these letters with letters from Week 1.",
          "Complete the 100-mark weekly assessment, including pronunciation and handwriting checks.",
          "Correct confusion between ج، ح، خ. Repeat articulation and form exercises where needed.",
          "Rest or optional independent practice."
        ],
        fr: [
          "Présentez ج، ح، خ. Comparez un point en dessous, aucun point et un point au-dessus. Montrez les points d'articulation.",
          "Identifiez chaque lettre dans un ordre aléatoire. Pratiquez l'identification des points et copiez chaque lettre cinq fois.",
          "Écoutez et répétez les trois lettres avec les voyelles brèves. Lisez les combinaisons sonores. L'enseignant écoute chaque élève.",
          "Pratiquez les formes isolées, initiales, médianes et finales. Reliez ces lettres aux lettres de la première semaine.",
          "Effectuez l'évaluation hebdomadaire sur 100 points, avec vérification de la prononciation et de l'écriture.",
          "Corrigez les confusions entre ج، ح، خ. Répétez les exercices d'articulation et de formes si nécessaire.",
          "Repos ou pratique individuelle facultative."
        ]
      }
    },
    {
      title: "Week 3 — د ذ ر ز",
      objective: "Distinguish letters with and without dots and understand the non-joining-forward rule.",
      drills: ["دَ دِ دُ", "ذَ ذِ ذُ", "رَ رِ رُ", "زَ زِ زُ"],
      combinations: ["دَرَ", "ذَرَ", "رَزَ", "زَرَ"],
      writing: ["د، ـد", "ذ، ـذ", "ر، ـر", "ز، ـز"],
      joining: "د، ذ، ر، ز do not connect to the following letter. They may connect from a preceding letter.",
      days: {
        en: [
          "Introduce د، ذ، ر، ز. Compare د and ذ, then ر and ز. Explain their articulation.",
          "Identify letters with dots and without dots. Copy each letter five times.",
          "Listen to and read all four letters with short vowels. Teacher compares the pronunciation of د and ذ, and ر and ز.",
          "Practise writing and connections from preceding letters. Demonstrate that these letters cannot connect forward.",
          "Complete the 100-mark assessment, including joining-rule questions.",
          "Correct dot recognition, pronunciation and joining mistakes.",
          "Rest or optional practice."
        ],
        fr: [
          "Présentez د، ذ، ر، ز. Comparez د et ذ, puis ر et ز. Expliquez leur articulation.",
          "Identifiez les lettres avec et sans points. Copiez chaque lettre cinq fois.",
          "Écoutez et lisez les quatre lettres avec les voyelles brèves. L'enseignant compare la prononciation de د et ذ, puis de ر et ز.",
          "Pratiquez l'écriture et les liaisons depuis la lettre précédente. Montrez que ces lettres ne se lient pas vers l'avant.",
          "Effectuez l'évaluation sur 100 points, avec des questions sur les règles de liaison.",
          "Corrigez les erreurs de reconnaissance des points, de prononciation et de liaison.",
          "Repos ou pratique facultative."
        ]
      }
    },
    {
      title: "Week 4 — س ش ص ض",
      objective: "Distinguish similar shapes and dots and begin recognising plain and emphatic sounds.",
      drills: ["سَ سِ سُ", "شَ شِ شُ", "صَ صِ صُ", "ضَ ضِ ضُ"],
      combinations: ["سَشَ", "شَسَ", "صَضَ", "ضَصَ"],
      writing: ["س، سـ، ـسـ، ـس", "ش، شـ، ـشـ، ـش", "ص، صـ، ـصـ، ـص", "ض، ضـ، ـضـ، ـض"],
      joining: "These four letters connect on both sides when neighbouring letters permit it.",
      days: {
        en: [
          "Introduce س، ش، ص، ض. Identify dots and compare plain س with emphatic ص.",
          "Practise identifying ش by its three dots and ض by its single dot. Copy each letter.",
          "Listen to all four letters with short vowels. Teacher demonstrates plain and emphatic articulation.",
          "Practise all applicable connected forms and write simple combinations.",
          "Complete the 100-mark assessment.",
          "Revise dot recognition, emphatic articulation and connected forms.",
          "Rest or optional practice."
        ],
        fr: [
          "Présentez س، ش، ص، ض. Identifiez les points et comparez س, non emphatique, avec ص, emphatique.",
          "Identifiez ش grâce à ses trois points et ض grâce à son point unique. Copiez chaque lettre.",
          "Écoutez les quatre lettres avec les voyelles brèves. L'enseignant montre l'articulation simple et emphatique.",
          "Pratiquez toutes les formes liées applicables et écrivez de petites combinaisons.",
          "Effectuez l'évaluation sur 100 points.",
          "Révisez les points, l'articulation emphatique et les formes liées.",
          "Repos ou pratique facultative."
        ]
      }
    },
    {
      title: "Week 5 — ط ظ ع غ",
      objective: "Recognise emphatic and throat letters and practise their articulation.",
      drills: ["طَ طِ طُ", "ظَ ظِ ظُ", "عَ عِ عُ", "غَ غِ غُ"],
      combinations: ["طَظَ", "ظَطَ", "عَغَ", "غَعَ"],
      writing: ["ط، طـ، ـطـ، ـط", "ظ، ظـ، ـظـ، ـظ", "ع، عـ، ـعـ، ـع", "غ، غـ، ـغـ، ـغ"],
      joining: "These four letters connect on both sides when neighbouring letters permit it.",
      days: {
        en: [
          "Introduce ط، ظ، ع، غ. Compare ط and ظ, and ع and غ. Explain emphatic and throat articulation.",
          "Identify the letters and their dots. Copy each letter five times.",
          "Listen to each letter with short vowels. Teacher demonstrates the throat and emphatic sounds.",
          "Practise isolated, initial, medial and final forms.",
          "Complete the 100-mark assessment.",
          "Repeat difficult sounds individually. Teacher provides targeted feedback.",
          "Rest or optional practice."
        ],
        fr: [
          "Présentez ط، ظ، ع، غ. Comparez ط et ظ, puis ع et غ. Expliquez l'articulation emphatique et gutturale.",
          "Identifiez les lettres et leurs points. Copiez chaque lettre cinq fois.",
          "Écoutez chaque lettre avec les voyelles brèves. L'enseignant montre les sons gutturaux et emphatiques.",
          "Pratiquez les formes isolées, initiales, médianes et finales.",
          "Effectuez l'évaluation sur 100 points.",
          "Répétez individuellement les sons difficiles. L'enseignant donne des conseils ciblés.",
          "Repos ou pratique facultative."
        ]
      }
    },
    {
      title: "Week 6 — ف ق ك ل",
      objective: "Recognise four new letters, distinguish their shapes and practise their articulation.",
      drills: ["فَ فِ فُ", "قَ قِ قُ", "كَ كِ كُ", "لَ لِ لُ"],
      combinations: ["فَقَ", "قَفَ", "كَفَ", "لَكَ"],
      writing: ["ف، فـ، ـفـ، ـف", "ق، قـ، ـقـ، ـق", "ك، كـ، ـكـ، ـك", "ل، لـ، ـلـ، ـل"],
      joining: "These four letters connect on both sides when neighbouring letters permit it.",
      days: {
        en: [
          "Introduce ف، ق، ك، ل. Teach their names, dots and articulation.",
          "Distinguish ف from ق. Identify ك and ل. Copy each letter five times.",
          "Listen and read all four letters with short vowels. Pay particular attention to ق and ك.",
          "Practise all connected forms and combinations with previously learned letters.",
          "Complete the 100-mark assessment.",
          "Correct pronunciation, connected reading and handwriting.",
          "Rest or optional practice."
        ],
        fr: [
          "Présentez ف، ق، ك، ل. Enseignez leurs noms, leurs points et leur articulation.",
          "Distinguez ف de ق. Identifiez ك et ل. Copiez chaque lettre cinq fois.",
          "Écoutez et lisez les quatre lettres avec les voyelles brèves. Faites particulièrement attention à ق et ك.",
          "Pratiquez toutes les formes liées et les combinaisons avec les lettres déjà apprises.",
          "Effectuez l'évaluation sur 100 points.",
          "Corrigez la prononciation, la lecture liée et l'écriture.",
          "Repos ou pratique facultative."
        ]
      }
    },
    {
      title: "Week 7 — م ن ه و ي",
      objective: "Recognise the final five letters and consolidate all 28 letters, short vowels and joining rules.",
      drills: ["مَ مِ مُ", "نَ نِ نُ", "هَ هِ هُ", "وَ وِ وُ", "يَ يِ يُ"],
      combinations: ["مَنَ", "نَمَ", "هَمَ", "وَلَ", "يَمَ"],
      writing: ["م، مـ، ـمـ، ـم", "ن، نـ، ـنـ، ـن", "ه، هـ، ـهـ، ـه", "و، و، ـو، ـو", "ي، يـ، ـيـ، ـي"],
      joining: "Review all six non-joining letters: ا، د، ذ، ر، ز، و. Explain that و and ي may also represent long vowels.",
      days: {
        en: [
          "Introduce م، ن، ه، و، ي. Teach names, shapes, dots and articulation. Explain consonant and long-vowel uses of و and ي.",
          "Identify all five letters and review all 28 letters in random order.",
          "Listen and read the five letters with short vowels. Teacher checks pronunciation.",
          "Practise writing forms. Review all six non-joining letters.",
          "Complete the comprehensive Beginner final examination.",
          "Review mistakes and prepare students for reassessment where necessary.",
          "Rest."
        ],
        fr: [
          "Présentez م، ن، ه، و، ي. Enseignez les noms, les formes, les points et l'articulation. Expliquez les fonctions consonantiques et vocaliques longues de و et ي.",
          "Identifiez les cinq lettres et révisez les 28 lettres dans un ordre aléatoire.",
          "Écoutez et lisez les cinq lettres avec les voyelles brèves. L'enseignant vérifie la prononciation.",
          "Pratiquez les formes écrites. Révisez les six lettres qui ne se lient pas vers l'avant.",
          "Effectuez l'examen final complet du niveau débutant.",
          "Révisez les erreurs et préparez les élèves à une nouvelle évaluation si nécessaire.",
          "Repos."
        ]
      }
    }
  ];

  const DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
  ];

  const DAYS_FR = [
    "Lundi",
    "Mardi",
    "Mercredi",
    "Jeudi",
    "Vendredi",
    "Samedi",
    "Dimanche"
  ];

  const QUIZ = [
    {
      q: "Which letter has one dot below?",
      qfr: "Quelle lettre possède un point en dessous ?",
      a: ["ب", "ت", "ث"],
      correct: 0
    },
    {
      q: "Which letter has three dots above?",
      qfr: "Quelle lettre possède trois points au-dessus ?",
      a: ["ب", "ت", "ث"],
      correct: 2
    },
    {
      q: "Which letter has no dot?",
      qfr: "Quelle lettre ne possède aucun point ?",
      a: ["خ", "ح", "ج"],
      correct: 1
    },
    {
      q: "Which letter has one dot above?",
      qfr: "Quelle lettre possède un point au-dessus ?",
      a: ["د", "ذ", "ر"],
      correct: 1
    },
    {
      q: "Which letter does not connect forward?",
      qfr: "Quelle lettre ne se lie pas à la lettre suivante ?",
      a: ["ب", "م", "د"],
      correct: 2
    },
    {
      q: "Which letter has three dots above?",
      qfr: "Quelle lettre possède trois points au-dessus ?",
      a: ["ش", "س", "ص"],
      correct: 0
    },
    {
      q: "Which letter has two dots below?",
      qfr: "Quelle lettre possède deux points en dessous ?",
      a: ["ن", "ي", "ت"],
      correct: 1
    },
    {
      q: "Which mark represents fatḥah?",
      qfr: "Quel signe représente la fatḥah ?",
      a: ["َ", "ِ", "ُ"],
      correct: 0
    },
    {
      q: "Which mark represents kasrah?",
      qfr: "Quel signe représente la kasrah ?",
      a: ["َ", "ِ", "ُ"],
      correct: 1
    },
    {
      q: "Which mark represents ḍammah?",
      qfr: "Quel signe représente la ḍammah ?",
      a: ["َ", "ِ", "ُ"],
      correct: 2
    }
  ];

  let selectedWeek = 0;
  let selectedDay = 0;
  let language = "en";
  let quizAnswers = {};
  let quizScore = null;
  let savedMessage = "";

  const $ = (selector, root) =>
    (root || document).querySelector(selector);

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getSupabase() {
    return window.supabaseClient || window.supabase;
  }

  function getCurrentUser() {
    return window.currentUser || null;
  }

  function t(en, fr) {
    return language === "fr" ? fr : en;
  }

  function getWeekLetters(weekNumber) {
    return LETTERS.filter(letter => letter.group === weekNumber);
  }

  function getProgressMessage() {
    return savedMessage
      ? `<p class="strez-beginner-message">${escapeHTML(savedMessage)}</p>`
      : "";
  }

  function addStyles() {
    if ($("#strez-beginner-styles")) return;

    const style = document.createElement("style");
    style.id = "strez-beginner-styles";

    style.textContent = `
      #strez-beginner-arabic {
        color: #e9f2f7;
        background: #07111f;
        border: 1px solid rgba(56,217,194,.25);
        border-radius: 16px;
        padding: 18px;
        margin: 22px 0;
        font-family: inherit;
      }

      #strez-beginner-arabic * {
        box-sizing: border-box;
      }

      #strez-beginner-arabic h2,
      #strez-beginner-arabic h3,
      #strez-beginner-arabic h4 {
        color: #38d9c2;
      }

      #strez-beginner-arabic button,
      #strez-beginner-arabic select {
        font: inherit;
      }

      .strez-beginner-toolbar {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        align-items: center;
        margin: 14px 0;
      }

      .strez-beginner-select,
      .strez-beginner-button {
        border: 1px solid rgba(56,217,194,.4);
        border-radius: 9px;
        padding: 10px 13px;
        background: #102235;
        color: #f4ffff;
        min-height: 42px;
      }

      .strez-beginner-button {
        cursor: pointer;
      }

      .strez-beginner-button.primary {
        background: #38d9c2;
        color: #07111f;
        font-weight: 700;
      }

      .strez-beginner-button:disabled {
        opacity: .45;
        cursor: not-allowed;
      }

      .strez-beginner-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit,minmax(115px,1fr));
        gap: 10px;
        margin: 14px 0;
      }

      .strez-letter-card {
        background: #102235;
        border: 1px solid rgba(56,217,194,.2);
        border-radius: 12px;
        padding: 12px;
        text-align: center;
      }

      .strez-letter {
        font-size: 38px;
        line-height: 1.6;
        direction: rtl;
        font-family: "Noto Naskh Arabic","Amiri",serif;
      }

      .strez-letter-name {
        color: #38d9c2;
        font-size: 14px;
      }

      .strez-beginner-panel {
        background: #102235;
        border-radius: 12px;
        padding: 15px;
        margin: 14px 0;
        overflow-wrap: anywhere;
      }

      .strez-arabic-practice {
        direction: rtl;
        text-align: center;
        font-size: 27px;
        line-height: 2;
        font-family: "Noto Naskh Arabic","Amiri",serif;
      }

      .strez-beginner-days {
        display: grid;
        grid-template-columns: repeat(auto-fit,minmax(85px,1fr));
        gap: 7px;
        margin: 12px 0;
      }

      .strez-beginner-days button {
        border: 1px solid #315064;
        background: #102235;
        color: #fff;
        border-radius: 8px;
        padding: 9px 5px;
        cursor: pointer;
      }

      .strez-beginner-days button.active {
        background: #38d9c2;
        color: #07111f;
        font-weight: bold;
      }

      .strez-quiz-question {
        border-bottom: 1px solid #315064;
        padding: 13px 0;
      }

      .strez-quiz-option {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        margin: 8px 12px 5px 0;
        cursor: pointer;
      }

      .strez-quiz-option input {
        accent-color: #38d9c2;
      }

      .strez-beginner-message {
        background: rgba(56,217,194,.12);
        border: 1px solid rgba(56,217,194,.35);
        padding: 12px;
        border-radius: 9px;
      }

      .strez-beginner-muted {
        color: #b5c6d3;
        font-size: 13px;
      }

      .strez-beginner-table {
        width: 100%;
        border-collapse: collapse;
        margin: 12px 0;
      }

      .strez-beginner-table th,
      .strez-beginner-table td {
        border: 1px solid #315064;
        padding: 9px;
        text-align: center;
      }

      .strez-beginner-table th {
        color: #38d9c2;
      }

      @media(max-width:600px) {
        #strez-beginner-arabic {
          padding: 12px;
        }

        .strez-beginner-toolbar {
          align-items: stretch;
        }

        .strez-beginner-select,
        .strez-beginner-button {
          width: 100%;
        }

        .strez-beginner-grid {
          grid-template-columns: repeat(2,minmax(0,1fr));
        }
      }

      @media print {
        body * {
          visibility: hidden !important;
        }

        #strez-beginner-arabic,
        #strez-beginner-arabic * {
          visibility: visible !important;
        }

        #strez-beginner-arabic {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          background: white;
          color: black;
        }

        #strez-beginner-arabic h2,
        #strez-beginner-arabic h3,
        #strez-beginner-arabic h4 {
          color: black;
        }

        .strez-beginner-toolbar,
        .strez-beginner-days {
          display: none !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function createContainer() {
    let container = $("#strez-beginner-arabic");

    if (container) return container;

    container = document.createElement("section");
    container.id = "strez-beginner-arabic";

    const learningEngine = $("#learning-engine");

    if (learningEngine && learningEngine.parentNode) {
      learningEngine.parentNode.insertBefore(container, learningEngine);
    } else {
      const main = $("main") || document.body;
      main.appendChild(container);
    }

    return container;
  }

  function renderLetterCards(weekNumber) {
    return getWeekLetters(weekNumber).map(letter => `
      <div class="strez-letter-card">
        <div class="strez-letter">${letter.letter}</div>
        <div class="strez-letter-name">${letter.name}</div>
        <div class="strez-beginner-muted">
          ${escapeHTML(t(letter.dots, letter.dotsFr))}
        </div>
      </div>
    `).join("");
  }

  function renderForms(weekNumber) {
    const rows = getWeekLetters(weekNumber).map(letter => `
      <tr>
        <td class="strez-arabic-practice">${letter.forms[0]}</td>
        <td class="strez-arabic-practice">${letter.forms[1]}</td>
        <td class="strez-arabic-practice">${letter.forms[2]}</td>
        <td class="strez-arabic-practice">${letter.forms[3]}</td>
      </tr>
    `).join("");

    return `
      <table class="strez-beginner-table">
        <thead>
          <tr>
            <th>${t("Isolated","Isolée")}</th>
            <th>${t("Initial","Initiale")}</th>
            <th>${t("Medial","Médiane")}</th>
            <th>${t("Final","Finale")}</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function renderArticulation(weekNumber) {
    return getWeekLetters(weekNumber).map(letter => `
      <div class="strez-beginner-panel">
        <strong class="strez-arabic-practice">${letter.letter}</strong>
        <strong>${letter.name}</strong>
        <p>${escapeHTML(t(letter.sound, letter.soundFr))}</p>
      </div>
    `).join("");
  }

  function renderQuiz() {
    return QUIZ.map((question, index) => `
      <div class="strez-quiz-question">
        <strong>${index + 1}. ${escapeHTML(t(question.q, question.qfr))}</strong>
        <div>
          ${question.a.map((answer, answerIndex) => `
            <label class="strez-quiz-option">
              <input
                type="radio"
                name="strez-beginner-q-${index}"
                value="${answerIndex}"
                data-question="${index}"
                ${quizAnswers[index] === answerIndex ? "checked" : ""}
              >
              <span class="strez-arabic-practice">${answer}</span>
            </label>
          `).join("")}
        </div>
      </div>
    `).join("");
  }

  function render() {
    const container = createContainer();
    const week = WEEK_DATA[selectedWeek];
    const weekNumber = selectedWeek + 1;
    const days = language === "fr" ? DAYS_FR : DAYS;
    const dayText = week.days[language][selectedDay];
    const letters = getWeekLetters(weekNumber);

    container.innerHTML = `
      <header>
        <h2>STREZLESS EDUCATION</h2>
        <h3>${t("BEGINNER ARABIC PROGRAMME","PROGRAMME D'ARABE — DÉBUTANT")}</h3>
        <p class="strez-beginner-muted">
          الْمَرْحَلَةُ الْمُبْتَدِئَةُ · 7 ${t("Weeks","Semaines")}
        </p>
      </header>

      <div class="strez-beginner-toolbar">
        <label>
          ${t("Language","Langue")}
          <select id="strez-beginner-language" class="strez-beginner-select">
            <option value="en" ${language === "en" ? "selected" : ""}>English</option>
            <option value="fr" ${language === "fr" ? "selected" : ""}>Français</option>
          </select>
        </label>

        <label>
          ${t("Select week","Choisir la semaine")}
          <select id="strez-beginner-week" class="strez-beginner-select">
            ${WEEK_DATA.map((item,index) => `
              <option value="${index}" ${index === selectedWeek ? "selected" : ""}>
                ${escapeHTML(item.title)}
              </option>
            `).join("")}
          </select>
        </label>

        <button class="strez-beginner-button" id="strez-beginner-print">
          ${t("Print lesson","Imprimer la leçon")}
        </button>
      </div>

      ${getProgressMessage()}

      <div class="strez-beginner-panel">
        <h3>${escapeHTML(week.title)}</h3>
        <p>${escapeHTML(week.objective)}</p>
        <p><strong>${t("Letters this week:","Lettres de cette semaine :")}</strong></p>
        <div class="strez-beginner-grid">${renderLetterCards(weekNumber)}</div>
      </div>

      <h3>${t("Weekly learning schedule","Programme hebdomadaire")}</h3>

      <div class="strez-beginner-days">
        ${days.map((day,index) => `
          <button
            data-day="${index}"
            class="${index === selectedDay ? "active" : ""}"
          >${day}</button>
        `).join("")}
      </div>

      <div class="strez-beginner-panel">
        <h3>${escapeHTML(days[selectedDay])}</h3>
        <p>${escapeHTML(dayText)}</p>
      </div>

      <div class="strez-beginner-panel">
        <h3>${t("Short vowel practice","Exercice sur les voyelles brèves")}</h3>
        <div class="strez-arabic-practice">
          ${week.drills.join("　")}
        </div>
        <p class="strez-beginner-muted">
          ${t("Practise fatḥah, kasrah and ḍammah.","Pratiquez la fatḥah, la kasrah et la ḍammah.")}
        </p>
      </div>

      <div class="strez-beginner-panel">
        <h3>${t("Sound combinations","Combinaisons sonores")}</h3>
        <div class="strez-arabic-practice">
          ${week.combinations.join("　")}
        </div>
        <p class="strez-beginner-muted">
          ${t(
            "These are pronunciation drills and are not necessarily real vocabulary.",
            "Ce sont des exercices de prononciation et pas nécessairement du vocabulaire réel."
          )}
        </p>
      </div>

      <div class="strez-beginner-panel">
        <h3>${t("Letter forms","Formes des lettres")}</h3>
        ${renderForms(weekNumber)}
        <p>${escapeHTML(week.joining)}</p>
      </div>

      <div class="strez-beginner-panel">
        <h3>${t("Articulation guidance","Guide d'articulation")}</h3>
        ${renderArticulation(weekNumber)}
        <p class="strez-beginner-muted">
          ${t(
            "A qualified Arabic teacher must listen to and approve student pronunciation.",
            "Un enseignant qualifié en arabe doit écouter et valider la prononciation de l'élève."
          )}
        </p>
      </div>

      <div class="strez-beginner-panel">
        <h3>${t("Weekly knowledge check","Test hebdomadaire")}</h3>
        <p>
          ${t(
            "Answer the 10 questions. A score of at least 8/10 is required before requesting teacher confirmation.",
            "Répondez aux 10 questions. Un score d'au moins 8/10 est requis avant de demander la validation de l'enseignant."
          )}
        </p>

        <div id="strez-beginner-quiz">
          ${renderQuiz()}
        </div>

        <button class="strez-beginner-button primary" id="strez-beginner-grade">
          ${t("Check answers","Vérifier les réponses")}
        </button>

        <p id="strez-beginner-quiz-result" aria-live="polite">
          ${quizScore === null ? "" : `${t("Your score:","Votre score :")} ${quizScore}/10`}
        </p>
      </div>

      <div class="strez-beginner-panel">
        <h3>${t("Teacher assessment","Évaluation de l'enseignant")}</h3>

        <label>
          <input type="checkbox" id="strez-beginner-oral">
          ${t("Teacher has checked oral pronunciation","L'enseignant a vérifié la prononciation orale")}
        </label>

        <br><br>

        <label>
          <input type="checkbox" id="strez-beginner-writing">
          ${t("Teacher has checked handwriting","L'enseignant a vérifié l'écriture")}
        </label>

        <p class="strez-beginner-muted">
          ${t(
            "These checkboxes are not secure proof of teacher identity. A protected teacher approval system is required before formal certification.",
            "Ces cases ne constituent pas une preuve sécurisée de l'identité de l'enseignant. Un système protégé de validation est nécessaire avant toute certification officielle."
          )}
        </p>

        <button class="strez-beginner-button primary" id="strez-beginner-save">
          ${t("Save weekly result","Enregistrer le résultat hebdomadaire")}
        </button>
      </div>

      <div class="strez-beginner-panel">
        <h3>${t("Weekly pass requirements","Conditions de réussite hebdomadaire")}</h3>
        <ul>
          <li>${t("At least 80/100 overall.","Au moins 80/100 au total.")}</li>
          <li>${t("At least 60% in every assessment section.","Au moins 60 % dans chaque section.")}</li>
          <li>${t("Teacher-confirmed pronunciation.","Prononciation validée par l'enseignant.")}</li>
          <li>${t("Teacher-confirmed handwriting.","Écriture validée par l'enseignant.")}</li>
        </ul>
        <p class="strez-beginner-muted">
          ${t(
            "The online knowledge check is only one part of assessment. It does not replace the full five-section teacher assessment.",
            "Le test en ligne n'est qu'une partie de l'évaluation. Il ne remplace pas l'évaluation complète en cinq sections par l'enseignant."
          )}
        </p>
      </div>
    `;

    attachEvents();
  }

  function attachEvents() {
    const container = $("#strez-beginner-arabic");
    if (!container) return;

    $("#strez-beginner-language", container)
      .addEventListener("change", event => {
        language = event.target.value;
        render();
      });

    $("#strez-beginner-week", container)
      .addEventListener("change", event => {
        selectedWeek = Number(event.target.value);
        selectedDay = 0;
        quizAnswers = {};
        quizScore = null;
        savedMessage = "";
        render();
      });

    $("#strez-beginner-print", container)
      .addEventListener("click", () => window.print());

    container.querySelectorAll("[data-day]").forEach(button => {
      button.addEventListener("click", () => {
        selectedDay = Number(button.dataset.day);
        render();
      });
    });

    container.querySelectorAll("[data-question]").forEach(input => {
      input.addEventListener("change", event => {
        const question = Number(event.target.dataset.question);
        quizAnswers[question] = Number(event.target.value);
      });
    });

    $("#strez-beginner-grade", container)
      .addEventListener("click", gradeQuiz);

    $("#strez-beginner-save", container)
      .addEventListener("click", saveResult);
  }

  function gradeQuiz() {
    if (Object.keys(quizAnswers).length !== QUIZ.length) {
      alert(t(
        "Please answer all 10 questions first.",
        "Veuillez d'abord répondre aux 10 questions."
      ));
      return;
    }

    quizScore = QUIZ.reduce((score, question, index) => {
      return score + (
        quizAnswers[index] === question.correct ? 1 : 0
      );
    }, 0);

    const result = $("#strez-beginner-quiz-result");

    if (result) {
      result.textContent =
        `${t("Your score:","Votre score :")} ${quizScore}/10 — ` +
        (quizScore >= 8
          ? t("You may request teacher confirmation.","Vous pouvez demander la validation de l'enseignant.")
          : t("Please revise and try again.","Veuillez réviser et réessayer."));
    }
  }

  async function saveResult() {
    const supabase = getSupabase();
    const user = getCurrentUser();

    if (!supabase) {
      alert(t(
        "Supabase connection was not found. Please check the existing education page setup.",
        "La connexion Supabase est introuvable. Vérifiez la configuration de la page Education."
      ));
      return;
    }

    if (!user || !user.id) {
      alert(t(
        "Please sign in to your student account before saving progress.",
        "Veuillez vous connecter à votre compte étudiant avant d'enregistrer votre progression."
      ));
      return;
    }

    if (quizScore === null) {
      alert(t(
        "Please complete and grade the knowledge check first.",
        "Veuillez d'abord terminer et corriger le test."
      ));
      return;
    }

    if (quizScore < 8) {
      alert(t(
        "You need at least 8/10. Revise and try again.",
        "Vous devez obtenir au moins 8/10. Révisez et réessayez."
      ));
      return;
    }

    const oral = $("#strez-beginner-oral");
    const writing = $("#strez-beginner-writing");

    if (!oral || !writing || !oral.checked || !writing.checked) {
      alert(t(
        "Teacher pronunciation and handwriting checks are required before saving a pass.",
        "La vérification de la prononciation et de l'écriture par l'enseignant est requise avant de valider la réussite."
      ));
      return;
    }

    const weekNumber = selectedWeek + 1;
    const courseId = COURSE_PREFIX + String(weekNumber).padStart(2, "0");

    if (weekNumber > 1) {
      const previousCourseId =
        COURSE_PREFIX + String(weekNumber - 1).padStart(2, "0");

      const previousResult = await supabase
        .from("education_progress")
        .select("completed")
        .eq("user_id", user.id)
        .eq("course_id", previousCourseId)
        .maybeSingle();

      if (previousResult.error) {
        console.error(previousResult.error);
        alert(t(
          "Could not verify the previous week's progress.",
          "Impossible de vérifier la progression de la semaine précédente."
        ));
        return;
      }

      if (!previousResult.data || previousResult.data.completed !== true) {
        alert(t(
          "Complete and pass the previous week before saving this week as passed.",
          "Terminez et réussissez la semaine précédente avant de valider celle-ci."
        ));
        return;
      }
    }

    const score = quizScore * 10;

    const attempt = {
      user_id: user.id,
      course_id: courseId,
      score: score,
      total_questions: 10,
      passed: true
    };

    const attemptResult = await supabase
      .from("education_assessment_attempts")
      .insert(attempt);

    if (attemptResult.error) {
      console.error(attemptResult.error);
      alert(t(
        "Could not save the assessment attempt. Check your Supabase table and security policies.",
        "Impossible d'enregistrer la tentative. Vérifiez la table Supabase et ses politiques de sécurité."
      ));
      return;
    }

    const progress = {
      user_id: user.id,
      course_id: courseId,
      progress_percent: 100,
      completed: true,
      updated_at: new Date().toISOString()
    };

    const progressResult = await supabase
      .from("education_progress")
      .upsert(progress, {
        onConflict: "user_id,course_id"
      });

    if (progressResult.error) {
      console.error(progressResult.error);
      alert(t(
        "The assessment was recorded, but progress could not be updated. Please contact your administrator.",
        "L'évaluation a été enregistrée, mais la progression n'a pas pu être mise à jour. Contactez l'administrateur."
      ));
      return;
    }

    savedMessage = t(
      `Week ${weekNumber} knowledge check saved. Teacher checks were marked complete.`,
      `Le test de la semaine ${weekNumber} a été enregistré. Les vérifications de l'enseignant ont été cochées.`
    );

    alert(savedMessage);
    render();
  }

  function initialize() {
    addStyles();

    const existingSelector = $("#explanationLanguage");

    if (existingSelector) {
      existingSelector.addEventListener("change", event => {
        if (event.target.value === "fr" || event.target.value === "en") {
          language = event.target.value;
          render();
        }
      });
    }

    createContainer();
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }

})();