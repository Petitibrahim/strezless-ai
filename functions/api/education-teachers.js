/**
 * STREZLESS EDUCATION
 * Secure Founder-only Teacher Management API
 *
 * GET  /api/education-teachers
 *      Lists registered students and teachers.
 *
 * POST /api/education-teachers
 *      action: "appoint" — appoint a student as a teacher.
 *      action: "remove"  — return a teacher to student status.
 *
 * Only the authorized, active Founder can use this API.
 */

const FOUNDER_USER_ID =
  "3fb53625-51db-4a51-958f-7f1c02a0aec6";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function response(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

/**
 * Authenticate the request and verify Founder authorization.
 * The Founder ID and active database membership must both match.
 */
async function authenticateFounder(request, env) {
  const authorization = request.headers.get("Authorization");

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return {
      error: response({
        success: false,
        error: "Please log in first."
      }, 401)
    };
  }

  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_ANON_KEY ||
    !env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return {
      error: response({
        success: false,
        error: "Server configuration is incomplete."
      }, 500)
    };
  }

  // Verify the Supabase login session.
  const authResponse = await fetch(
    `${env.SUPABASE_URL}/auth/v1/user`,
    {
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: authorization
      }
    }
  );

  if (!authResponse.ok) {
    return {
      error: response({
        success: false,
        error: "Your login session is invalid or expired."
      }, 401)
    };
  }

  const user = await authResponse.json();

  if (!user || !UUID_PATTERN.test(user.id || "")) {
    return {
      error: response({
        success: false,
        error: "Could not verify your account."
      }, 401)
    };
  }

  // Restrict access to the authorized Founder account.
  if (user.id !== FOUNDER_USER_ID) {
    return {
      error: response({
        success: false,
        error: "Only the authorized STREZLESS Founder can manage teachers."
      }, 403)
    };
  }

  const adminHeaders = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json"
  };

  // Verify the Founder's role and active status in the database.
  const founderUrl =
    `${env.SUPABASE_URL}/rest/v1/education_memberships` +
    `?user_id=eq.${encodeURIComponent(user.id)}` +
    `&select=user_id,account_role,subscription_status`;

  const founderResponse = await fetch(founderUrl, {
    headers: adminHeaders
  });

  if (!founderResponse.ok) {
    return {
      error: response({
        success: false,
        error: "Could not verify Founder authorization."
      }, 500)
    };
  }

  const founderRows = await founderResponse.json();
  const founder = founderRows[0];

  if (
    !founder ||
    founder.account_role !== "founder" ||
    founder.subscription_status !== "active"
  ) {
    return {
      error: response({
        success: false,
        error: "Only an active Founder can manage teachers."
      }, 403)
    };
  }

  return {
    user,
    adminHeaders
  };
}

/**
 * GET: List student and teacher memberships.
 */
export async function onRequestGet({ request, env }) {
  try {
    const auth = await authenticateFounder(request, env);

    if (auth.error) {
      return auth.error;
    }

    const url = new URL(
      `${env.SUPABASE_URL}/rest/v1/education_memberships`
    );

    url.searchParams.set(
      "select",
      "user_id,account_role,membership_plan,subscription_status,started_at,expires_at,created_at"
    );

    url.searchParams.set(
      "account_role",
      "in.(student,teacher)"
    );

    url.searchParams.set(
      "order",
      "created_at.desc"
    );

    url.searchParams.set("limit", "200");

    const listResponse = await fetch(url.toString(), {
      headers: auth.adminHeaders
    });

    if (!listResponse.ok) {
      return response({
        success: false,
        error: "Could not load student and teacher accounts."
      }, 500);
    }

    const rows = await listResponse.json();

    const students = rows.filter(
      item => item.account_role === "student"
    );

    const teachers = rows.filter(
      item => item.account_role === "teacher"
    );

    return response({
      success: true,
      total_accounts: rows.length,
      total_students: students.length,
      total_teachers: teachers.length,
      students,
      teachers
    });

  } catch (error) {
    console.error("Education teacher listing error:", error);

    return response({
      success: false,
      error: "An unexpected server error occurred."
    }, 500);
  }
}

/**
 * POST: Appoint a student or remove a teacher appointment.
 */
export async function onRequestPost({ request, env }) {
  try {
    const auth = await authenticateFounder(request, env);

    if (auth.error) {
      return auth.error;
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return response({
        success: false,
        error: "A valid JSON request is required."
      }, 400);
    }

    const action =
      typeof body.action === "string"
        ? body.action.trim()
        : "";

    const targetUserId =
      typeof body.user_id === "string"
        ? body.user_id.trim()
        : "";

    if (!["appoint", "remove"].includes(action)) {
      return response({
        success: false,
        error: "Invalid teacher-management action."
      }, 400);
    }

    if (!UUID_PATTERN.test(targetUserId)) {
      return response({
        success: false,
        error: "A valid student account ID is required."
      }, 400);
    }

    // Never allow the Founder account to be changed.
    if (targetUserId === auth.user.id) {
      return response({
        success: false,
        error: "You cannot change your own Founder role."
      }, 403);
    }

    const adminHeaders = auth.adminHeaders;

    // Confirm that the selected account exists.
    const targetUrl =
      `${env.SUPABASE_URL}/rest/v1/education_memberships` +
      `?user_id=eq.${encodeURIComponent(targetUserId)}` +
      `&select=user_id,account_role`;

    const targetResponse = await fetch(targetUrl, {
      headers: adminHeaders
    });

    if (!targetResponse.ok) {
      return response({
        success: false,
        error: "Could not verify the selected account."
      }, 500);
    }

    const targetRows = await targetResponse.json();
    const target = targetRows[0];

    if (!target) {
      return response({
        success: false,
        error: "This account has no education membership."
      }, 404);
    }

    if (target.account_role === "founder") {
      return response({
        success: false,
        error: "Founder accounts cannot be changed through teacher management."
      }, 403);
    }

    if (
      action === "appoint" &&
      target.account_role !== "student"
    ) {
      return response({
        success: false,
        error: "Only student accounts can be appointed as teachers."
      }, 409);
    }

    if (
      action === "remove" &&
      target.account_role !== "teacher"
    ) {
      return response({
        success: false,
        error: "The selected account is not currently a teacher."
      }, 409);
    }

    const newRole =
      action === "appoint" ? "teacher" : "student";

    // Update only if the account still has its expected previous role.
    const updateUrl =
      `${env.SUPABASE_URL}/rest/v1/education_memberships` +
      `?user_id=eq.${encodeURIComponent(targetUserId)}` +
      `&account_role=eq.${encodeURIComponent(target.account_role)}`;

    const updateResponse = await fetch(updateUrl, {
      method: "PATCH",
      headers: {
        ...adminHeaders,
        Prefer: "return=representation"
      },
      body: JSON.stringify({
        account_role: newRole,
        updated_at: new Date().toISOString()
      })
    });

    if (!updateResponse.ok) {
      return response({
        success: false,
        error: "The teacher role could not be updated."
      }, 500);
    }

    const updatedRows = await updateResponse.json();

    if (!updatedRows || updatedRows.length !== 1) {
      return response({
        success: false,
        error: "The account was not updated. Please refresh and try again."
      }, 409);
    }

    return response({
      success: true,
      action,
      user_id: targetUserId,
      account_role: newRole,
      message: action === "appoint"
        ? "Teacher appointment completed."
        : "Teacher appointment removed."
    });

  } catch (error) {
    console.error("Education teacher management error:", error);

    return response({
      success: false,
      error: "An unexpected server error occurred."
    }, 500);
  }
}