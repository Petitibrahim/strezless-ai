
export async function onRequestGet({ request, env }) {
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  const respond = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });

  try {
    // Check required server-side configuration
    const supabaseUrl = env.SUPABASE_URL;
    const anonKey = env.SUPABASE_ANON_KEY;
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return respond({
        success: false,
        error: "Server configuration is incomplete."
      }, 500);
    }

    // Read the user's access token
    const authorization = request.headers.get("Authorization");

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return respond({
        success: false,
        error: "Authentication required."
      }, 401);
    }

    const accessToken = authorization.slice(7).trim();

    if (!accessToken) {
      return respond({
        success: false,
        error: "Invalid access token."
      }, 401);
    }

    // Verify the token directly with Supabase Auth
    const authResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`,
      {
        method: "GET",
        headers: {
          "apikey": anonKey,
          "Authorization": `Bearer ${accessToken}`
        }
      }
    );

    if (!authResponse.ok) {
      return respond({
        success: false,
        error: "Invalid or expired login session."
      }, 401);
    }

    const user = await authResponse.json();

    if (!user || !user.id) {
      return respond({
        success: false,
        error: "Unable to identify account."
      }, 401);
    }

    // Retrieve the entitlement using the server-only service key
    const query = new URLSearchParams({
      select: "account_role,plan,is_active,expires_at",
      user_id: `eq.${user.id}`,
      limit: "1"
    });

    const entitlementResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/rest/v1/video_studio_entitlements?${query}`,
      {
        method: "GET",
        headers: {
          "apikey": serviceKey,
          "Authorization": `Bearer ${serviceKey}`
        }
      }
    );

    if (!entitlementResponse.ok) {
      return respond({
        success: false,
        error: "Unable to verify account entitlement."
      }, 500);
    }

    const entitlements = await entitlementResponse.json();
    const entitlement = entitlements[0] || null;

    const notExpired =
      entitlement &&
      (!entitlement.expires_at ||
        new Date(entitlement.expires_at).getTime() > Date.now());

    const active = Boolean(
      entitlement &&
      entitlement.is_active === true &&
      notExpired
    );

    const premium = Boolean(
      active &&
      entitlement.plan === "premium"
    );

    const founder = Boolean(
      premium &&
      entitlement.account_role === "founder"
    );

    return respond({
      success: true,
      user: {
        id: user.id,
        email: user.email || null
      },
      entitlement: {
        account_role: entitlement?.account_role || "user",
        plan: entitlement?.plan || "free",
        is_active: active,
        is_premium: premium,
        is_founder: founder,
        expires_at: entitlement?.expires_at || null
      }
    });

  } catch (error) {
    // Do not expose internal secrets or detailed server errors
    return respond({
      success: false,
      error: "An internal server error occurred."
    }, 500);
  }
}
