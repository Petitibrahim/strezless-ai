/* =====================================================
   STREZLESS EDUCATION
   FOUNDER TEACHER MANAGEMENT DASHBOARD
   Uses the secure /api/education-teachers endpoint.
   ===================================================== */

(function () {
  "use strict";

  if (window.__strezlessTeacherManagementLoaded) return;
  window.__strezlessTeacherManagementLoaded = true;

  const FOUNDER_USER_ID =
    "3fb53625-51db-4a51-958f-7f1c02a0aec6";

  const panel = document.getElementById("founderTeacherPanel");

  if (!panel) return;

  const studentList = document.getElementById("teacherStudentList");
  const teacherList = document.getElementById("teacherList");
  const message = document.getElementById("teacherManagementMessage");

  const studentCount = document.getElementById("teacherStudentCount");
  const teacherCount = document.getElementById("teacherCount");
  const refreshButton = document.getElementById("refreshTeacherAccounts");

  function showMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#ff8585" : "var(--accent)";
  }

  function createElement(tag, text, className) {
    const element = document.createElement(tag);

    if (text !== undefined) {
      element.textContent = text;
    }

    if (className) {
      element.className = className;
    }

    return element;
  }

  function createAccountCard(account, role) {
    const card = createElement("article", undefined, "card");
    card.style.marginTop = "12px";

    const heading = createElement(
      "h4",
      role === "student" ? "Student account" : "Teacher account"
    );

    const id = createElement(
      "p",
      "Account ID: " + account.user_id,
      "muted"
    );

    id.style.overflowWrap = "anywhere";

    const membership = createElement(
      "p",
      "Membership: " + (account.membership_plan || "free")
    );

    const status = createElement(
      "p",
      "Subscription: " + (account.subscription_status || "unknown")
    );

    card.appendChild(heading);
    card.appendChild(id);
    card.appendChild(membership);
    card.appendChild(status);

    const button = createElement(
      "button",
      role === "student" ? "Appoint as teacher" : "Remove teacher appointment",
      "engine-button " + (role === "student" ? "primary" : "")
    );

    button.type = "button";

    button.addEventListener("click", async function () {
      const action = role === "student" ? "appoint" : "remove";

      const confirmation = role === "student"
        ? "Appoint this student as a STREZLESS teacher?"
        : "Remove this person's teacher appointment?";

      if (!window.confirm(confirmation)) return;

      await changeTeacherRole(account.user_id, action, button);
    });

    card.appendChild(button);

    return card;
  }

  async function getSession() {
    const client = window.supabaseClient;

    if (!client) {
      throw new Error("Student account service is not ready. Refresh the page.");
    }

    const result = await client.auth.getSession();

    if (result.error) throw result.error;

    if (!result.data.session) {
      throw new Error("Please sign in with the Founder account.");
    }

    return result.data.session;
  }

  async function loadTeacherAccounts() {
    if (!window.supabaseClient) {
      showMessage("Account service is not ready yet.", true);
      return;
    }

    refreshButton.disabled = true;
    showMessage("Loading accounts...");

    try {
      const session = await getSession();

      if (session.user.id !== FOUNDER_USER_ID) {
        panel.hidden = true;
        return;
      }

      const result = await fetch("/api/education-teachers", {
        method: "GET",
        headers: {
          Authorization: "Bearer " + session.access_token
        },
        cache: "no-store"
      });

      const data = await result.json();

      if (!result.ok || !data.success) {
        throw new Error(data.error || "Could not load accounts.");
      }

      studentList.replaceChildren();
      teacherList.replaceChildren();

      studentCount.textContent = String(data.total_students);
      teacherCount.textContent = String(data.total_teachers);

      if (data.students.length === 0) {
        studentList.appendChild(
          createElement("p", "No student memberships found.", "muted")
        );
      } else {
        data.students.forEach(account => {
          studentList.appendChild(
            createAccountCard(account, "student")
          );
        });
      }

      if (data.teachers.length === 0) {
        teacherList.appendChild(
          createElement("p", "No teachers have been appointed yet.", "muted")
        );
      } else {
        data.teachers.forEach(account => {
          teacherList.appendChild(
            createAccountCard(account, "teacher")
          );
        });
      }

      showMessage("Account list updated successfully.");

    } catch (error) {
      showMessage(error.message || "Could not load accounts.", true);
    } finally {
      refreshButton.disabled = false;
    }
  }

  async function changeTeacherRole(userId, action, button) {
    button.disabled = true;
    showMessage(
      action === "appoint"
        ? "Appointing teacher..."
        : "Removing teacher appointment..."
    );

    try {
      const session = await getSession();

      const result = await fetch("/api/education-teachers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token
        },
        body: JSON.stringify({
          action: action,
          user_id: userId
        })
      });

      const data = await result.json();

      if (!result.ok || !data.success) {
        throw new Error(data.error || "The request could not be completed.");
      }

      showMessage(data.message);

      await loadTeacherAccounts();

    } catch (error) {
      showMessage(error.message || "Teacher management failed.", true);
      button.disabled = false;
    }
  }

  refreshButton.addEventListener("click", loadTeacherAccounts);

  async function initialiseFounderPanel() {
    try {
      const session = await getSession();

      if (session.user.id !== FOUNDER_USER_ID) {
        panel.hidden = true;
        return;
      }

      panel.hidden = false;
      await loadTeacherAccounts();

    } catch (error) {
      panel.hidden = true;
    }
  }

  // The main education page creates the Supabase client first.
  initialiseFounderPanel();

  // Keep the panel in sync with sign-in and sign-out events.
  if (window.supabaseClient) {
    window.supabaseClient.auth.onAuthStateChange(function (_event, session) {
      if (session && session.user.id === FOUNDER_USER_ID) {
        panel.hidden = false;
        loadTeacherAccounts();
      } else {
        panel.hidden = true;
        studentList.replaceChildren();
        teacherList.replaceChildren();
      }
    });
  }
})();