
/* =====================================================
   STREZLESS EDUCATION — MULTILINGUAL CERTIFICATES
   Version 5.0

   English | French | Arabic | Hausa
   Optional private student photo
   Permanent certificate number
   Exact A4 landscape: 297 x 210 mm
   112 UNIQUE writing forms required

   SIGNATURES:
   Approved Founder / Director
   Approved Instructor
   Student's own signature, when available

   SECURITY:
   Official signatures loaded through restricted RPC.
   Student signature loaded from own account only.
===================================================== */

(function () {
  "use strict";

  if (window.__strezCertificatesV5) return;
  window.__strezCertificatesV5 = true;

  const BUCKET = "education-certificates";
  const SIGNATURE_BUCKET = "education-signatures";

  const REQUIRED = 112;
  const TOTAL_LETTERS = 28;
  const FORMS_PER_LETTER = 4;

  const LANG = {
    en: {
      title: "Certificate of Achievement",
      presented: "This certificate is proudly presented to",
      completed: "for successfully completing the",
      programme: "Foundation Writing Programme",
      date: "Date of completion",
      number: "Certificate Number",
      choose: "Certificate language",
      name: "Student's full name",
      placeholder: "Enter your full name",
      issue: "Issue / Update Certificate",
      photo: "Student photograph (optional)",
      upload: "Upload Photo",
      save: "Print / Save as PDF",
      progress: "Foundation progress",
      ready: "Your certificate is ready!",
      eligible: "Congratulations! You have completed all 112 unique writing forms.",
      incomplete: "Complete all 112 unique writing forms across the four foundation weeks.",
      login: "Please sign in to receive your certificate.",
      photoHint: "JPG, PNG or WebP. Maximum 5 MB.",
      tagline: "Learn • Practise • Achieve",
      powered: "Powered by STREZLESS AI",
      completedForms: "unique forms completed",
      founderSignature: "Founder / Director",
      instructorSignature: "Instructor",
      studentSignature: "Student",
      signaturePending: "Signature not available",
      signatureNote: "Official signatures are verified and approved by STREZLESS Education."
    },

    fr: {
      title: "Certificat de réussite",
      presented: "Ce certificat est fièrement décerné à",
      completed: "pour avoir terminé avec succès le",
      programme: "Programme fondamental d'écriture",
      date: "Date de réussite",
      number: "Numéro du certificat",
      choose: "Langue du certificat",
      name: "Nom complet de l'élève",
      placeholder: "Saisissez votre nom complet",
      issue: "Émettre / Modifier le certificat",
      photo: "Photo de l'élève (facultative)",
      upload: "Ajouter une photo",
      save: "Imprimer / Enregistrer en PDF",
      progress: "Progression fondamentale",
      ready: "Votre certificat est prêt !",
      eligible: "Félicitations ! Vous avez terminé les 112 formes d'écriture uniques.",
      incomplete: "Terminez les 112 formes d'écriture uniques des quatre semaines fondamentales.",
      login: "Veuillez vous connecter pour recevoir votre certificat.",
      photoHint: "JPG, PNG ou WebP. Maximum 5 Mo.",
      tagline: "Apprendre • Pratiquer • Réussir",
      powered: "Propulsé par STREZLESS AI",
      completedForms: "formes uniques terminées",
      founderSignature: "Fondateur / Directeur",
      instructorSignature: "Instructeur",
      studentSignature: "Élève",
      signaturePending: "Signature non disponible",
      signatureNote: "Les signatures officielles sont vérifiées et approuvées par STREZLESS Education."
    },

    ar: {
      title: "شهادة إنجاز",
      presented: "تُمنح هذه الشهادة بكل فخر إلى",
      completed: "وذلك لإتمام",
      programme: "برنامج التأسيس في الكتابة بنجاح",
      date: "تاريخ الإنجاز",
      number: "رقم الشهادة",
      choose: "لغة الشهادة",
      name: "الاسم الكامل للطالب",
      placeholder: "أدخل اسمك الكامل",
      issue: "إصدار / تحديث الشهادة",
      photo: "صورة الطالب (اختيارية)",
      upload: "رفع الصورة",
      save: "طباعة / حفظ بصيغة PDF",
      progress: "التقدم في التأسيس",
      ready: "شهادتك جاهزة!",
      eligible: "تهانينا! لقد أكملت أشكال الكتابة الـ112 الفريدة.",
      incomplete: "أكمل أشكال الكتابة الـ112 الفريدة خلال الأسابيع التأسيسية الأربعة.",
      login: "يرجى تسجيل الدخول للحصول على شهادتك.",
      photoHint: "JPG أو PNG أو WebP. الحد الأقصى 5 ميغابايت.",
      tagline: "تعلّم • تدرّب • أنجز",
      powered: "بدعم من STREZLESS AI",
      completedForms: "شكلًا فريدًا مكتملًا",
      founderSignature: "المؤسس / المدير",
      instructorSignature: "المعلّم",
      studentSignature: "الطالب",
      signaturePending: "التوقيع غير متوفر",
      signatureNote: "التوقيعات الرسمية معتمدة وموثقة من STREZLESS Education."
    },

    ha: {
      title: "Takardar Shaidar Nasara",
      presented: "An bayar da wannan takarda cikin alfahari ga",
      completed: "saboda kammala",
      programme: "Shirin Horon Rubutu na Farko",
      date: "Ranar kammalawa",
      number: "Lambar takardar shaida",
      choose: "Harshen takardar shaida",
      name: "Cikakken sunan ɗalibi",
      placeholder: "Shigar da cikakken sunanka",
      issue: "Samar / Sabunta Takarda",
      photo: "Hoton ɗalibi (ba dole ba)",
      upload: "Ɗora hoto",
      save: "Buga / Ajiye a PDF",
      progress: "Ci gaban karatu",
      ready: "Takardar shaidarka ta shirya!",
      eligible: "Murna! Ka kammala nau'ikan rubutu 112 na musamman.",
      incomplete: "Kammala nau'ikan rubutu 112 na musamman a cikin makonni huɗu na farko.",
      login: "Da fatan ka shiga domin samun takardar shaidarka.",
      photoHint: "JPG, PNG ko WebP. Matsakaicin 5 MB.",
      tagline: "Koyi • Yi Aiki • Cimma Nasara",
      powered: "STREZLESS AI ne ke tallafawa",
      completedForms: "nau'ikan rubutu na musamman da aka kammala",
      founderSignature: "Wanda ya kafa / Darakta",
      instructorSignature: "Malami",
      studentSignature: "Ɗalibi",
      signaturePending: "Ba a samu sa hannu ba",
      signatureNote: "STREZLESS Education ta tantance kuma ta amince da sa hannun hukuma."
    }
  };

  let language = "en";
  let certificate = null;
  let photoPath = "";
  let photoUrl = "";

  let officialSignatures = {
    founder: "",
    instructor: "",
    student: ""
  };

  let busy = false;
  let lastContextKey = "";

  function getContext() {
    let user = null;
    let client = null;
    let pathway = "msa";

    try {
      if (typeof currentUser !== "undefined") {
        user = currentUser;
      }
    } catch (e) {}

    try {
      if (typeof supabaseClient !== "undefined") {
        client = supabaseClient;
      }
    } catch (e) {}

    try {
      if (typeof activePathway !== "undefined") {
        pathway = activePathway;
      }
    } catch (e) {}

    if (pathway !== "quran") pathway = "msa";

    return { user, client, pathway };
  }

  function t(key) {
    return LANG[language][key] || LANG.en[key] || key;
  }

  function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function dateText(value) {
    const date = new Date(value || Date.now());

    const locale = {
      en: "en",
      fr: "fr-FR",
      ar: "ar",
      ha: "ha"
    }[language];

    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(date);
  }

  function addStyles() {
    if (document.getElementById("strez-cert-styles")) return;

    const style = document.createElement("style");
    style.id = "strez-cert-styles";

    style.textContent = `
      #strez-certificate {
        margin:24px 0;
        padding:20px;
        border-radius:18px;
        background:#0b1b2b;
        color:#f4f7fa;
        border:1px solid #286b6b;
      }

      #strez-certificate * {
        box-sizing:border-box;
      }

      #strez-certificate input,
      #strez-certificate select {
        display:block;
        width:100%;
        max-width:520px;
        padding:13px;
        margin:9px 0;
        border-radius:9px;
        border:1px solid #567080;
        background:#07111f;
        color:white;
        font-size:16px;
      }

      #strez-certificate button {
        padding:12px 17px;
        margin:7px 5px 7px 0;
        border:0;
        border-radius:9px;
        background:#38d9c2;
        color:#07111f;
        font-weight:bold;
        cursor:pointer;
      }

      #strez-certificate button:disabled {
        opacity:.55;
        cursor:not-allowed;
      }

      #strez-certificate .gold {
        background:#e8bd63;
      }

      #strez-certificate .muted {
        color:#b8c9d6;
        line-height:1.6;
      }

      #strez-certificate .message {
        padding:12px;
        margin:12px 0;
        border-radius:9px;
        background:#123b3b;
        color:#d6fff6;
      }

      #strez-certificate .bar {
        height:12px;
        background:#293c4d;
        border-radius:20px;
        overflow:hidden;
        margin:12px 0;
      }

      #strez-certificate .fill {
        height:100%;
        background:linear-gradient(90deg,#38d9c2,#e8bd63);
        transition:width .3s ease;
      }

      #strez-certificate .preview {
        overflow-x:auto;
        background:#f6f1e5;
        padding:12px;
        margin-top:20px;
      }

      #strez-certificate .paper {
        width:100%;
        min-width:540px;
        aspect-ratio:297 / 210;
        position:relative;
        padding:4%;
        border:8px double #b9954c;
        outline:2px solid #167d78;
        outline-offset:-15px;
        background:#fbf8ef;
        color:#172c40;
        text-align:center;
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        font-family:Georgia,serif;
      }

      #strez-certificate .paper:before,
      #strez-certificate .paper:after {
        content:"✦ ❖ ✦ ❖ ✦";
        position:absolute;
        left:15px;
        right:15px;
        color:#b9954c;
        letter-spacing:8px;
      }

      #strez-certificate .paper:before {
        top:12px;
      }

      #strez-certificate .paper:after {
        bottom:12px;
      }

      #strez-certificate .logo {
        width:62px;
        height:62px;
        flex-shrink:0;
      }

      #strez-certificate .award {
        color:#167d78;
        font:bold 12px Arial;
        letter-spacing:3px;
        margin-top:3px;
      }

      #strez-certificate .cert-title {
        font-size:clamp(20px,4vw,32px);
        color:#17334b;
        margin:8px;
      }

      #strez-certificate .student-name {
        font-size:clamp(19px,3vw,29px);
        font-weight:bold;
        color:#96722f;
        border-bottom:1px solid #b9954c;
        padding:8px;
        overflow-wrap:anywhere;
        max-width:85%;
      }

      #strez-certificate .course {
        line-height:1.5;
        margin:8px 0;
      }

      #strez-certificate .seal {
        width:54px;
        height:54px;
        border:3px double #b9954c;
        border-radius:50%;
        display:grid;
        place-items:center;
        color:#a17b35;
        font-size:23px;
        margin:5px;
        flex-shrink:0;
      }

      #strez-certificate .portrait {
        position:absolute;
        right:28px;
        top:28px;
        width:72px;
        height:86px;
        object-fit:cover;
        border:3px solid #b9954c;
      }

      #strez-certificate .signature-row {
        width:82%;
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:18px;
        margin:8px auto 5px;
        align-items:end;
      }

      #strez-certificate .signature-cell {
        min-width:0;
        text-align:center;
        color:#172c40;
        font:11px Arial,sans-serif;
      }

      #strez-certificate .signature-image-box {
        height:47px;
        display:flex;
        align-items:center;
        justify-content:center;
        border-bottom:1px solid #a88a4c;
        margin-bottom:5px;
      }

      #strez-certificate .signature-image {
        max-width:100%;
        max-height:44px;
        object-fit:contain;
      }

      #strez-certificate .signature-empty {
        font-size:9px;
        color:#8a8a8a;
      }

      #strez-certificate .signature-label {
        font-weight:bold;
        line-height:1.3;
      }

      #strez-certificate .signature-note {
        font:9px Arial,sans-serif;
        color:#64748b;
        margin:4px 0;
      }

      #strez-certificate .foot {
        font:10px Arial;
        color:#64748b;
        line-height:1.5;
        margin-top:5px;
      }

      #strez-certificate [dir="rtl"] {
        font-family:Tahoma,Arial,sans-serif;
      }

      @media(max-width:600px) {
        #strez-certificate .paper {
          min-width:540px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function getPanel() {
    const host = document.getElementById("lessonContent");
    if (!host || !host.parentElement) return null;

    let panel = document.getElementById("strez-certificate");

    if (!panel) {
      panel = document.createElement("section");
      panel.id = "strez-certificate";
    }

    // Keep the certificate outside the writing-aid area.
    if (
      panel.parentElement !== host.parentElement ||
      panel.previousElementSibling !== host
    ) {
      host.insertAdjacentElement("afterend", panel);
    }

    return panel;
  }

  function showMessage(text) {
    const box = document.querySelector(
      "#strez-certificate .message"
    );

    if (box) {
      box.textContent = text || "";
      box.hidden = !text;
    }
  }

  /*
    COUNTS DISTINCT WRITING FORMS ONLY.

    Valid keys:
    0-0 through 27-3

    Repeated forms across different weeks
    are counted only once.
  */

  function collectUniqueForms(rows) {
    const uniqueForms = new Set();

    (rows || []).forEach(row => {
      if (!Array.isArray(row.completed_forms)) return;

      row.completed_forms.forEach(value => {
        if (typeof value !== "string") return;

        const match = value.match(/^(\d{1,2})-(\d)$/);

        if (!match) return;

        const letterIndex = Number(match[1]);
        const formIndex = Number(match[2]);

        if (
          letterIndex < 0 ||
          letterIndex >= TOTAL_LETTERS ||
          formIndex < 0 ||
          formIndex >= FORMS_PER_LETTER
        ) {
          return;
        }

        uniqueForms.add(letterIndex + "-" + formIndex);
      });
    });

    return uniqueForms.size;
  }

  async function loadProgress(client, user, pathway) {
    const result = await client
      .from("education_writing_progress")
      .select("completed_forms")
      .eq("user_id", user.id)
      .eq("pathway", pathway)
      .gte("week_index", 0)
      .lte("week_index", 3);

    if (result.error) throw result.error;

    return collectUniqueForms(result.data);
  }

  async function loadCertificate(client, user, pathway) {
    const result = await client
      .from("education_writing_certificates")
      .select("*")
      .eq("user_id", user.id)
      .eq("pathway", pathway)
      .maybeSingle();

    if (result.error) throw result.error;

    return result.data;
  }

  async function loadPhoto(client, path) {
    if (!path) return "";

    const result = await client.storage
      .from(BUCKET)
      .createSignedUrl(path, 3600);

    if (result.error) throw result.error;

    return result.data.signedUrl;
  }

  /*
    LOAD APPROVED OFFICIAL SIGNATURES.

    This RPC exposes only approved official paths.
    Signed URLs are created against the private bucket.

    The student signature is queried only for the
    currently signed-in student's own user ID.
  */

  async function loadSignatures(client, user) {
    const output = {
      founder: "",
      instructor: "",
      student: ""
    };

    const official = await client.rpc(
      "get_education_official_signatures"
    );

    if (official.error) {
      console.error(
        "Official signature lookup failed:",
        official.error
      );
    } else {
      for (const item of (official.data || [])) {
        if (
          !item.signature_path ||
          !["founder", "instructor"].includes(item.signature_type)
        ) {
          continue;
        }

        const signed = await client.storage
          .from(SIGNATURE_BUCKET)
          .createSignedUrl(item.signature_path, 3600);

        if (signed.error) {
          console.error(
            "Official signature URL failed:",
            item.signature_type,
            signed.error
          );
          continue;
        }

        output[item.signature_type] = signed.data.signedUrl;
      }
    }

    // A student can retrieve only their own signature row.
    const studentResult = await client
      .from("education_signatures")
      .select("signature_path,is_approved")
      .eq("user_id", user.id)
      .eq("signature_type", "student")
      .maybeSingle();

    if (studentResult.error) {
      console.error(
        "Student signature lookup failed:",
        studentResult.error
      );
    } else if (
      studentResult.data &&
      studentResult.data.is_approved &&
      studentResult.data.signature_path
    ) {
      const signed = await client.storage
        .from(SIGNATURE_BUCKET)
        .createSignedUrl(
          studentResult.data.signature_path,
          3600
        );

      if (signed.error) {
        console.error(
          "Student signature URL failed:",
          signed.error
        );
      } else {
        output.student = signed.data.signedUrl;
      }
    }

    return output;
  }

  function logo() {
    return `
      <svg class="logo" viewBox="0 0 150 150"
        xmlns="http://www.w3.org/2000/svg">
        <circle cx="75" cy="75" r="69" fill="#071a2c"
          stroke="#d9ad55" stroke-width="3"/>
        <circle cx="75" cy="75" r="61" fill="none"
          stroke="#38d9c2" stroke-width="2"/>
        <path d="M30 65Q52 53 73 70V108Q51 91 30 101Z"
          fill="#f8f4e9" stroke="#38d9c2" stroke-width="3"/>
        <path d="M120 65Q98 53 77 70V108Q99 91 120 101Z"
          fill="#f8f4e9" stroke="#38d9c2" stroke-width="3"/>
        <path d="M75 70V108" stroke="#d9ad55" stroke-width="3"/>
        <path d="M75 16L81 33L99 34L85 46L90 64L75 53L60 64L65 46L51 34L69 33Z"
          fill="#e8bd63"/>
      </svg>
    `;
  }

  function signatureCell(label, url) {
    const image = url
      ? `
        <img
          class="signature-image"
          src="${safe(url)}"
          alt="${safe(label)}"
        >
      `
      : `
        <span class="signature-empty">
          ${safe(t("signaturePending"))}
        </span>
      `;

    return `
      <div class="signature-cell">
        <div class="signature-image-box">
          ${image}
        </div>
        <div class="signature-label">
          ${safe(label)}
        </div>
      </div>
    `;
  }

  function renderForm(panel, eligible) {
    const controls = panel.querySelector("#cert-controls");

    controls.innerHTML = `
      <label>
        <strong>${t("choose")}</strong>
      </label>

      <select id="cert-language">
        ${Object.keys(LANG).map(code => `
          <option value="${code}"
            ${code === language ? "selected" : ""}>
            ${({
              en:"English",
              fr:"Français",
              ar:"العربية",
              ha:"Hausa"
            })[code]}
          </option>
        `).join("")}
      </select>

      ${eligible || certificate ? `
        <label>
          <strong>${t("name")}</strong>
        </label>

        <input
          id="cert-name"
          maxlength="120"
          placeholder="${t("placeholder")}"
          value="${safe(certificate ? certificate.full_name : "")}"
        >

        <label>
          <strong>${t("photo")}</strong>
        </label>

        <p class="muted">${t("photoHint")}</p>

        <input
          id="cert-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        >

        <button id="cert-upload" class="gold">
          ${t("upload")}
        </button>

        <button id="cert-issue">
          ${t("issue")}
        </button>
      ` : `
        <p class="muted">${t("incomplete")}</p>
      `}
    `;

    panel.querySelector("#cert-language").onchange = function () {
      language = this.value;
      refresh();
    };

    const upload = panel.querySelector("#cert-upload");

    if (upload) {
      upload.onclick = uploadPhoto;
    }

    const issue = panel.querySelector("#cert-issue");

    if (issue) {
      issue.onclick = issueCertificate;
    }
  }

  async function issueCertificate() {
    const ctx = getContext();
    const panel = getPanel();

    if (!ctx.user || !ctx.client || !panel) {
      showMessage(t("login"));
      return;
    }

    const input = panel.querySelector("#cert-name");
    if (!input) return;

    const fullName = input.value.trim().replace(/\s+/g, " ");

    if (fullName.length < 3 || fullName.length > 120) {
      showMessage(
        "Please enter your full name (3–120 characters)."
      );
      return;
    }

    const button = panel.querySelector("#cert-issue");
    button.disabled = true;

    try {
      const total = await loadProgress(
        ctx.client,
        ctx.user,
        ctx.pathway
      );

      if (total < REQUIRED) {
        showMessage(t("incomplete"));
        await refresh();
        return;
      }

      const result = await ctx.client.rpc(
        "issue_education_writing_certificate",
        {
          p_pathway: ctx.pathway,
          p_full_name: fullName
        }
      );

      if (result.error) throw result.error;

      certificate = Array.isArray(result.data)
        ? result.data[0]
        : result.data;

      if (!certificate || !certificate.certificate_number) {
        throw new Error(
          "Certificate information was not returned."
        );
      }

      photoPath = certificate.student_photo_path || "";

      photoUrl = await loadPhoto(
        ctx.client,
        photoPath
      );

      await refresh();

      showMessage(t("ready"));

    } catch (error) {
      console.error(error);

      showMessage(
        error.message || "Unable to issue certificate."
      );

      if (button) button.disabled = false;
    }
  }

  async function uploadPhoto() {
    const ctx = getContext();
    const panel = getPanel();

    if (!ctx.user || !ctx.client || !panel) {
      showMessage(t("login"));
      return;
    }

    const input = panel.querySelector("#cert-photo");
    const file = input && input.files
      ? input.files[0]
      : null;

    if (!certificate) {
      showMessage(
        "Please issue your certificate before uploading a photo."
      );
      return;
    }

    if (!file) {
      showMessage(t("photoHint"));
      return;
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      showMessage(t("photoHint"));
      return;
    }

    const button = panel.querySelector("#cert-upload");
    button.disabled = true;

    try {
      const extension =
        file.type === "image/png" ? "png" :
        file.type === "image/webp" ? "webp" :
        "jpg";

      const path =
        ctx.user.id + "/" +
        ctx.pathway +
        "/student-photo." +
        extension;

      const uploaded = await ctx.client.storage
        .from(BUCKET)
        .upload(path, file, {
          upsert: true,
          contentType: file.type
        });

      if (uploaded.error) throw uploaded.error;

      const saved = await ctx.client.rpc(
        "update_education_certificate_photo",
        {
          p_pathway: ctx.pathway,
          p_photo_path: path
        }
      );

      if (saved.error) throw saved.error;

      photoPath = path;

      photoUrl = await loadPhoto(
        ctx.client,
        path
      );

      certificate.student_photo_path = path;

      await refresh();

      showMessage("Your photograph has been updated.");

    } catch (error) {
      console.error(error);

      showMessage(
        error.message || "Photo upload failed."
      );

    } finally {
      const currentButton = document.querySelector(
        "#strez-certificate #cert-upload"
      );

      if (currentButton) {
        currentButton.disabled = false;
      }
    }
  }

  function renderCertificate(panel, pathway) {
    const area = panel.querySelector("#cert-preview");

    if (!certificate) {
      area.innerHTML = "";
      return;
    }

    const course = pathway === "quran"
      ? ({
          en:"Quran Reading Foundation",
          fr:"Formation fondamentale à la lecture du Coran",
          ar:"تأسيس قراءة القرآن الكريم",
          ha:"Horon Farko na Karatun Alƙur'ani"
        })[language]
      : ({
          en:"Modern Standard Arabic Foundation",
          fr:"Formation fondamentale en arabe moderne standard",
          ar:"تأسيس اللغة العربية الفصحى الحديثة",
          ha:"Horon Farko na Larabci na Zamani"
        })[language];

    const photo = photoUrl
      ? `
        <img
          class="portrait"
          src="${safe(photoUrl)}"
          alt="Student photo"
        >
      `
      : "";

    const signatures = `
      <div class="signature-row">
        ${signatureCell(
          t("founderSignature"),
          officialSignatures.founder
        )}

        ${signatureCell(
          t("instructorSignature"),
          officialSignatures.instructor
        )}

        ${signatureCell(
          t("studentSignature"),
          officialSignatures.student
        )}
      </div>

      <div class="signature-note">
        ${safe(t("signatureNote"))}
      </div>
    `;

    area.innerHTML = `
      <div class="preview">
        <article
          class="paper"
          id="strez-print"
          dir="${language === "ar" ? "rtl" : "ltr"}"
        >
          ${photo}

          ${logo()}

          <div class="award">
            STREZLESS EDUCATION
          </div>

          <h2 class="cert-title">
            ${t("title")}
          </h2>

          <p>${t("presented")}</p>

          <div class="student-name">
            ${safe(certificate.full_name)}
          </div>

          <p class="course">
            ${t("completed")}<br>
            <strong>${safe(course)}</strong><br>
            ${t("programme")}
          </p>

          <div class="seal">✦</div>

          <p>
            ${t("date")}:
            ${safe(dateText(certificate.completed_at))}
          </p>

          ${signatures}

          <div class="foot">
            ${t("number")}:
            ${safe(certificate.certificate_number)}
            <br>
            ${t("tagline")}
            <br>
            ${t("powered")}
          </div>
        </article>
      </div>

      <button class="gold" id="cert-print">
        ${t("save")}
      </button>
    `;

    panel.querySelector("#cert-print").onclick =
      printCertificate;
  }

  function printCertificate() {
    const paper = document.querySelector("#strez-print");

    if (!paper) return;

    const win = window.open("", "_blank");

    if (!win) {
      alert(
        "Please allow pop-ups to print your certificate."
      );
      return;
    }

    const copy = paper.cloneNode(true);

    win.document.open();

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>STREZLESS Education Certificate</title>

        <style>
          * {
            box-sizing:border-box;
          }

          @page {
            size:297mm 210mm;
            margin:0;
          }

          html,
          body {
            width:297mm;
            height:210mm;
            margin:0;
            padding:0;
            overflow:hidden;
            background:#fbf8ef;
          }

          .paper {
            width:297mm;
            height:210mm;
            padding:12mm 15mm;
            margin:0;
            border:8px double #b9954c;
            outline:2px solid #167d78;
            outline-offset:-15px;
            background:#fbf8ef;
            color:#172c40;
            text-align:center;
            display:flex;
            flex-direction:column;
            align-items:center;
            justify-content:center;
            font-family:Georgia,serif;
            position:relative;
            overflow:hidden;
          }

          .paper:before,
          .paper:after {
            content:"✦ ❖ ✦ ❖ ✦";
            position:absolute;
            left:15px;
            right:15px;
            color:#b9954c;
            letter-spacing:8px;
          }

          .paper:before {
            top:12px;
          }

          .paper:after {
            bottom:12px;
          }

          .logo {
            width:62px;
            height:62px;
            flex-shrink:0;
          }

          .award {
            color:#167d78;
            font:bold 12px Arial;
            letter-spacing:3px;
            margin-top:3px;
          }

          .cert-title {
            font-size:32px;
            color:#17334b;
            margin:8px;
          }

          .student-name {
            font-size:29px;
            font-weight:bold;
            color:#96722f;
            border-bottom:1px solid #b9954c;
            padding:8px;
            max-width:85%;
            overflow-wrap:anywhere;
          }

          .course {
            line-height:1.5;
            margin:8px 0;
          }

          .seal {
            width:54px;
            height:54px;
            border:3px double #b9954c;
            border-radius:50%;
            display:grid;
            place-items:center;
            color:#a17b35;
            font-size:23px;
            margin:5px;
            flex-shrink:0;
          }

          .portrait {
            position:absolute;
            right:28px;
            top:28px;
            width:72px;
            height:86px;
            object-fit:cover;
            border:3px solid #b9954c;
          }

          .signature-row {
            width:82%;
            display:grid;
            grid-template-columns:repeat(3,minmax(0,1fr));
            gap:18px;
            margin:8px auto 5px;
            align-items:end;
          }

          .signature-cell {
            min-width:0;
            text-align:center;
            color:#172c40;
            font:11px Arial,sans-serif;
          }

          .signature-image-box {
            height:47px;
            display:flex;
            align-items:center;
            justify-content:center;
            border-bottom:1px solid #a88a4c;
            margin-bottom:5px;
          }

          .signature-image {
            max-width:100%;
            max-height:44px;
            object-fit:contain;
          }

          .signature-empty {
            font-size:9px;
            color:#8a8a8a;
          }

          .signature-label {
            font-weight:bold;
            line-height:1.3;
          }

          .signature-note {
            font:9px Arial,sans-serif;
            color:#64748b;
            margin:4px 0;
          }

          .foot {
            font:10px Arial;
            color:#64748b;
            line-height:1.5;
            margin-top:5px;
          }

          [dir="rtl"] {
            font-family:Tahoma,Arial,sans-serif;
          }

          @media print {
            html,
            body {
              width:297mm;
              height:210mm;
            }

            .paper {
              page-break-after:avoid;
              break-after:avoid;
            }
          }
        </style>
      </head>

      <body>
        ${copy.outerHTML}

        <script>
          window.onload = function () {
            const images = Array.from(
              document.images
            );

            Promise.all(
              images.map(function (img) {
                if (img.complete) return Promise.resolve();

                return new Promise(function (resolve) {
                  img.onload = resolve;
                  img.onerror = resolve;
                });
              })
            ).then(function () {
              setTimeout(function () {
                window.print();
              }, 400);
            });
          };
        <\/script>
      </body>
      </html>
    `);

    win.document.close();
  }

  async function refresh() {
    if (busy) return;

    const panel = getPanel();
    if (!panel) return;

    const ctx = getContext();

    panel.innerHTML = `
      <div style="color:#38d9c2;font-weight:bold">
        STREZLESS EDUCATION
      </div>

      <h2>🎓 Graduation & Certificate</h2>

      <p class="muted">
        Complete the four foundation weeks to earn your certificate.
      </p>

      <strong>${t("progress")}</strong>

      <div class="bar">
        <div class="fill" id="cert-fill"></div>
      </div>

      <div id="cert-count" class="muted">
        ${t("progress")}
      </div>

      <div class="message" id="cert-message" hidden></div>

      <div id="cert-controls"></div>

      <div id="cert-preview"></div>

      <p class="muted">
        ${t("tagline")}<br>
        ${t("powered")}
      </p>
    `;

    if (!ctx.user || !ctx.client) {
      certificate = null;
      photoPath = "";
      photoUrl = "";

      officialSignatures = {
        founder: "",
        instructor: "",
        student: ""
      };

      panel.querySelector("#cert-controls").textContent =
        t("login");

      return;
    }

    busy = true;

    try {
      const total = await loadProgress(
        ctx.client,
        ctx.user,
        ctx.pathway
      );

      panel.querySelector("#cert-count").textContent =
        total + " / " + REQUIRED +
        " — " + t("completedForms");

      panel.querySelector("#cert-fill").style.width =
        Math.min(total / REQUIRED * 100, 100) + "%";

      certificate = await loadCertificate(
        ctx.client,
        ctx.user,
        ctx.pathway
      );

      photoPath = certificate
        ? certificate.student_photo_path || ""
        : "";

      photoUrl = photoPath
        ? await loadPhoto(ctx.client, photoPath)
        : "";

      officialSignatures = await loadSignatures(
        ctx.client,
        ctx.user
      );

      renderForm(panel, total >= REQUIRED);

      renderCertificate(panel, ctx.pathway);

      if (certificate) {
        showMessage(t("ready"));
      } else if (total >= REQUIRED) {
        showMessage(t("eligible"));
      } else {
        showMessage(t("incomplete"));
      }

    } catch (error) {
      console.error(
        "Certificate loading error:",
        error
      );

      showMessage(
        "Unable to load certificate information. Please refresh."
      );

    } finally {
      busy = false;
    }
  }

  function start() {
    addStyles();
    refresh();

    const host = document.getElementById("lessonContent");

    if (host && host.parentElement) {
      const stableParent = host.parentElement;

      const observer = new MutationObserver(() => {
        const currentHost =
          document.getElementById("lessonContent");

        const panel =
          document.getElementById("strez-certificate");

        if (
          currentHost &&
          currentHost.parentElement &&
          (!panel || !panel.isConnected)
        ) {
          refresh();
        }
      });

      observer.observe(stableParent, {
        childList:true,
        subtree:true
      });
    }

    window.setInterval(() => {
      const ctx = getContext();

      const key =
        (ctx.user ? ctx.user.id : "guest") +
        ":" + ctx.pathway;

      if (key !== lastContextKey) {
        lastContextKey = key;
        refresh();
      }
    }, 2000);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      start
    );
  } else {
    start();
  }

})();
