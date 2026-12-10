
/* =========================================================
   STREZLESS EDUCATION
   FOUNDER CERTIFICATE MANAGEMENT CENTRE
   Version 1.0

   Founder only:
   - Search certificates
   - View certificate details
   - Revoke certificates
   - Restore revoked certificates

   Existing gallery and renderer remain untouched.
========================================================= */

(function () {
  "use strict";

  if (window.__strezFounderCertificateManagementV1) return;
  window.__strezFounderCertificateManagementV1 = true;

  const STYLE_ID = "strez-founder-management-styles";
  const PANEL_ID = "strez-founder-management";

  let client = null;
  let founder = false;
  let records = [];
  let busy = false;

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
    if (window.supabaseClient) {
      return window.supabaseClient;
    }

    if (typeof supabaseClient !== "undefined") {
      return supabaseClient;
    }
  } catch (error) {
    console.error("Supabase connection:", error);
  }

  return null;
}

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;

    style.textContent = `
      #${PANEL_ID} {
        margin: 20px 0;
        padding: 18px;
        border: 1px solid rgba(56,217,194,.45);
        border-radius: 14px;
        background: #0c1b2c;
        color: #eef7fa;
      }

      #${PANEL_ID} * {
        box-sizing: border-box;
      }

      #${PANEL_ID} h2 {
        color: #38d9c2;
        margin: 0 0 8px;
        font-size: 21px;
      }

      #${PANEL_ID} .strez-management-note {
        color: #aab9c8;
        font-size: 13px;
        line-height: 1.6;
        margin-bottom: 15px;
      }

      #${PANEL_ID} input {
        width: 100%;
        padding: 12px;
        margin: 8px 0 15px;
        background: #07111f;
        color: white;
        border: 1px solid #294257;
        border-radius: 8px;
        font-size: 14px;
      }

      #${PANEL_ID} .strez-management-list {
        display: grid;
        grid-template-columns: repeat(auto-fit,minmax(220px,1fr));
        gap: 12px;
      }

      #${PANEL_ID} .strez-management-card {
        padding: 14px;
        background: #102033;
        border: 1px solid #294257;
        border-radius: 10px;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      #${PANEL_ID} .strez-management-name {
        font-size: 16px;
        font-weight: 700;
        margin-bottom: 9px;
      }

      #${PANEL_ID} .strez-management-meta {
        color: #b7c7d5;
        font-size: 12px;
        line-height: 1.8;
      }

      #${PANEL_ID} .strez-management-status {
        display: inline-block;
        margin: 9px 0;
        padding: 5px 9px;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 800;
      }

      #${PANEL_ID} .strez-status-valid {
        color: #38d9c2;
        background: rgba(56,217,194,.12);
      }

      #${PANEL_ID} .strez-status-revoked {
        color: #ff9d9d;
        background: rgba(255,80,80,.13);
      }

      #${PANEL_ID} button {
        display: inline-block;
        padding: 10px 13px;
        margin-top: 9px;
        border: 0;
        border-radius: 7px;
        background: #38d9c2;
        color: #07111f;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }

      #${PANEL_ID} button:disabled {
        opacity: .5;
        cursor: wait;
      }

      #${PANEL_ID} .strez-restore-button {
        background: #d7e5ee;
      }

      #${PANEL_ID} .strez-management-message {
        padding: 12px;
        background: #102033;
        border-radius: 8px;
        color: #c4d2df;
        font-size: 13px;
        line-height: 1.6;
      }

      @media(max-width:600px) {
        #${PANEL_ID} {
          padding: 13px;
        }

        #${PANEL_ID} .strez-management-list {
          grid-template-columns: 1fr;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function mountPanel() {
    const gallery = document.getElementById(
      "strez-certificate-gallery"
    );

    if (!gallery) return;

    if (document.getElementById(PANEL_ID)) return;

    const panel = document.createElement("section");
    panel.id = PANEL_ID;

    panel.innerHTML = `
      <h2>Founder Certificate Management</h2>

      <div class="strez-management-note">
        Search student certificates, review their status,
        and manage revocation. These controls are available
        only to active Founder accounts.
      </div>

      <div id="strez-management-message"
           class="strez-management-message">
        Checking Founder access...
      </div>

      <div id="strez-management-controls" hidden>
        <input
          id="strez-management-search"
          type="search"
          placeholder="Search student, certificate number or pathway..."
          aria-label="Search certificates"
        >

        <div id="strez-management-list"
             class="strez-management-list"></div>
      </div>
    `;

    const galleryContent = document.getElementById(
      "strez-gallery-content"
    );

    if (galleryContent) {
      gallery.insertBefore(panel, galleryContent);
    } else {
      gallery.appendChild(panel);
    }

    panel.addEventListener("click", handleClick);

    panel.addEventListener("input", (event) => {
      if (event.target.id === "strez-management-search") {
        renderRecords(event.target.value);
      }
    });
  }

  function message(text) {
    const target = document.getElementById(
      "strez-management-message"
    );

    if (target) {
      target.textContent = text;
    }
  }

  async function checkFounder() {
    client = getClient();

    if (!client) {
      message("Database connection is not ready. Refresh the page.");
      return;
    }

    try {
      const userResult = await client.auth.getUser();

      if (userResult.error || !userResult.data?.user) {
        message("Please sign in to access Education.");
        return;
      }

      const result = await client.rpc("is_education_founder");

      if (result.error || result.data !== true) {
        message("Founder access only. No management controls are available.");
        return;
      }

      founder = true;

      document.getElementById(
        "strez-management-controls"
      ).hidden = false;

      await loadRecords();

    } catch (error) {
      console.error("Founder access check:", error);
      message("Could not confirm Founder access. Please refresh.");
    }
  }

  async function loadRecords() {
    if (!founder || !client) return;

    message("Loading certificates...");

    const result = await client
      .from("education_writing_certificates")
      .select(
        "id,full_name,pathway,certificate_number,completed_at,is_revoked"
      )
      .order("completed_at", { ascending: false });

    if (result.error) {
      console.error("Certificate management load:", result.error);
      message("Could not load certificates. Check database permissions.");
      return;
    }

    records = result.data || [];

    message(
      records.length
        ? records.length + " certificate(s) loaded."
        : "No certificates found."
    );

    const search = document.getElementById(
      "strez-management-search"
    );

    renderRecords(search?.value || "");
  }

  function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  function renderRecords(searchTerm) {
    const target = document.getElementById(
      "strez-management-list"
    );

    if (!target || !founder) return;

    const term = String(searchTerm || "").trim().toLowerCase();

    const filtered = records.filter((record) => {
      return [
        record.full_name,
        record.pathway,
        record.certificate_number
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      );
    });

    if (!filtered.length) {
      target.innerHTML = `
        <div class="strez-management-message">
          No matching certificates found.
        </div>
      `;
      return;
    }

    target.innerHTML = filtered.map((record) => {
      const revoked = record.is_revoked === true;

      return `
        <article class="strez-management-card">
          <div class="strez-management-name">
            ${escapeHTML(record.full_name || "Student")}
          </div>

          <div class="strez-management-meta">
            <strong>Pathway:</strong>
            ${escapeHTML(record.pathway || "Education")}
            <br>

            <strong>Certificate number:</strong>
            ${escapeHTML(record.certificate_number || "Unavailable")}
            <br>

            <strong>Completed:</strong>
            ${escapeHTML(formatDate(record.completed_at))}
          </div>

          <span class="strez-management-status ${
            revoked
              ? "strez-status-revoked"
              : "strez-status-valid"
          }">
            ${revoked ? "REVOKED" : "VALID"}
          </span>

          <br>

          ${
            revoked
              ? `
                <button
                  type="button"
                  class="strez-restore-button"
                  data-certificate-id="${escapeHTML(record.id)}"
                  data-revoke="false">
                  Restore Certificate
                </button>
              `
              : `
                <button
                  type="button"
                  data-certificate-id="${escapeHTML(record.id)}"
                  data-revoke="true">
                  Revoke Certificate
                </button>
              `
          }
        </article>
      `;
    }).join("");
  }

  async function handleClick(event) {
    const button = event.target.closest(
      "button[data-certificate-id]"
    );

    if (!button || !founder || busy) return;

    const certificateId = button.dataset.certificateId;
    const revoke = button.dataset.revoke === "true";

    const record = records.find(
      (item) => item.id === certificateId
    );

    if (!record) {
      alert("Certificate record not found. Refresh and try again.");
      return;
    }

    const action = revoke ? "revoke" : "restore";

    const confirmed = window.confirm(
      "Are you sure you want to " + action +
      " the certificate belonging to " +
      record.full_name + "?"
    );

    if (!confirmed) return;

    busy = true;
    button.disabled = true;
    button.textContent = "Please wait...";

    try {
      const result = await client.rpc(
        "manage_education_certificate",
        {
          p_certificate_id: certificateId,
          p_revoke: revoke
        }
      );

      if (result.error) throw result.error;

      if (result.data !== true) {
        throw new Error("Certificate record was not updated.");
      }

      alert(
        revoke
          ? "Certificate successfully revoked."
          : "Certificate successfully restored."
      );

      await loadRecords();

    } catch (error) {
      console.error("Certificate management action:", error);

      alert(
        "The certificate could not be updated. " +
        (error.message || "Please try again.")
      );

      button.disabled = false;
    } finally {
      busy = false;
    }
  }

  async function start() {
    addStyles();
    mountPanel();

    await checkFounder();

    const observer = new MutationObserver(() => {
      mountPanel();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {
      once: true
    });
  } else {
    start();
  }
})();
