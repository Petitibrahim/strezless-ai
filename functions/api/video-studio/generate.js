
export async function onRequestPost({ request, env }) {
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

    // Verify the Supabase session.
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

    // Verify Founder Premium entitlement.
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
      (!entitlement.expires_at ||
        new Date(entitlement.expires_at).getTime() > Date.now());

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

    // Validate the request body.
    let body;

    try {
      body = await request.json();
    } catch (_) {
      return respond({
        success: false,
        error: "A valid JSON request is required."
      }, 400);
    }

    const prompt = String(body.prompt || "").trim();

    if (!prompt || prompt.length > 20000) {
      return respond({
        success: false,
        error: "Enter a prompt between 1 and 20,000 characters."
      }, 400);
    }

    // Explicit confirmation is required before any paid submission.
    if (body.confirmPaidGeneration !== true) {
      return respond({
        success: false,
        generationSubmitted: false,
        confirmationRequired: true,
        model: "fal-ai/veo3.1/fast",
        duration: "4s",
        resolution: "1080p",
        aspectRatio: "9:16",
        audio: false,
        estimatedCostUsd: 0.40,
        error: "Paid generation has not been authorized."
      }, 409);
    }

    // Fixed settings: the client cannot change these values.
    const generationInput = {
      prompt,
      duration: "4s",
      aspect_ratio: "9:16",
      resolution: "1080p",
      generate_audio: false,
      auto_fix: true
    };

    const falResponse = await fetch(
      "https://queue.fal.run/fal-ai/veo3.1/fast",
      {
        method: "POST",
        headers: {
          "Authorization": `Key ${falKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(generationInput)
      }
    );

    if (!falResponse.ok) {
      return respond({
        success: false,
        generationSubmitted: false,
        error: "fal.ai could not accept the generation request.",
        providerStatus: falResponse.status
      }, 502);
    }

    const queue = await falResponse.json();

    if (!queue.request_id || !queue.status_url || !queue.response_url) {
      return respond({
        success: false,
        generationSubmitted: false,
        error: "fal.ai returned an incomplete queue response."
      }, 502);
    }

    return respond({
      success: true,
      generationSubmitted: true,
      model: "fal-ai/veo3.1/fast",
      requestId: queue.request_id,
      status: queue.status || "IN_QUEUE",
      statusUrl: queue.status_url,
      responseUrl: queue.response_url,
      queuePosition: queue.queue_position ?? null,
      settings: {
        duration: "4s",
        resolution: "1080p",
        aspectRatio: "9:16",
        audio: false,
        estimatedCostUsd: 0.40
      },
      message: "Generation request submitted to fal.ai."
    });

  } catch (_) {
    return respond({
      success: false,
      generationSubmitted: false,
      error: "An internal server error occurred."
    }, 500);
  }
}
