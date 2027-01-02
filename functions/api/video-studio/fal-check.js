
export async function onRequestGet({ request, env }) {
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  const respond = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });

  try {
    const supabaseUrl = env.SUPABASE_URL;
    const anonKey = env.SUPABASE_ANON_KEY;
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
    const falKey = env.FAL_KEY;

    if (!supabaseUrl || !anonKey || !serviceKey || !falKey) {
      return respond({
        success: false,
        error: "Server configuration is incomplete."
      }, 500);
    }

    // Require an authenticated Supabase session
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

    const baseUrl = supabaseUrl.replace(/\/$/, "");

    // Verify the Supabase user
    const authResponse = await fetch(
      `${baseUrl}/auth/v1/user`,
      {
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

    // Verify Founder Premium entitlement
    const query = new URLSearchParams({
      select: "account_role,plan,is_active,expires_at",
      user_id: `eq.${user.id}`,
      limit: "1"
    });

    const entitlementResponse = await fetch(
      `${baseUrl}/rest/v1/video_studio_entitlements?${query}`,
      {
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
      (
        !entitlement.expires_at ||
        new Date(entitlement.expires_at).getTime() > Date.now()
      );

    const founderActive = Boolean(
      entitlement &&
      entitlement.account_role === "founder" &&
      entitlement.plan === "premium" &&
      entitlement.is_active === true &&
      notExpired
    );

    if (!founderActive) {
      return respond({
        success: false,
        error: "Active Founder Premium access is required."
      }, 403);
    }

    // Read-only fal.ai API check. No generation request is submitted.
    const falResponse = await fetch(
      "https://api.fal.ai/v1/models?limit=1",
      {
        method: "GET",
        headers: {
          "Authorization": `Key ${falKey}`,
          "Accept": "application/json"
        }
      }
    );

    if (!falResponse.ok) {
      if (falResponse.status === 401) {
        return respond({
          success: false,
          error: "fal.ai rejected the API key. Check the Cloudflare FAL_KEY secret."
        }, 502);
      }

      if (falResponse.status === 403) {
        return respond({
          success: false,
          error: "fal.ai denied access. Check the API key permissions."
        }, 502);
      }

      return respond({
        success: false,
        error: "fal.ai connection check failed.",
        providerStatus: falResponse.status
      }, 502);
    }

    return respond({
      success: true,
      authenticated: true,
      founderPremium: true,
      falConnected: true,
      checkType: "read_only",
      generationSubmitted: false,
      message: "STREZLESS Video Studio fal.ai connection verified."
    });

  } catch (error) {
    return respond({
      success: false,
      error: "An internal server error occurred."
    }, 500);
  }
}
