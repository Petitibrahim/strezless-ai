
/* =====================================================
   STREZLESS EDUCATION — DIGITAL SIGNATURE CENTRE
   Founder | Instructor | Student
   Finger and stylus drawing support
   Private Supabase signature storage
   ===================================================== */

(function () {
  "use strict";

  if (window.__strezEducationSignaturesV1) return;
  window.__strezEducationSignaturesV1 = true;

  const BUCKET = "education-signatures";
  const HOST_ID = "lessonContent";
  let canvas;
  let drawing = false;
  let hasDrawing = false;
  let history = [];
  let userRole = "student";
  let signatureType = "student";
  let client = null;
  let user = null;

  function getContext() {
    let currentUserValue = null;
    let supabaseValue = null;

    try {
      if (typeof currentUser !== "undefined") {
        currentUserValue = currentUser;
      }
    } catch (e) {}

    try {
      if (typeof supabaseClient !== "undefined") {
        supabaseValue = supabaseClient;
      }
    } catch (e) {}

    return {
      user: currentUserValue,
      client: supabaseValue
    };
  }

  function el(id) {
    return document.getElementById(id);
  }

  function message(text, error) {
    const box = el("strez-sign-message");
    if (!box) return;

    box.textContent = text || "";
    box.style.color = error ? "#ffb4b4" : "#baffed";
  }

  function addStyles() {
    if (el("strez-sign-styles")) return;

    const style = document.createElement("style");
    style.id = "strez-sign-styles";
    style.textContent = `
      #strez-signatures {
        margin:24px 0;
        padding:20px;
        border:1px solid #286b6b;
        border-radius:18px;
        background:#0b1b2b;
        color:#f4f7fa;
      }

      #strez-signatures * {
        box-sizing:border-box;
      }

      #strez-signatures h2 {
        color:#38d9c2;
      }

      #strez-signatures .sign-muted {
        color:#b8c9d6;
        line-height:1.6;
      }

      #strez-signatures .sign-card {
        padding:14px;
        margin:14px 0;
        border:1px solid #36566a;
        border-radius:12px;
        background:#102438;
      }

      #strez-signatures canvas {
        display:block;
        width:100%;
        height:190px;
        background:#fff;
        border:2px solid #d9ad55;
        border-radius:10px;
        touch-action:none;
        cursor:crosshair;
      }

      #strez-signatures button {
        padding:12px 16px;
        margin:7px 5px 7px 0;
        border:0;
        border-radius:9px;
        background:#38d9c2;
        color:#07111f;
        font-weight:bold;
        cursor:pointer;
      }

      #strez-signatures button.gold {
        background:#e8bd63;
      }

      #strez-signatures button:disabled {
        opacity:.55;
        cursor:not-allowed;
      }

      #strez-signatures .sign-message {
        padding:12px;
        margin:12px 0;
        border-radius:9px;
        background:#123b3b;
        color:#baffed;
        overflow-wrap:anywhere;
      }

      #strez-signatures .sign-preview {
        display:block;
        max-width:100%;
        max-height:130px;
        margin:12px 0;
        padding:8px;
        background:#fff;
        border:1px solid #d9ad55;
        border-radius:8px;
      }

      #strez-signatures .sign-role {
        display:inline-block;
        padding:6px 10px;
        border-radius:20px;
        background:#164d4b;
        color:#baffed;
        font-size:13px;
      }
    `;
    document.head.appendChild(style);
  }

  function panel() {
    const host = el(HOST_ID);
    if (!host) return null;

    let section = el("strez-signatures");

    if (!section) {
      section = document.createElement("section");
      section.id = "strez-signatures";
      host.appendChild(section);
    }

    return section;
  }

  async function identifyRole() {
    const result = await client
      .from("education_admins")
      .select("admin_role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (result.error) throw result.error;

    if (result.data && result.data.admin_role === "founder") {
      userRole = "founder";
      signatureType = "founder";
      return;
    }

    if (result.data && result.data.admin_role === "instructor") {
      userRole = "instructor";
      signatureType = "instructor";
      return;
    }

    userRole = "student";
    signatureType = "student";
  }

  function render() {
    const section = panel();
    if (!section) return;

    if (!user || !client) {
      section.innerHTML = `
        <h2>✍️ Digital Signature Centre</h2>
        <p class="sign-muted">
          Please sign in to create and save your signature.
        </p>
      `;
      return;
    }

    const roleLabel = {
      founder: "Founder & Director",
      instructor: "Authorised Instructor",
      student: "Student"
    }[userRole];

    section.innerHTML = `
      <div style="color:#38d9c2;font-weight:bold">
        STREZLESS EDUCATION
      </div>

      <h2>✍️ Digital Signature Centre</h2>

      <p class="sign-muted">
        Create your personal signature using your finger or a stylus.
        Your signature is stored privately in your account.
      </p>

      <span class="sign-role">${roleLabel}</span>

      <div class="sign-card">
        <h3>Draw your signature</h3>

        <canvas id="strez-sign-canvas"
          aria-label="Digital signature drawing area"></canvas>

        <p class="sign-muted">
          Draw inside the white area above.
          Use Clear to start again or Undo to remove your last stroke.
        </p>

        <button type="button" id="strez-sign-undo">
          Undo
        </button>

        <button type="button" class="gold" id="strez-sign-clear">
          Clear
        </button>

        <button type="button" id="strez-sign-save">
          Save Signature
        </button>
      </div>

      <div class="sign-card">
        <h3>Your saved signature</h3>
        <div id="strez-sign-saved">
          Loading your signature...
        </div>
      </div>

      <div id="strez-sign-message"
        class="sign-message"
        role="status"
        aria-live="polite"></div>

      <p class="sign-muted">
        Your signature is private. Do not sign on behalf of another person.
      </p>
    `;

    setupCanvas();
    el("strez-sign-undo").onclick = undo;
    el("strez-sign-clear").onclick = clearCanvas;
    el("strez-sign-save").onclick = saveSignature;

    loadSavedSignature();
  }

  function setupCanvas() {
    canvas = el("strez-sign-canvas");
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(window.devicePixelRatio || 1, 1);

    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(190 * ratio);

    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#07111f";

    history = [];
    hasDrawing = false;

    canvas.addEventListener("pointerdown", startDraw);
    canvas.addEventListener("pointermove", moveDraw);
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);
    canvas.addEventListener("pointerleave", endDraw);
  }

  function position(event) {
    const rect = canvas.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  function startDraw(event) {
    event.preventDefault();

    drawing = true;

    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (e) {}

    const point = position(event);
    const ctx = canvas.getContext("2d");

    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x + 0.01, point.y + 0.01);
    ctx.stroke();

    hasDrawing = true;
  }

  function moveDraw(event) {
    if (!drawing) return;

    event.preventDefault();

    const point = position(event);
    const ctx = canvas.getContext("2d");

    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }

  function endDraw() {
    if (!drawing) return;

    drawing = false;

    try {
      history.push(canvas.toDataURL("image/png"));
    } catch (e) {}

  }

  function restore(data) {
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const image = new Image();

    image.onload = function () {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.clientWidth, 190);
      hasDrawing = true;
    };

    image.src = data;
  }

  function undo() {
    if (!history.length) {
      clearCanvas();
      return;
    }

    history.pop();

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawing = false;

    if (history.length) {
      restore(history[history.length - 1]);
    }
  }

  function clearCanvas() {
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    history = [];
    hasDrawing = false;
    message("Drawing area cleared.");
  }

  async function loadSavedSignature() {
    const area = el("strez-sign-saved");
    if (!area) return;

    try {
      const result = await client
        .from("education_signatures")
        .select("signature_path,is_approved,updated_at")
        .eq("user_id", user.id)
        .eq("signature_type", signatureType)
        .maybeSingle();

      if (result.error) throw result.error;

      if (!result.data) {
        area.textContent = "No signature has been saved yet.";
        return;
      }

      const signed = await client.storage
        .from(BUCKET)
        .createSignedUrl(result.data.signature_path, 3600);

      if (signed.error) throw signed.error;

      const approval = result.data.is_approved
        ? "Approved"
        : "Saved — awaiting approval where required";

      area.innerHTML = `
        <img class="sign-preview"
          src="${signed.data.signedUrl}"
          alt="Your saved signature">
        <p class="sign-muted">${approval}</p>
      `;

    } catch (error) {
      console.error("Signature loading failed:", error);
      area.textContent =
        "Unable to load your saved signature. Please refresh.";
    }
  }

  async function saveSignature() {
    if (!canvas || !hasDrawing) {
      message("Please draw your signature before saving.", true);
      return;
    }

    const button = el("strez-sign-save");
    button.disabled = true;

    try {
      const blob = await new Promise(resolve => {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) throw new Error("Could not create signature image.");

      if (blob.size > 512 * 1024) {
        throw new Error("Signature image is too large. Please draw a simpler signature.");
      }

      const path = user.id + "/" + signatureType + "/signature.png";

      const upload = await client.storage
        .from(BUCKET)
        .upload(path, blob, {
          upsert: true,
          contentType: "image/png"
        });

      if (upload.error) throw upload.error;

      const saved = await client.rpc(
        "save_education_signature",
        {
          p_signature_type: signatureType,
          p_signature_path: path
        }
      );

      if (saved.error) throw saved.error;

      message("Your signature has been saved successfully.");
      await loadSavedSignature();

    } catch (error) {
      console.error("Signature saving failed:", error);
      message(error.message || "Unable to save your signature.", true);
    } finally {
      button.disabled = false;
    }
  }

  async function refresh() {
    const ctx = getContext();

    user = ctx.user;
    client = ctx.client;

    if (!user || !client) {
      userRole = "student";
      signatureType = "student";
      render();
      return;
    }

    try {
      await identifyRole();
      render();
    } catch (error) {
      console.error("Signature role lookup failed:", error);
      const section = panel();

      if (section) {
        section.innerHTML = `
          <h2>Digital Signature Centre</h2>
          <p class="sign-muted">
            We could not verify your account role.
            Please refresh or contact STREZLESS Education support.
          </p>
        `;
      }
    }
  }

  function start() {
    addStyles();
    refresh();

    const host = el(HOST_ID);

    if (host) {
      const observer = new MutationObserver(() => {
        if (!el("strez-signatures")) {
          refresh();
        }
      });

      observer.observe(host, { childList: true });
    }

    let previous = "";

    window.setInterval(() => {
      const ctx = getContext();
      const key = (ctx.user ? ctx.user.id : "guest");

      if (key !== previous) {
        previous = key;
        refresh();
      }
    }, 2000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

})();
