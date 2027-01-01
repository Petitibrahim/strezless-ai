
function jsonResponse(message, status = 400) {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

function safeUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol)
      ? url.href
      : "";
  } catch {
    return "";
  }
}

export async function onRequestGet({ request, env, params }) {
  const username = String(params?.username || "").toLowerCase();
  const indexText = String(params?.index || "");

  if (
    !/^[a-z0-9_-]{3,30}$/.test(username) ||
    !/^\d{1,2}$/.test(indexText)
  ) {
    return jsonResponse("Invalid link.", 400);
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse("Server configuration is incomplete.", 500);
  }

  const index = Number(indexText);
  const base = env.SUPABASE_URL.replace(/\/+$/, "");

  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    Accept: "application/json"
  };

  try {
    const profileUrl = new URL(
      base + "/rest/v1/strezless_link_profiles"
    );

    profileUrl.searchParams.set(
      "select",
      "id,owner_id,username,links,is_published"
    );
    profileUrl.searchParams.set("username", `eq.${username}`);
    profileUrl.searchParams.set("is_published", "eq.true");
    profileUrl.searchParams.set("limit", "1");

    const response = await fetch(profileUrl.toString(), { headers });

    if (!response.ok) {
      return jsonResponse("Unable to load this link.", 502);
    }

    const profiles = await response.json();
    const profile = profiles?.[0];

    if (!profile || !profile.is_published ||
        !Array.isArray(profile.links)) {
      return jsonResponse("This profile is unavailable.", 404);
    }

    const link = profile.links[index];
    const destination = safeUrl(link?.url);

    if (!destination) {
      return jsonResponse("This link is unavailable.", 404);
    }

    const clickPayload = {
      profile_id: profile.id,
      owner_id: profile.owner_id,
      link_index: index,
      link_title: String(link.title || "Untitled link").slice(0, 100),
      destination_url: destination,
      referrer_host: (() => {
        try {
          const ref = request.headers.get("Referer");
          return ref ? new URL(ref).hostname.slice(0, 255) : null;
        } catch {
          return null;
        }
      })()
    };

    // Tracking failure must not prevent visitors opening the link.
    try {
      await fetch(base + "/rest/v1/strezless_link_clicks", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify(clickPayload)
      });
    } catch {
      // Continue to the destination.
    }

    return new Response(null, {
      status: 302,
      headers: {
        Location: destination,
        "Cache-Control": "no-store",
        "Referrer-Policy": "strict-origin-when-cross-origin"
      }
    });

  } catch {
    return jsonResponse("Unable to process this link.", 502);
  }
}
