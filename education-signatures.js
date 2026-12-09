
/* =====================================================
   STREZLESS EDUCATION — DIGITAL SIGNATURE CENTRE
   Founder | Instructor | Student
   Founder can sign in both official capacities.
   Finger and stylus drawing support.
   Private Supabase signature storage.
   Version 2.0
   ===================================================== */

(function () {
  "use strict";

  if (window.__strezEducationSignaturesV2) return;
  window.__strezEducationSignaturesV2 = true;

  const BUCKET = "education-signatures";
  const HOST_ID = "lessonContent";

  let canvas = null;
  let drawing = false;
  let hasDrawing = false;
  let history = [];

  let userRole = "student";
  let signatureType = "student";
  let canSignAsFounderAndInstructor = false;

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

      #strez-signatures .sign-select {
        display:block;
        width:100%;
        max-width:420px;
        margin:10px 0;
        padding:12px;
        border:1px solid #38d9c2;
        border-radius:9px;
        background:#07111f;
        color:#fff;
        font-size:16px;
      }

      #strez-signatures .sign-label {
        display:block;
        margin-top:14px;
        color:#b8c9d6;
        font-weight:bold;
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
    canSignAsFounderAndInstructor = false;

    const adminResult = await client
      .from("education_admins")
      .select("admin_role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminResult.error) throw adminResult.error;

    const adminRole = adminResult.data
      ? String(adminResult.data.admin_role || "")
          .trim()
          .toLowerCase()
      : "";

    let isFounder = false;

    // Check the official Founder membership permission.
    try {
      const founderResult = await client.rpc(
        "is_education_founder"
      );

      if (!founderResult.error) {
        isFounder = founderResult.data === true;
      }
    } catch (error) {
      console.warn(
        "Founder permission check unavailable:",
        error
      );
    }

    // Also recognise the Founder role in education_admins.
    if (adminRole === "founder") {
      isFounder = true;
    }

    if (isFounder) {
      userRole = "founder";
      signatureType = "founder";
      canSignAsFounderAndInstructor = true;
      return;
    }

    if (adminRole === "instructor") {
      userRole = "instructor";
      signatureType = "instructor";
      return;
    }

    userRole = "student";
    signatureType = "student";
  }

  function selectedRoleLabel() {
    if (signatureType === "founder") {
      return "Founder & Director";
    }

    if (signatureType === "instructor") {
      return "Authorised Instructor";
    }

    return "Student";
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

    const roleSelector = canSignAsFounderAndInstructor
      ? `
        <label class="sign-label" for="strez-sign-role">
          Sign in which official capacity?
        </label>

        <select
          id="strez-sign-role"
          class="sign-select"
          aria-label="Choose signature role"
        >
          <option value="founder"
            ${signatureType === "founder" ? "selected" : ""}>
            Founder / Director
          </option>

          <option value="instructor"
            ${signatureType === "instructor" ? "selected" : ""}>
            Instructor
          </option>
        </select>
      `
      : "";

    section.innerHTML = `
      <div style="color:#38d9c2;font-weight:bold">
        STREZLESS EDUCATION
      </div>

      <h2>✍️ Digital Signature Centre</h2>

      <p class="sign-muted">
        Create your personal signature using your finger or a stylus.
        Your signature is stored privately in your account.
      </p>

      ${roleSelector}

      <span class="sign-role" id="strez-sign-role-label">
        ${selectedRoleLabel()}
      </span>

      <div class="sign-card">
        <h3>Draw your signature</h3>

        <canvas
          id="strez-sign-canvas"
          aria-label="Digital signature drawing area">
        </canvas>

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

      <div
        id="strez-sign-message"
        class="sign-message"
        role="status"
        aria-live="polite">
      </div>

      <p class="sign-muted">
        Your signature is private. Do not sign on behalf of another person.
      </p>
    `;

    setupCanvas();

    el("strez-sign-undo").onclick = undo;
    el("strez-sign-clear").onclick = clearCanvas;
    el("strez-sign-save").onclick = saveSignature;

    const selector = el("strez-sign-role");

    if (selector) {
      selector.addEventListener("change", function () {
        signatureType = selector.value;

        clearCanvas();

        const label = el("strez-sign-role-label");
        if (label) {
          label.textContent = selectedRoleLabel();
        }

        message(
          "Signing capacity changed to " +
          selectedRoleLabel() +
          "."
        );

        loadSavedSignature();
      });
    }

    loadSavedSignature();
  }

  function setupCanvas() {
    canvas = el("strez-sign-canvas");
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(window.devicePixelRatio || 1, 1);

    canvas.width = Math.max(
      1,
      Math.round(rect.width * ratio)
    );

    canvas.height = Math.round(190 * ratio);

    const ctx = canvas.getContext("2d");

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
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
    } catch (e) {
      console.error("Could not save drawing history:", e);
    }
  }

  function restore(data) {
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const image = new Image();

    image.onload = function () {
      const ratio = Math.max(
        window.devicePixelRatio || 1,
        1
      );

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(
        image,
        0,
        0,
        canvas.width,
        canvas.height
      );

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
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

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    hasDrawing = false;

    if (history.length) {
      restore(history[history.length - 1]);
    }
  }

  function clearCanvas() {
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const ratio = Math.max(
      window.devicePixelRatio || 1,
      1
    );

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    history = [];
    hasDrawing = false;

    message("Drawing area cleared.");
  }

  async function loadSavedSignature() {
    const area = el("strez-sign-saved");
    if (!area) return;

    area.textContent = "Loading your signature...";

    try {
      const result = await client
        .from("education_signatures")
        .select("signature_path,is_approved,updated_at")
        .eq("user_id", user.id)
        .eq("signature_type", signatureType)
        .maybeSingle();

      if (result.error) throw result.error;

      // Ignore an old request if the user changed signing capacity.
      if (signatureType !== (
        el("strez-sign-role")
          ? el("strez-sign-role").value
          : signatureType
      )) {
        return;
      }

      if (!result.data) {
        area.textContent =
          "No signature has been saved for this capacity yet.";
        return;
      }

      const signed = await client.storage
        .from(BUCKET)
        .createSignedUrl(
          result.data.signature_path,
          3600
        );

      if (signed.error) throw signed.error;

      const approval = result.data.is_approved
        ? "Approved"
        : "Saved — awaiting approval where required";

      area.innerHTML = `
        <img
          class="sign-preview"
          src="${signed.data.signedUrl}"
          alt="Your saved signature">

        <p class="sign-muted">
          ${approval}
        </p>
      `;

    } catch (error) {
      console.error("Signature loading failed:", error);

      area.textContent =
        "Unable to load your saved signature. Please refresh.";
    }
  }

  async function saveSignature() {
    if (!canvas || !hasDrawing) {
      message(
        "Please draw your signature before saving.",
        true
      );
      return;
    }

    const button = el("strez-sign-save");
    if (!button) return;

    button.disabled = true;

    try {
      const blob = await new Promise(resolve => {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) {
        throw new Error("Could not create signature image.");
      }

      if (blob.size > 512 * 1024) {
        throw new Error(
          "Signature image is too large. Please draw a simpler signature."
        );
      }

      const path =
        user.id +
        "/" +
        signatureType +
        "/signature.png";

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

      message(
        selectedRoleLabel() +
        " signature saved successfully."
      );

      await loadSavedSignature();

    } catch (error) {
      console.error("Signature saving failed:", error);

      message(
        error.message || "Unable to save your signature.",
        true
      );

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
      canSignAsFounderAndInstructor = false;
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

      observer.observe(host, {
        childList: true
      });
    }

    let previous = "";

    window.setInterval(() => {
      const ctx = getContext();

      const key = ctx.user
        ? ctx.user.id
        : "guest";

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
