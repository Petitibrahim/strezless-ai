
/**
 * STREZLESS EDUCATION
 * Secure Founder-only Teacher Management API
 *
 * Endpoint: POST /api/education-teachers
 *
 * Actions:
 *   appoint — appoint an existing student as a teacher
 *   remove  — return an existing teacher to student status
 *
 * Only the authenticated Founder can perform these actions.
 */

function response(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function onRequestPost({ request, env }) {
  try {
    const authorization = request.headers.get("Authorization");

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return response({
        success: false,
        error: "Please log in first."
      }, 401);
    }

    if (
      !env.SUPABASE_URL ||
      !env.SUPABASE_ANON_KEY ||
      !env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      return response({
        success: false,
        error: "Server configuration is incomplete."
      }, 500);
    }

    // Verify the authenticated Supabase user.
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
      return response({
        success: false,
        error: "Your login session is invalid or expired."
      }, 401);
    }

    const user = await authResponse.json();

    if (!user || !UUID_PATTERN.test(user.id || "")) {
      return response({
        success: false,
        error: "Could not verify your account."
      }, 401);
    }

// Restrict teacher management to the authorized STREZLESS Founder.
const FOUNDER_USER_ID =
  "3fb53625-51db-4a51-958f-7f1c02a0aec6";

if (user.id !== FOUNDER_USER_ID) {
  return response({
    success: false,
    error: "Only the authorized STREZLESS Founder can manage teachers."
  }, 403);
}

    // Read and validate the requested action.
    const body = await request.json();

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

    // Never allow a Founder account to be changed by this endpoint.
    if (targetUserId === user.id) {
      return response({
        success: false,
        error: "You cannot change your own Founder role."
      }, 403);
    }

    const adminHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json"
    };

    // Verify the caller's Founder role directly in the database.
    const founderResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/education_memberships` +
      `?user_id=eq.${encodeURIComponent(user.id)}` +
      `&select=user_id,account_role,subscription_status`,
      { headers: adminHeaders }
    );

    if (!founderResponse.ok) {
      return response({
        success: false,
        error: "Could not verify Founder authorization."
      }, 500);
    }

    const founderRows = await founderResponse.json();
    const founder = founderRows[0];

    if (
      !founder ||
      founder.account_role !== "founder" ||
      founder.subscription_status !== "active"
    ) {
      return response({
        success: false,
        error: "Only an active Founder can manage teachers."
      }, 403);
    }

    // Confirm the target account exists and has an eligible role.
    const targetResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/education_memberships` +
      `?user_id=eq.${encodeURIComponent(targetUserId)}` +
      `&select=user_id,account_role`,
      { headers: adminHeaders }
    );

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

    if (action === "appoint" && target.account_role !== "student") {
      return response({
        success: false,
        error: "Only student accounts can be appointed as teachers."
      }, 409);
    }

    if (action === "remove" && target.account_role !== "teacher") {
      return response({
        success: false,
        error: "The selected account is not currently a teacher."
      }, 409);
    }

    const newRole = action === "appoint" ? "teacher" : "student";

    // Change the role only after server-side authorization.
    const updateResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/education_memberships` +
      `?user_id=eq.${encodeURIComponent(targetUserId)}` +
      `&account_role=eq.${encodeURIComponent(target.account_role)}`,
      {
        method: "PATCH",
        headers: {
          ...adminHeaders,
          Prefer: "return=representation"
        },
        body: JSON.stringify({
          account_role: newRole,
          updated_at: new Date().toISOString()
        })
      }
    );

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
