
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function jsonResponse(message, status) {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequestGet({ request, env, params }) {
  const pathParts = new URL(request.url).pathname.split("/").filter(Boolean);
  const rawUsername =
    params?.username || pathParts[pathParts.length - 1] || "";

  let username = "";

  try {
    username = decodeURIComponent(String(rawUsername)).toLowerCase();
  } catch {
    return jsonResponse("Invalid profile username.", 400);
  }

  if (!/^[a-z0-9_-]{3,30}$/.test(username)) {
    return jsonResponse("Invalid profile username.", 400);
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse("Server configuration is incomplete.", 500);
  }

  const supabaseUrl = env.SUPABASE_URL.replace(/\/+$/, "");
  const endpoint = new URL(
    `${supabaseUrl}/rest/v1/strezless_link_profiles`
  );

  endpoint.searchParams.set(
    "select",
    "username,display_name,bio,avatar_url,theme,links,is_published"
  );
  endpoint.searchParams.set("username", `eq.${username}`);
  endpoint.searchParams.set("is_published", "eq.true");
  endpoint.searchParams.set("limit", "1");

  let profile;

  try {
    const response = await fetch(endpoint.toString(), {
      headers: {
        "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      return jsonResponse("Unable to load this profile.", 502);
    }

    const profiles = await response.json();
    profile = profiles?.[0];
  } catch {
    return jsonResponse("Unable to load this profile.", 502);
  }

  if (!profile || !profile.is_published) {
    return jsonResponse(
      "This profile does not exist or is not published.",
      404
    );
  }

  const displayName = String(profile.display_name || profile.username);
  const bio = String(profile.bio || "Discover my links on STREZLESS.");
  const avatar = safeUrl(profile.avatar_url);

  const theme = ["ocean", "violet", "sunset", "light"].includes(profile.theme)
    ? profile.theme
    : "ocean";

  const pageUrl =
    new URL(request.url).origin +
    "/p/" +
    encodeURIComponent(profile.username);

    const links = Array.isArray(profile.links)
    ? profile.links.slice(0, 50).map((link, index) => {
        const title = String(link?.title || "Visit link").slice(0, 100);
        const destination = safeUrl(link?.url);

        if (!destination) return "";

        const trackingUrl =
          `/go/${encodeURIComponent(profile.username)}/${index}`;

        return `
          <a class="profile-link"
             href="${escapeHtml(trackingUrl)}"
             target="_blank"
             rel="noopener noreferrer">
            ${escapeHtml(title)}
            <span aria-hidden="true">↗</span>
          </a>
        `;
      }).filter(Boolean).join("")
    : "";

  const title = `${displayName} | STREZLESS`;
  const description = bio.slice(0, 300);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(pageUrl)}">

  <meta property="og:type" content="profile">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(pageUrl)}">
  ${avatar ? `<meta property="og:image" content="${escapeHtml(avatar)}">` : ""}

  <meta name="twitter:card" content="${avatar ? "summary_large_image" : "summary"}">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  ${avatar ? `<meta name="twitter:image" content="${escapeHtml(avatar)}">` : ""}

  <meta name="theme-color" content="#07111f">

  <style>
    * { box-sizing: border-box; }

    body {
      margin: 0;
      min-height: 100vh;
      padding: 40px 18px;
      display: flex;
      justify-content: center;
      align-items: center;
      font-family: Arial, sans-serif;
      background: #07111f;
      color: #fff;
    }

    .profile {
      width: 100%;
      max-width: 520px;
      text-align: center;
    }

    .brand {
      color: #38d9c2;
      font-weight: 800;
      letter-spacing: 3px;
      font-size: 13px;
      margin-bottom: 30px;
    }

    .avatar {
      width: 112px;
      height: 112px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #38d9c2;
      margin-bottom: 18px;
    }

    .avatar-fallback {
      width: 112px;
      height: 112px;
      margin: 0 auto 18px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: #123044;
      color: #38d9c2;
      font-size: 42px;
      font-weight: bold;
    }

    h1 {
      margin: 0 0 10px;
      font-size: 29px;
      overflow-wrap: anywhere;
    }

    .username {
      color: #38d9c2;
      margin-bottom: 17px;
    }

    .bio {
      color: #c5d2df;
      line-height: 1.7;
      margin: 0 auto 28px;
      overflow-wrap: anywhere;
    }

    .profile-link {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 17px 20px;
      margin: 12px 0;
      border-radius: 13px;
      text-decoration: none;
      color: #fff;
      background: #12283a;
      border: 1px solid #25465b;
      font-weight: 700;
      transition: transform .2s, border-color .2s;
      overflow-wrap: anywhere;
    }

    .profile-link:hover {
      transform: translateY(-2px);
      border-color: #38d9c2;
    }

    .shares {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 30px;
    }

    .shares a, .shares button {
      border: 1px solid #315064;
      border-radius: 9px;
      background: #102437;
      color: #fff;
      padding: 11px 14px;
      font-size: 13px;
      text-decoration: none;
      cursor: pointer;
    }

    .shares a:hover, .shares button:hover {
      border-color: #38d9c2;
    }

    footer {
      margin-top: 38px;
      color: #8294a5;
      font-size: 12px;
    }

    footer strong { color: #38d9c2; }

    body.violet { background: #160f2b; }
    body.violet .profile-link { background: #281b43; border-color: #49346d; }
    body.violet .avatar { border-color: #bd91ff; }
    body.violet .brand, body.violet .username { color: #bd91ff; }

    body.sunset { background: #28140f; }
    body.sunset .profile-link { background: #432319; border-color: #70402b; }
    body.sunset .avatar { border-color: #ffad70; }
    body.sunset .brand, body.sunset .username { color: #ffad70; }

    body.light { background: #f1f5f9; color: #142536; }
    body.light .bio { color: #526477; }
    body.light .profile-link { background: #fff; color: #142536; border-color: #d5e0e9; }
    body.light .shares a, body.light .shares button { background: #fff; color: #142536; }
    body.light footer { color: #65778a; }
    body.light .avatar-fallback { background: #dceeea; }
  </style>
</head>

<body class="${escapeHtml(theme)}">
  <main class="profile">
    <div class="brand">STREZLESS</div>

    ${
      avatar
        ? `<img class="avatar" src="${escapeHtml(avatar)}" alt="${escapeHtml(displayName)}">`
        : `<div class="avatar-fallback">${escapeHtml(displayName.charAt(0).toUpperCase())}</div>`
    }

    <h1>${escapeHtml(displayName)}</h1>
    <div class="username">@${escapeHtml(profile.username)}</div>
    <p class="bio">${escapeHtml(description)}</p>

    <section aria-label="Profile links">
      ${links || "<p>No links have been added yet.</p>"}
    </section>

    <div class="shares">
      <a href="https://wa.me/?text=${encodeURIComponent(pageUrl)}"
         target="_blank" rel="noopener noreferrer">WhatsApp</a>

      <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}"
         target="_blank" rel="noopener noreferrer">Facebook</a>

      <a href="https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(title)}"
         target="_blank" rel="noopener noreferrer">Telegram</a>

      <button type="button" id="copyLink">Copy profile link</button>
    </div>

    <footer>Created with <strong>STREZLESS Link Studio</strong></footer>
  </main>

  <script>
    document.getElementById("copyLink").addEventListener("click", async () => {
      const button = document.getElementById("copyLink");

      try {
        await navigator.clipboard.writeText(${JSON.stringify(pageUrl)});
        button.textContent = "Link copied!";
      } catch {
        button.textContent = "Copy unavailable";
      }
    });
  </script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=60, s-maxage=300",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin"
    }
  });
}
