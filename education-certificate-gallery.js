
/* =========================================================
   STREZLESS EDUCATION — PROTECTED CERTIFICATE GALLERY
   Version 3.0

   FOUNDER:
   - View all student verification codes.
   - Copy and verify any student's certificate.
   - View full certificate records.

   INSTRUCTORS:
   - View full certificate records.
   - See and copy only their own verification codes.

   STUDENTS:
   - View privacy-safe previews.
   - See and copy only their own verification codes.

   Original education-certificates.js remains untouched.
========================================================= */

(function () {
  "use strict";

  if (window.__strezCertificateGalleryV3) return;
  window.__strezCertificateGalleryV3 = true;

  const PHOTO_BUCKET = "education-certificates";

  const VERIFICATION_PAGE_URL =
    "https://strezless-ai.pages.dev/education-verify.html";

  let client = null;
  let currentUser = null;
  let isStaff = false;
  let isFounder = false;
  let galleryRows = [];
  let ownRows = [];
  let staffRows = [];
  let section = null;
  let modal = null;

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

  function getClient() {
    try {
      if (window.supabaseClient) return window.supabaseClient;

      if (typeof supabaseClient !== "undefined") {
        return supabaseClient;
      }
    } catch (_) {}

    return null;
  }

  async function getUser() {
    try {
      if (window.currentUser?.id) return window.currentUser;

      if (typeof currentUser !== "undefined" && currentUser?.id) {
        return currentUser;
      }
    } catch (_) {}

    const result = await client.auth.getUser();

    if (result.error) throw result.error;

    return result.data?.user || null;
  }

  function addStyles() {
    if (document.getElementById("strez-gallery-styles")) return;

    const style = document.createElement("style");
    style.id = "strez-gallery-styles";

    style.textContent = `
      #strez-certificate-gallery {
        margin: 25px 0;
        padding: 20px;
        background: #07111f;
        color: #eef7fa;
        border: 1px solid rgba(56,217,194,.25);
        border-radius: 16px;
        font-family: inherit;
        position: relative;
        overflow: hidden;
      }

      #strez-certificate-gallery * {
        box-sizing: border-box;
      }

      #strez-certificate-gallery h2 {
        color: #38d9c2;
        margin: 0 0 8px;
        font-size: 22px;
      }

      #strez-certificate-gallery .strez-gallery-subtitle {
        color: #aab9c8;
        font-size: 13px;
        line-height: 1.6;
        margin-bottom: 18px;
      }

      #strez-certificate-gallery .strez-gallery-toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 18px;
      }

      #strez-certificate-gallery input {
        width: 100%;
        max-width: 400px;
        padding: 12px;
        color: #fff;
        background: #101f30;
        border: 1px solid #294257;
        border-radius: 9px;
        outline: none;
      }

      #strez-certificate-gallery input:focus {
        border-color: #38d9c2;
      }

      #strez-certificate-gallery .strez-gallery-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 14px;
      }

      #strez-certificate-gallery .strez-gallery-card {
        position: relative;
        overflow: hidden;
        padding: 17px;
        background: #102033;
        border: 1px solid #263e53;
        border-radius: 13px;
        min-width: 0;
      }

      #strez-certificate-gallery .strez-gallery-card::after {
        content: "STREZLESS";
        position: absolute;
        top: 43%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-24deg);
        font-size: 24px;
        font-weight: 900;
        letter-spacing: 4px;
        color: rgba(56,217,194,.09);
        pointer-events: none;
        white-space: nowrap;
      }

      #strez-certificate-gallery .strez-gallery-card > * {
        position: relative;
        z-index: 1;
      }

      #strez-certificate-gallery .strez-gallery-name {
        color: #fff;
        font-size: 17px;
        font-weight: 700;
        margin-bottom: 10px;
      }

      #strez-certificate-gallery .strez-gallery-meta {
        color: #b7c7d5;
        font-size: 13px;
        line-height: 1.8;
        overflow-wrap: anywhere;
      }

      #strez-certificate-gallery .strez-gallery-tag {
        display: inline-block;
        margin: 0 0 10px;
        padding: 5px 9px;
        border-radius: 20px;
        background: rgba(56,217,194,.12);
        color: #38d9c2;
        font-size: 11px;
        font-weight: 700;
      }

      #strez-certificate-gallery button {
        border: 0;
        border-radius: 8px;
        padding: 10px 13px;
        margin: 13px 7px 0 0;
        background: #38d9c2;
        color: #07111f;
        font-weight: 700;
        cursor: pointer;
        font-size: 12px;
      }

      #strez-certificate-gallery button:hover {
        filter: brightness(1.08);
      }

      #strez-certificate-gallery .strez-gallery-muted {
        color: #91a5b7;
        font-size: 12px;
        margin-top: 10px;
      }

      #strez-certificate-gallery .strez-gallery-message {
        padding: 14px;
        border-radius: 9px;
        background: #102033;
        color: #c4d2df;
        font-size: 13px;
        line-height: 1.6;
      }

      #strez-certificate-gallery .strez-gallery-verification {
        margin-top: 15px;
        padding: 13px;
        border: 1px solid rgba(56,217,194,.3);
        border-radius: 10px;
        background: rgba(56,217,194,.06);
      }

      #strez-certificate-gallery .strez-verification-label {
        display: block;
        margin-bottom: 7px;
        color: #38d9c2;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: .5px;
      }

      #strez-certificate-gallery .strez-verification-code {
        display: block;
        padding: 10px;
        border-radius: 7px;
        background: #07111f;
        color: #fff;
        font-family: monospace;
        font-size: 13px;
        letter-spacing: 1px;
        overflow-wrap: anywhere;
        user-select: text;
      }

      #strez-certificate-gallery .strez-verification-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }

      #strez-certificate-gallery .strez-verification-actions button {
        flex: 1 1 120px;
        margin: 8px 0 0;
      }

      #strez-certificate-gallery .strez-verify-button {
        background: #fff !important;
        color: #07111f !important;
      }

      #strez-certificate-gallery-modal {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: none;
        overflow-y: auto;
        padding: 20px;
        background: rgba(0,0,0,.88);
      }

      #strez-certificate-gallery-modal .strez-modal-panel {
        max-width: 720px;
        margin: 25px auto;
        padding: 24px;
        background: #07111f;
        color: #eef7fa;
        border: 1px solid #38d9c2;
        border-radius: 14px;
      }

      #strez-certificate-gallery-modal h2 {
        color: #38d9c2;
        margin-top: 0;
      }

      #strez-certificate-gallery-modal .strez-detail {
        padding: 12px;
        margin: 8px 0;
        background: #102033;
        border-radius: 8px;
        overflow-wrap: anywhere;
      }

      #strez-certificate-gallery-modal .strez-detail strong {
        color: #38d9c2;
      }

      #strez-certificate-gallery-modal img {
        display: block;
        max-width: 100%;
        max-height: 260px;
        margin: 15px auto;
        border-radius: 8px;
      }

      #strez-certificate-gallery-modal button {
        padding: 11px 15px;
        margin: 10px 8px 0 0;
        border: 0;
        border-radius: 8px;
        background: #38d9c2;
        color: #07111f;
        font-weight: 700;
        cursor: pointer;
      }

      #strez-certificate-gallery-modal .strez-close {
        background: #31465a;
        color: #fff;
      }

      @media (max-width: 600px) {
        #strez-certificate-gallery {
          padding: 14px;
        }

        #strez-certificate-gallery .strez-gallery-grid {
          grid-template-columns: 1fr;
        }

        #strez-certificate-gallery-modal {
          padding: 8px;
        }

        #strez-certificate-gallery-modal .strez-modal-panel {
          margin: 10px auto;
          padding: 16px;
        }
      }

      @media print {
        body * {
          visibility: hidden !important;
        }

        #strez-certificate-gallery-modal,
        #strez-certificate-gallery-modal * {
          visibility: visible !important;
        }

        #strez-certificate-gallery-modal {
          display: block !important;
          position: absolute;
          inset: 0;
          overflow: visible;
          padding: 0;
          background: white;
        }

        #strez-certificate-gallery-modal .strez-modal-panel {
          max-width: none;
          margin: 0;
          border: 0;
          color: #111;
          background: white;
        }

        #strez-certificate-gallery-modal h2,
        #strez-certificate-gallery-modal .strez-detail strong {
          color: #087e70;
        }

        #strez-certificate-gallery-modal .strez-detail {
          background: #f1f5f7;
          color: #111;
        }

        #strez-certificate-gallery-modal button {
          display: none !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function mountGallery() {
    const lesson = document.getElementById("lessonContent");
    if (!lesson) return;

    section = document.getElementById("strez-certificate-gallery");

    if (!section) {
      section = document.createElement("section");
      section.id = "strez-certificate-gallery";

      section.innerHTML = `
        <h2>Certificate Gallery</h2>
        <div class="strez-gallery-subtitle">
          Explore certificates earned through STREZLESS Education.
          Student previews protect private certificate information.
        </div>
        <div id="strez-gallery-content">
          <div class="strez-gallery-message">
            Loading certificate gallery...
          </div>
        </div>
      `;
    }

    const certificatePanel = document.getElementById("strez-certificate");

    if (certificatePanel && certificatePanel.parentNode) {
      if (section.previousElementSibling !== certificatePanel) {
        certificatePanel.insertAdjacentElement("afterend", section);
      }
    } else if (lesson.parentNode) {
      if (section.previousElementSibling !== lesson) {
        lesson.insertAdjacentElement("afterend", section);
      }
    }

    if (!section.dataset.eventsReady) {
      section.dataset.eventsReady = "true";

      section.addEventListener("contextmenu", (event) => {
        event.preventDefault();
      });

      section.addEventListener("dragstart", (event) => {
        event.preventDefault();
      });

      section.addEventListener("click", handleGalleryClick);
      section.addEventListener("input", handleSearch);
    }
  }

  function showMessage(message) {
    const target = document.getElementById("strez-gallery-content");

    if (target) {
      target.innerHTML = `
        <div class="strez-gallery-message">
          ${escapeHTML(message)}
        </div>
      `;
    }
  }

  function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  function findOwnRecord(id) {
    return ownRows.find((row) => row.id === id);
  }

  function findVerificationRecord(id) {
    if (isFounder) {
      return staffRows.find((row) => row.id === id) || null;
    }

    const record = findOwnRecord(id);
    if (!record || record.user_id !== currentUser?.id) return null;
    return record;
  }

  async function copyVerificationCode(id, button) {
    const record = findVerificationRecord(id);

    if (
      !record ||
      (!isFounder && record.user_id !== currentUser?.id) ||
      !record.verification_code
    ) {
      alert("Your verification code is not available.");
      return;
    }

    const code = String(record.verification_code).trim();

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
      } else {
        const temporary = document.createElement("textarea");
        temporary.value = code;
        temporary.style.position = "fixed";
        temporary.style.opacity = "0";
        document.body.appendChild(temporary);
        temporary.select();

        const copied = document.execCommand("copy");
        temporary.remove();

        if (!copied) throw new Error("Copy failed");
      }

      const oldText = button.textContent;
      button.textContent = "Copied!";

      setTimeout(() => {
        if (button.isConnected) {
          button.textContent = oldText;
        }
      }, 1800);

    } catch (error) {
      console.error("Copy verification code:", error);
      alert("Copy failed. You can select and copy the code manually.");
    }
  }

  function openVerificationPage(id) {
    const record = findVerificationRecord(id);

    if (
      !record ||
      (!isFounder && record.user_id !== currentUser?.id) ||
      !record.verification_code
    ) {
      alert("Your verification code is not available.");
      return;
    }

    window.open(
      VERIFICATION_PAGE_URL,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function renderGallery(rows) {
    const target = document.getElementById("strez-gallery-content");
    if (!target) return;

    if (!rows.length) {
      showMessage("No certificates are available in the gallery yet.");
      return;
    }

    const cards = rows.map((row) => {
      const ownRecord = findOwnRecord(row.certificate_id);
      const verificationRecord = isFounder
        ? staffRows.find((item) => item.id === row.certificate_id)
        : ownRecord;

      const canShowVerificationCode =
        !!verificationRecord &&
        !!verificationRecord.verification_code &&
        (isFounder || verificationRecord.user_id === currentUser?.id);

      const action = isStaff
        ? `<button type="button" data-action="staff-view"
             data-id="${escapeHTML(row.certificate_id)}">
             View full record
           </button>`
        : ownRecord
          ? `<button type="button" data-action="own-view"
               data-id="${escapeHTML(row.certificate_id)}">
               Open my full certificate
             </button>`
          : `<div class="strez-gallery-muted">
               Protected preview — full certificate is private.
             </div>`;

      const verificationSection = canShowVerificationCode
        ? `
          <div class="strez-gallery-verification">
            <span class="strez-verification-label">
              ${isFounder ? "STUDENT VERIFICATION CODE" : "YOUR PRIVATE VERIFICATION CODE"}
            </span>

            <span class="strez-verification-code">
              ${escapeHTML(verificationRecord.verification_code)}
            </span>

            <div class="strez-verification-actions">
              <button
                type="button"
                data-action="copy-code"
                data-id="${escapeHTML(row.certificate_id)}">
                Copy Verification Code
              </button>

              <button
                type="button"
                class="strez-verify-button"
                data-action="verify-code"
                data-id="${escapeHTML(row.certificate_id)}">
                Verify Certificate
              </button>
            </div>
          </div>
        `
        : ownRecord
          ? `
            <div class="strez-gallery-muted">
              Your verification code is not available for this certificate.
            </div>
          `
          : "";

      return `
        <article class="strez-gallery-card">
          <span class="strez-gallery-tag">STREZLESS CERTIFICATE</span>

          <div class="strez-gallery-name">
            ${escapeHTML(row.display_name || "Student")}
          </div>

          <div class="strez-gallery-meta">
            <strong>Pathway:</strong>
            ${escapeHTML(row.pathway || "Education")}
            <br>
            <strong>Completed:</strong>
            ${escapeHTML(formatDate(row.completed_at))}
            <br>
            <strong>Certificate:</strong>
            ${escapeHTML(row.masked_certificate_number || "Protected")}
          </div>

          ${action}
          ${verificationSection}
        </article>
      `;
    }).join("");

    target.innerHTML = `
      <div class="strez-gallery-toolbar">
        <input
          id="strez-gallery-search"
          type="search"
          placeholder="Search names or pathways..."
          aria-label="Search certificate gallery"
        >
      </div>

      <div class="strez-gallery-grid" id="strez-gallery-grid">
        ${cards}
      </div>

      <div class="strez-gallery-muted">
        Private photographs, signatures and complete certificate numbers
        are not displayed in student gallery previews.
        Verification codes are restricted to the Founder and each certificate owner.
      </div>
    `;
  }

  function handleSearch() {
    const search = document.getElementById("strez-gallery-search");
    const grid = document.getElementById("strez-gallery-grid");

    if (!search || !grid) return;

    const term = search.value.trim().toLowerCase();

    const cards = grid.querySelectorAll(".strez-gallery-card");

    cards.forEach((card) => {
      card.style.display = card.textContent.toLowerCase().includes(term)
        ? ""
        : "none";
    });
  }

  function closeModal() {
    if (modal) modal.style.display = "none";
  }

  function ensureModal() {
    if (modal) return;

    modal = document.createElement("div");
    modal.id = "strez-certificate-gallery-modal";

    modal.innerHTML = `
      <div class="strez-modal-panel">
        <div id="strez-gallery-modal-content"></div>
        <button type="button" class="strez-close"
          data-modal-action="close">Close</button>
      </div>
    `;

    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal();

      const action = event.target.closest("[data-modal-action]");
      if (!action) return;

      if (action.dataset.modalAction === "close") closeModal();

      if (action.dataset.modalAction === "print") {
        window.print();
      }
    });

    document.body.appendChild(modal);
  }

  async function showStaffRecord(id) {
    if (!isStaff) return;

    const record = staffRows.find((row) => row.id === id);

    if (!record) {
      alert("The full certificate record could not be found.");
      return;
    }

    ensureModal();

    const content = document.getElementById("strez-gallery-modal-content");

    content.innerHTML = `
      <h2>Full Certificate Record</h2>
      <div class="strez-gallery-message">Loading private record...</div>
    `;

    modal.style.display = "block";

    let photoHTML = "";

    if (record.student_photo_path) {
      try {
        const result = await client.storage
          .from(PHOTO_BUCKET)
          .createSignedUrl(record.student_photo_path, 3600);

        if (!result.error && result.data?.signedUrl) {
          photoHTML = `
            <div class="strez-detail">
              <strong>Private student photograph</strong>
              <img src="${escapeHTML(result.data.signedUrl)}"
                alt="Private student photograph">
            </div>
          `;
        } else {
          photoHTML = `
            <div class="strez-detail">
              Student photograph is unavailable.
            </div>
          `;
        }
      } catch (_) {
        photoHTML = `
          <div class="strez-detail">
            Student photograph could not be loaded.
          </div>
        `;
      }
    }

    content.innerHTML = `
      <h2>Full Certificate Record</h2>

      <div class="strez-detail">
        <strong>Student name:</strong><br>
        ${escapeHTML(record.full_name)}
      </div>

      <div class="strez-detail">
        <strong>Certificate number:</strong><br>
        ${escapeHTML(record.certificate_number)}
      </div>

      <div class="strez-detail">
        <strong>Pathway:</strong><br>
        ${escapeHTML(record.pathway)}
      </div>

      <div class="strez-detail">
        <strong>Completion date:</strong><br>
        ${escapeHTML(formatDate(record.completed_at))}
      </div>

      ${photoHTML}

      <div class="strez-gallery-muted">
        Authorized staff view. Private file links are temporary.
      </div>

      <button type="button" data-modal-action="print">
        Print record
      </button>
    `;
  }

  function openOwnCertificate(id) {
    const record = findOwnRecord(id);

    if (!record || record.user_id !== currentUser?.id) return;

    const panel = document.getElementById("strez-certificate");

    if (panel) {
      panel.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    } else {
      alert(
        "Your certificate panel is not currently visible. " +
        "Please refresh the Education page and try again."
      );
    }
  }

  async function handleGalleryClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    if (!id) return;

    if (button.dataset.action === "own-view") {
      openOwnCertificate(id);
    }

    if (button.dataset.action === "staff-view") {
      await showStaffRecord(id);
    }

    if (button.dataset.action === "copy-code") {
      await copyVerificationCode(id, button);
    }

    if (button.dataset.action === "verify-code") {
      openVerificationPage(id);
    }
  }

  async function loadGallery() {
    client = getClient();

    if (!client) {
      showMessage(
        "Education database connection is not ready. " +
        "Please refresh the page."
      );
      return;
    }

    try {
      currentUser = await getUser();

      if (!currentUser?.id) {
        showMessage("Please sign in to view the certificate gallery.");
        return;
      }

      const staffResult = await client.rpc(
        "is_education_certificate_staff"
      );

      isStaff = !staffResult.error && staffResult.data === true;

      const founderResult = await client.rpc(
        "is_education_founder"
      );

      isFounder = !founderResult.error && founderResult.data === true;
      isStaff = isStaff || isFounder;

      // Founder access is granted only by the database role-check function.
      // Instructors never request other students' verification_code values.

      const galleryResult = await client.rpc(
        "get_education_certificate_gallery"
      );

      if (galleryResult.error) {
        throw galleryResult.error;
      }

      galleryRows = galleryResult.data || [];

      if (isFounder) {
        const result = await client
          .from("education_writing_certificates")
          .select(
            "id,user_id,pathway,full_name,certificate_number,completed_at,student_photo_path,verification_code"
          );

        if (result.error) throw result.error;

        staffRows = result.data || [];
        ownRows = staffRows.filter(
          (row) => row.user_id === currentUser.id
        );

      } else if (isStaff) {
        // Instructor full-record access excludes all verification codes.
        const staffResult = await client
          .from("education_writing_certificates")
          .select(
            "id,user_id,pathway,full_name,certificate_number,completed_at,student_photo_path"
          );

        if (staffResult.error) throw staffResult.error;
        staffRows = staffResult.data || [];

        // Only the instructor's own records include their verification code.
        const ownResult = await client
          .from("education_writing_certificates")
          .select(
            "id,user_id,pathway,full_name,certificate_number,completed_at,student_photo_path,verification_code"
          )
          .eq("user_id", currentUser.id);

        if (ownResult.error) throw ownResult.error;
        ownRows = ownResult.data || [];

      } else {
        const result = await client
          .from("education_writing_certificates")
          .select(
            "id,user_id,pathway,full_name,certificate_number,completed_at,student_photo_path,verification_code"
          )
          .eq("user_id", currentUser.id);

        if (result.error) throw result.error;

        ownRows = result.data || [];
      }

      renderGallery(galleryRows);

    } catch (error) {
      console.error(
        "STREZLESS Certificate Gallery:",
        error
      );

      showMessage(
        "The certificate gallery could not be loaded. " +
        "Please refresh the page. If the problem continues, " +
        "check the database permissions."
      );
    }
  }

  function start() {
    addStyles();
    mountGallery();

    const observer = new MutationObserver(() => {
      mountGallery();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    loadGallery();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {
      once: true
    });
  } else {
    start();
  }

})();
