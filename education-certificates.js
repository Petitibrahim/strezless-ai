
/* =========================================================
   STREZLESS EDUCATION — GRADUATION & CERTIFICATES
   Foundation completion: 112 writing forms across weeks 1–4
   Pathways: Modern Standard Arabic (msa) and Quran (quran)
   ========================================================= */

(function () {
  "use strict";

  if (window.__strezlessCertificatesV1) return;
  window.__strezlessCertificatesV1 = true;

  const TABLE_PROGRESS = "education_writing_progress";
  const TABLE_CERTIFICATES = "education_writing_certificates";
  const REQUIRED_FORMS = 112;

  let lastContextKey = "";
  let refreshTimer = null;
  let observer = null;
  let isLoading = false;

  function getContext() {
    let user = null;
    let client = null;
    let pathway = "msa";

    try {
      if (typeof currentUser !== "undefined") user = currentUser;
    } catch (e) {}

    try {
      if (typeof supabaseClient !== "undefined") client = supabaseClient;
    } catch (e) {}

    try {
      if (typeof activePathway !== "undefined" && activePathway) {
        pathway = activePathway;
      }
    } catch (e) {}

    if (pathway !== "msa" && pathway !== "quran") pathway = "msa";

    return { user, client, pathway };
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[char];
    });
  }

  function pathwayName(pathway) {
    return pathway === "quran"
      ? "Quran Reading Foundation"
      : "Modern Standard Arabic Foundation";
  }

  function formatDate(value) {
    const date = value ? new Date(value) : new Date();

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  function addStyles() {
    if (document.getElementById("strez-cert-styles")) return;

    const style = document.createElement("style");
    style.id = "strez-cert-styles";

    style.textContent = `
      #strez-certificate-panel {
        margin: 24px 0;
        padding: 20px;
        border: 1px solid rgba(56,217,194,.35);
        border-radius: 18px;
        background: linear-gradient(145deg,#101f32,#07111f);
        color: #eef6ff;
        font-family: inherit;
        box-sizing: border-box;
      }

      #strez-certificate-panel * {
        box-sizing: border-box;
      }

      #strez-certificate-panel h2,
      #strez-certificate-panel h3 {
        color: #ffffff;
        margin-top: 0;
      }

      #strez-certificate-panel .strez-cert-subtitle {
        color: #b9c9d9;
        line-height: 1.6;
      }

      #strez-certificate-panel .strez-cert-progress {
        height: 12px;
        border-radius: 20px;
        overflow: hidden;
        background: #26394c;
        margin: 12px 0;
      }

      #strez-certificate-panel .strez-cert-progress-fill {
        height: 100%;
        width: 0%;
        border-radius: inherit;
        background: linear-gradient(90deg,#38d9c2,#e8bd63);
        transition: width .3s ease;
      }

      #strez-certificate-panel .strez-cert-count {
        color: #38d9c2;
        font-weight: 800;
      }

      #strez-certificate-panel .strez-cert-input {
        display: block;
        width: 100%;
        max-width: 520px;
        padding: 13px 14px;
        margin: 10px 0;
        border-radius: 10px;
        border: 1px solid #496176;
        background: #081421;
        color: white;
        font-size: 16px;
      }

      #strez-certificate-panel .strez-cert-button {
        border: 0;
        border-radius: 10px;
        padding: 12px 18px;
        margin: 7px 7px 7px 0;
        background: #38d9c2;
        color: #07111f;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
      }

      #strez-certificate-panel .strez-cert-button.secondary {
        background: #e8bd63;
      }

      #strez-certificate-panel .strez-cert-button:disabled {
        opacity: .55;
        cursor: not-allowed;
      }

      #strez-certificate-panel .strez-cert-message {
        padding: 11px 13px;
        border-radius: 9px;
        background: rgba(56,217,194,.09);
        color: #c8fff5;
        line-height: 1.5;
        margin: 12px 0;
      }

      #strez-certificate-panel .strez-cert-error {
        background: rgba(255,90,90,.12);
        color: #ffd0d0;
      }

      #strez-certificate-panel .strez-certificate-preview {
        margin-top: 20px;
        padding: 16px;
        border: 1px solid rgba(232,189,99,.5);
        border-radius: 14px;
        background: #f8f5ec;
        color: #13243a;
        text-align: center;
      }

      #strez-certificate-panel .strez-certificate-preview h3 {
        color: #14243a;
      }

      #strez-certificate-panel .strez-cert-small {
        color: #64748b;
        font-size: 12px;
      }

      @media(max-width:600px) {
        #strez-certificate-panel {
          padding: 15px;
          margin: 18px 0;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function getPanel() {
    let panel = document.getElementById("strez-certificate-panel");

    if (!panel) {
      const host = document.getElementById("lessonContent");
      if (!host) return null;

      panel = document.createElement("section");
      panel.id = "strez-certificate-panel";
      panel.setAttribute("aria-live", "polite");
      host.appendChild(panel);
    }

    return panel;
  }

  function setMessage(panel, message, isError) {
    const box = panel.querySelector("#strez-cert-message");
    if (!box) return;

    box.textContent = message;
    box.className = "strez-cert-message" +
      (isError ? " strez-cert-error" : "");
    box.hidden = !message;
  }

  function renderBase(panel) {
    panel.innerHTML = `
      <div style="font-size:12px;letter-spacing:2px;color:#38d9c2;font-weight:800">
        STREZLESS EDUCATION
      </div>

      <h2 style="margin:8px 0">🎓 Graduation & Certificate</h2>

      <p class="strez-cert-subtitle">
        Your learning journey deserves to be celebrated.
        Complete all 112 writing forms across the four foundation
        weeks to qualify for your certificate.
      </p>

      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <strong>Foundation progress</strong>
        <span class="strez-cert-count" id="strez-cert-count">Loading...</span>
      </div>

      <div class="strez-cert-progress">
        <div class="strez-cert-progress-fill" id="strez-cert-fill"></div>
      </div>

      <p class="strez-cert-subtitle" id="strez-cert-pathway"></p>

      <div id="strez-cert-message" class="strez-cert-message" hidden></div>

      <div id="strez-cert-form-area"></div>
      <div id="strez-cert-issued-area"></div>

      <p class="strez-cert-small" style="margin-top:18px">
        Learn • Practise • Achieve<br>
        Powered by STREZLESS AI
      </p>
    `;
  }

  async function loadProgress(client, user, pathway) {
    const { data, error } = await client
      .from(TABLE_PROGRESS)
      .select("week_index,completed_forms")
      .eq("user_id", user.id)
      .eq("pathway", pathway)
      .gte("week_index", 0)
      .lte("week_index", 3);

    if (error) throw error;

    let total = 0;

    (data || []).forEach(function (row) {
      if (Array.isArray(row.completed_forms)) {
        total += row.completed_forms.length;
      }
    });

    return Math.min(total, REQUIRED_FORMS);
  }

  async function loadCertificate(client, user, pathway) {
    const { data, error } = await client
      .from(TABLE_CERTIFICATES)
      .select("*")
      .eq("user_id", user.id)
      .eq("pathway", pathway)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  function logoMarkup() {
    return `
      <svg viewBox="0 0 120 120" width="100" height="100"
        xmlns="http://www.w3.org/2000/svg" role="img"
        aria-label="STREZLESS Education open book and star emblem">
        <circle cx="60" cy="60" r="55" fill="#071a2c"
          stroke="#d9ad55" stroke-width="3"/>
        <circle cx="60" cy="60" r="47" fill="none"
          stroke="#38d9c2" stroke-width="1.5"/>
        <path d="M24 48 Q42 40 59 53 L59 82 Q42 69 24 77 Z"
          fill="#f5f1e7" stroke="#38d9c2" stroke-width="2"/>
        <path d="M96 48 Q78 40 61 53 L61 82 Q78 69 96 77 Z"
          fill="#f5f1e7" stroke="#38d9c2" stroke-width="2"/>
        <path d="M60 53 L60 83" stroke="#d9ad55" stroke-width="2"/>
        <path d="M60 17 L64 28 L76 29 L67 37 L70 49 L60 42 L50 49 L53 37 L44 29 L56 28 Z"
          fill="#e8bd63"/>
        <circle cx="60" cy="60" r="3" fill="#38d9c2"/>
      </svg>
    `;
  }

  function renderCertificate(panel, certificate, pathway) {
    const area = panel.querySelector("#strez-cert-issued-area");
    if (!area) return;

    const fullName = escapeHTML(certificate.full_name);
    const number = escapeHTML(certificate.certificate_number);
    const date = escapeHTML(formatDate(certificate.completed_at));
    const course = escapeHTML(pathwayName(pathway));

    area.innerHTML = `
      <div class="strez-certificate-preview">
        ${logoMarkup()}
        <div style="font-size:11px;letter-spacing:3px;font-weight:800;color:#92702e">
          STREZLESS EDUCATION
        </div>
        <h3 style="font-family:Georgia,serif;font-size:27px;margin:12px 0">
          Certificate of Achievement
        </h3>
        <p style="color:#64748b">This certificate is proudly presented to</p>
        <div style="font-family:Georgia,serif;font-size:25px;font-weight:800;
          color:#102b46;margin:15px 0;overflow-wrap:anywhere">
          ${fullName}
        </div>
        <p style="line-height:1.7;color:#334155">
          for successfully completing the<br>
          <strong>${course}</strong><br>
          writing foundation programme.
        </p>
        <p style="margin-top:18px">Awarded on ${date}</p>
        <div style="border-top:1px solid #d7c79e;margin:18px auto 10px;max-width:360px"></div>
        <p style="font-weight:800;color:#92702e">Learn • Practise • Achieve</p>
        <p class="strez-cert-small">Certificate No: ${number}</p>
        <p class="strez-cert-small">Powered by STREZLESS AI</p>
      </div>

      <button type="button" class="strez-cert-button secondary"
        id="strez-cert-print">
        🖨️ Print / Save as PDF
      </button>

      <button type="button" class="strez-cert-button"
        id="strez-cert-correct-name">
        Correct Student Name
      </button>
    `;

    const printButton = area.querySelector("#strez-cert-print");
    if (printButton) {
      printButton.addEventListener("click", function () {
        printCertificate(certificate, pathway);
      });
    }

    const correctButton = area.querySelector("#strez-cert-correct-name");
    if (correctButton) {
      correctButton.addEventListener("click", function () {
        const input = panel.querySelector("#strez-cert-full-name");
        const formArea = panel.querySelector("#strez-cert-form-area");

        if (input) {
          input.value = certificate.full_name;
          input.focus();
        } else if (formArea) {
          formArea.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }
  }

  function printCertificate(certificate, pathway) {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print or save your certificate.");
      return;
    }

    const name = escapeHTML(certificate.full_name);
    const number = escapeHTML(certificate.certificate_number);
    const date = escapeHTML(formatDate(certificate.completed_at));
    const course = escapeHTML(pathwayName(pathway));

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>STREZLESS Certificate - ${name}</title>
        <style>
          * { box-sizing:border-box; }
          body {
            margin:0;
            padding:30px;
            background:#fff;
            color:#14243a;
            font-family:Georgia,serif;
          }
          .certificate {
            min-height:90vh;
            border:9px double #c49a45;
            padding:45px 25px;
            text-align:center;
            display:flex;
            flex-direction:column;
            align-items:center;
            justify-content:center;
          }
          .brand {
            font-family:Arial,sans-serif;
            letter-spacing:5px;
            color:#92702e;
            font-weight:bold;
          }
          h1 { font-size:38px; margin:24px 0; }
          .name {
            font-size:34px;
            font-weight:bold;
            color:#102b46;
            border-bottom:2px solid #c49a45;
            padding:12px 20px;
            overflow-wrap:anywhere;
          }
          .course { font-size:21px; line-height:1.7; }
          .tagline { color:#92702e; font-weight:bold; }
          .number { font:12px Arial,sans-serif; color:#64748b; }
          svg { width:110px; height:110px; }
          @media print {
            body { padding:0; }
            .certificate { min-height:95vh; }
          }
        </style>
      </head>
      <body>
        <main class="certificate">
          ${logoMarkup()}
          <div class="brand">STREZLESS EDUCATION</div>
          <h1>Certificate of Achievement</h1>
          <p>This certificate is proudly presented to</p>
          <div class="name">${name}</div>
          <p class="course">
            for successfully completing the<br>
            <strong>${course}</strong><br>
            writing foundation programme.
          </p>
          <p>Awarded on ${date}</p>
          <p class="tagline">Learn • Practise • Achieve</p>
          <p class="number">Certificate No: ${number}</p>
          <p class="number">Powered by STREZLESS AI</p>
        </main>
        <script>
          window.onload = function () {
            setTimeout(function () { window.print(); }, 400);
          };
        <\/script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  function renderForm(panel, eligible, existingCertificate, pathway) {
    const area = panel.querySelector("#strez-cert-form-area");
    if (!area) return;

    if (existingCertificate) {
      area.innerHTML = `
        <div class="strez-cert-message">
          🎉 Your certificate has been issued. You can print it or correct
          the student name below.
        </div>
        <label for="strez-cert-full-name"><strong>Student's full name</strong></label>
        <input class="strez-cert-input" id="strez-cert-full-name"
          type="text" maxlength="120"
          value="${escapeHTML(existingCertificate.full_name)}"
          autocomplete="name">
        <button type="button" class="strez-cert-button"
          id="strez-cert-issue">
          Update Certificate Name
        </button>
      `;
      return;
    }

    if (!eligible) {
      area.innerHTML = `
        <div class="strez-cert-message">
          Keep practising! Your certificate form will become available
          when all 112 writing forms are completed across the four
          foundation weeks.
        </div>
      `;
      return;
    }

    area.innerHTML = `
      <h3>🎓 You have reached the graduation requirement!</h3>
      <p class="strez-cert-subtitle">
        Enter your full name exactly as you want it to appear on your
        certificate.
      </p>
      <label for="strez-cert-full-name"><strong>Student's full name</strong></label>
      <input class="strez-cert-input" id="strez-cert-full-name"
        type="text" maxlength="120" minlength="3"
        placeholder="Enter your first and last names"
        autocomplete="name">
      <button type="button" class="strez-cert-button"
        id="strez-cert-issue">
        🏆 Issue My Certificate
      </button>
    `;
  }

  async function issueCertificate(panel) {
    const context = getContext();
    const user = context.user;
    const client = context.client;
    const pathway = context.pathway;

    if (!user || !user.id || !client) {
      setMessage(panel, "Please sign in to your student account before issuing a certificate.", true);
      return;
    }

    const input = panel.querySelector("#strez-cert-full-name");
    const fullName = input ? input.value.trim().replace(/\s+/g, " ") : "";

    if (fullName.length < 3 || fullName.length > 120) {
      setMessage(panel, "Please enter your full name (between 3 and 120 characters).", true);
      if (input) input.focus();
      return;
    }

    const button = panel.querySelector("#strez-cert-issue");
    if (button) {
      button.disabled = true;
      button.textContent = "Issuing certificate...";
    }

    setMessage(panel, "Checking your saved progress and preparing your certificate...", false);

    try {
      const { data, error } = await client.rpc(
        "issue_education_writing_certificate",
        {
          p_pathway: pathway,
          p_full_name: fullName
        }
      );

      if (error) throw error;

      const certificate = Array.isArray(data) ? data[0] : data;

      if (!certificate || !certificate.certificate_number) {
        throw new Error("The certificate was not returned. Please try again.");
      }

      setMessage(panel, "Congratulations! Your certificate is ready.", false);
      renderCertificate(panel, certificate, pathway);
      renderForm(panel, true, certificate, pathway);

      const updatedButton = panel.querySelector("#strez-cert-issue");
      if (updatedButton) updatedButton.textContent = "Update Certificate Name";

    } catch (error) {
      console.error("STREZLESS certificate error:", error);
      setMessage(
        panel,
        error.message || "We could not issue the certificate. Please try again.",
        true
      );

      if (button) {
        button.disabled = false;
        button.textContent = "Try Again";
      }
    }
  }

  async function refresh() {
    if (isLoading) return;

    const panel = getPanel();
    if (!panel) return;

    const context = getContext();
    const user = context.user;
    const client = context.client;
    const pathway = context.pathway;

    const key = (user && user.id ? user.id : "guest") + ":" + pathway;

    if (!panel.dataset.initialized || panel.dataset.context !== key) {
      renderBase(panel);
      panel.dataset.initialized = "yes";
      panel.dataset.context = key;
    }

    panel.querySelector("#strez-cert-pathway").textContent =
      "Selected pathway: " + pathwayName(pathway) +
      ". Progress is combined across foundation weeks 1–4.";

    if (!user || !user.id || !client) {
      panel.querySelector("#strez-cert-count").textContent = "Sign in required";
      panel.querySelector("#strez-cert-fill").style.width = "0%";
      panel.querySelector("#strez-cert-form-area").innerHTML = `
        <div class="strez-cert-message">
          Sign in to your STREZLESS student account to save your progress
          and qualify for your certificate. You can continue practising
          the lessons as a guest.
        </div>
      `;
      panel.querySelector("#strez-cert-issued-area").innerHTML = "";
      return;
    }

    isLoading = true;

    try {
      const total = await loadProgress(client, user, pathway);
      const percent = Math.round((total / REQUIRED_FORMS) * 100);

      panel.querySelector("#strez-cert-count").textContent =
        total + " / " + REQUIRED_FORMS + " forms";

      panel.querySelector("#strez-cert-fill").style.width =
        Math.min(percent, 100) + "%";

      const existingCertificate = await loadCertificate(client, user, pathway);
      const eligible = total >= REQUIRED_FORMS;

      renderForm(panel, eligible, existingCertificate, pathway);

      if (existingCertificate) {
        renderCertificate(panel, existingCertificate, pathway);
      } else {
        panel.querySelector("#strez-cert-issued-area").innerHTML = "";
      }

      const issueButton = panel.querySelector("#strez-cert-issue");

      if (issueButton) {
        issueButton.addEventListener("click", function () {
          issueCertificate(panel);
        });
      }

      setMessage(
        panel,
        eligible
          ? "All 112 forms are complete. You can now request your certificate."
          : "Your saved progress has been loaded successfully.",
        false
      );

    } catch (error) {
      console.error("STREZLESS certificate progress error:", error);
      setMessage(
        panel,
        "We could not load your certificate progress. Please refresh the page and try again.",
        true
      );
    } finally {
      isLoading = false;
    }
  }

  function start() {
    addStyles();
    refresh();

    const host = document.getElementById("lessonContent");

    if (host && !observer) {
      observer = new MutationObserver(function () {
        if (!document.getElementById("strez-certificate-panel")) {
          refresh();
        }
      });

      observer.observe(host, {
        childList: true,
        subtree: false
      });
    }

    if (!refreshTimer) {
      refreshTimer = window.setInterval(function () {
        const context = getContext();
        const key =
          (context.user && context.user.id ? context.user.id : "guest") +
          ":" + context.pathway;

        if (key !== lastContextKey) {
          lastContextKey = key;
          refresh();
        }
      }, 2000);
    }

    const context = getContext();
    lastContextKey =
      (context.user && context.user.id ? context.user.id : "guest") +
      ":" + context.pathway;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

})();
