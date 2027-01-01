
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

    if (!["https:", "http:"].includes(url.protocol)) return "";
    if (url.username || url.password) return "";

    return url.href;
  } catch {
    return "";
  }
}

const SOCIAL_PLATFORMS = {
  instagram: {
    name: "Instagram",
    hosts: ["instagram.com", "www.instagram.com"]
  },
  tiktok: {
    name: "TikTok",
    hosts: ["tiktok.com", "www.tiktok.com"]
  },
  facebook: {
    name: "Facebook",
    hosts: ["facebook.com", "www.facebook.com", "m.facebook.com"]
  },
  youtube: {
    name: "YouTube",
    hosts: ["youtube.com", "www.youtube.com", "youtu.be"]
  },
  whatsapp: {
    name: "WhatsApp",
    hosts: ["wa.me", "whatsapp.com", "www.whatsapp.com"]
  },
  telegram: {
    name: "Telegram",
    hosts: ["t.me", "telegram.me", "www.telegram.me"]
  },
  x: {
    name: "X",
    hosts: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"]
  },
  linkedin: {
    name: "LinkedIn",
    hosts: ["linkedin.com", "www.linkedin.com"]
  },
  snapchat: {
    name: "Snapchat",
    hosts: ["snapchat.com", "www.snapchat.com"]
  }
};

function safeSocialUrl(platform, value) {
  const config = SOCIAL_PLATFORMS[platform];
  if (!config) return "";

  const result = safeUrl(value);
  if (!result) return "";

  try {
    const url = new URL(result);

    if (!config.hosts.includes(url.hostname.toLowerCase())) {
      return "";
    }

    if (url.port && !["80", "443"].includes(url.port)) {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

function jsonResponse(message, status) {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export async function onRequestGet({ request, env, params }) {
  const requestUrl = new URL(request.url);
  const pathParts = requestUrl.pathname.split("/").filter(Boolean);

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
    "username,display_name,bio,avatar_url,theme,links,social_links,show_social_section,offers,affiliate_disclosure,is_published"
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

  const displayName = String(
    profile.display_name || profile.username
  ).slice(0, 100);

  const bio = String(
    profile.bio || "Discover my links on STREZLESS."
  );

  const uploadedAvatar = safeUrl(profile.avatar_url);

  const defaultAvatar = new URL(
    "/strezless-link-logo.webp",
    requestUrl.origin
  ).href;

  const avatar = uploadedAvatar || defaultAvatar;

  const theme = ["ocean", "violet", "sunset", "light"].includes(profile.theme)
    ? profile.theme
    : "ocean";

  const pageUrl =
    requestUrl.origin +
    "/p/" +
    encodeURIComponent(profile.username);

  // Regular links retain their existing click-tracking route.
  const links = Array.isArray(profile.links)
    ? profile.links.slice(0, 50).map((link, index) => {
        const title = String(
          link?.title || "Visit link"
        ).slice(0, 100);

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

  // Social accounts are validated against their selected platform.
  // Only visible accounts are displayed.
  const socialLinks = Array.isArray(profile.social_links)
    ? profile.social_links.slice(0, 9).map((social) => {
        const platform = String(social?.platform || "").toLowerCase();
        const config = SOCIAL_PLATFORMS[platform];

        if (!config || social?.visible === false) return "";

        const destination = safeSocialUrl(platform, social?.url);

        if (!destination) return "";

        const label = String(
          social?.label || config.name
        ).slice(0, 60);

        return `
          <a class="social-link"
             href="${escapeHtml(destination)}"
             target="_blank"
             rel="noopener noreferrer"
             aria-label="${escapeHtml(label)} on ${escapeHtml(config.name)}">
            <span class="social-platform">${escapeHtml(config.name)}</span>
            <span class="social-label">${escapeHtml(label)}</span>
            <span class="social-arrow" aria-hidden="true">↗</span>
          </a>
        `;
      }).filter(Boolean).join("")
    : "";

  const showSocialSection =
    profile.show_social_section !== false && Boolean(socialLinks);

  const socialSection = showSocialSection
    ? `
      <section class="social-section" aria-label="Social media profiles">
        <h2 class="section-title">CONNECT WITH ME</h2>
        <div class="social-list">
          ${socialLinks}
        </div>
      </section>
    `
    : "";

  // Featured offers are separately displayed on the public profile.
  const offers = Array.isArray(profile.offers)
    ? profile.offers.slice(0, 10).map((offer) => {
        const title = String(
          offer?.title || "Featured offer"
        ).slice(0, 80);

        const description = String(
          offer?.description || ""
        ).slice(0, 240);

        const destination = safeUrl(offer?.url);

        if (!destination) return "";

        return `
          <article class="offer-card">
            <h3>${escapeHtml(title)}</h3>
            ${description
              ? `<p>${escapeHtml(description)}</p>`
              : ""}
            <a class="offer-button"
               href="${escapeHtml(destination)}"
               target="_blank"
               rel="noopener noreferrer">
              View offer <span aria-hidden="true">↗</span>
            </a>
          </article>
        `;
      }).filter(Boolean).join("")
    : "";

  const offersSection = offers
    ? `
      <section class="offers-section" aria-label="Featured offers">
        <h2 class="section-title">FEATURED OFFERS</h2>
        <div class="offers-list">${offers}</div>
      </section>
    `
    : "";

  const disclosureText = String(
    profile.affiliate_disclosure ||
    "Some links on this page are affiliate links. I may earn a commission at no extra cost to you."
  ).slice(0, 500);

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
  <meta property="og:image" content="${escapeHtml(avatar)}">
  <meta property="og:image:alt" content="${escapeHtml(displayName)} profile image">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(avatar)}">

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
      background: #12283a;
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

    .social-section {
      margin-top: 32px;
    }

    .social-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      text-align: left;
    }

    .social-link {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 5px;
      position: relative;
      padding: 14px 35px 14px 14px;
      border: 1px solid #25465b;
      border-radius: 12px;
      background: #102437;
      color: #fff;
      text-decoration: none;
      overflow-wrap: anywhere;
      transition: border-color .2s, transform .2s;
    }

    .social-link:hover {
      border-color: #38d9c2;
      transform: translateY(-2px);
    }

    .social-platform {
      color: #38d9c2;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .7px;
      text-transform: uppercase;
    }

    .social-label {
      font-size: 13px;
      font-weight: 700;
      line-height: 1.4;
    }

    .social-arrow {
      position: absolute;
      right: 13px;
      top: 50%;
      transform: translateY(-50%);
      color: #38d9c2;
    }

    .offers-section {
      margin-top: 34px;
      text-align: left;
    }

    .section-title {
      color: #38d9c2;
      font-size: 12px;
      letter-spacing: 1.5px;
      text-align: center;
      margin: 0 0 15px;
    }

    .offers-list {
      display: grid;
      gap: 13px;
    }

    .offer-card {
      background: #12283a;
      border: 1px solid #315064;
      border-radius: 14px;
      padding: 18px;
      overflow-wrap: anywhere;
    }

    .offer-card h3 {
      margin: 0 0 9px;
      font-size: 17px;
    }

    .offer-card p {
      color: #c5d2df;
      font-size: 13px;
      line-height: 1.6;
      margin: 0 0 15px;
      white-space: pre-wrap;
    }

    .offer-button {
      display: inline-block;
      padding: 11px 15px;
      background: #38d9c2;
      color: #07111f;
      border-radius: 9px;
      text-decoration: none;
      font-size: 13px;
      font-weight: 800;
    }

    .affiliate-disclosure {
      margin-top: 25px;
      padding: 13px;
      border: 1px solid #315064;
      border-radius: 10px;
      background: #0d2030;
      color: #aebfce;
      font-size: 12px;
      line-height: 1.7;
      text-align: left;
      overflow-wrap: anywhere;
    }

    .affiliate-disclosure strong {
      display: block;
      color: #38d9c2;
      margin-bottom: 5px;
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

    body.violet .profile-link,
    body.violet .offer-card,
    body.violet .social-link {
      background: #281b43;
      border-color: #49346d;
    }

    body.violet .avatar { border-color: #bd91ff; }

    body.violet .brand,
    body.violet .username,
    body.violet .section-title,
    body.violet .social-platform,
    body.violet .social-arrow {
      color: #bd91ff;
    }

    body.violet .offer-button { background: #bd91ff; }

    body.sunset { background: #28140f; }

    body.sunset .profile-link,
    body.sunset .offer-card,
    body.sunset .social-link {
      background: #432319;
      border-color: #70402b;
    }

    body.sunset .avatar { border-color: #ffad70; }

    body.sunset .brand,
    body.sunset .username,
    body.sunset .section-title,
    body.sunset .social-platform,
    body.sunset .social-arrow {
      color: #ffad70;
    }

    body.sunset .offer-button { background: #ffad70; }

    body.light {
      background: #f1f5f9;
      color: #142536;
    }

    body.light .bio,
    body.light .offer-card p {
      color: #526477;
    }

    body.light .profile-link,
    body.light .offer-card,
    body.light .social-link {
      background: #fff;
      color: #142536;
      border-color: #d5e0e9;
    }

    body.light .shares a,
    body.light .shares button {
      background: #fff;
      color: #142536;
    }

    body.light footer { color: #65778a; }

    body.light .brand,
    body.light .username,
    body.light .section-title,
    body.light .social-platform,
    body.light .social-arrow {
      color: #087e80;
    }

    body.light .offer-button {
      background: #087e80;
      color: #fff;
    }

    body.light .affiliate-disclosure {
      background: #fff;
      color: #526477;
      border-color: #d5e0e9;
    }

    body.light .affiliate-disclosure strong {
      color: #087e80;
    }

    @media (max-width: 380px) {
      .social-list {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 480px) {
      body { padding: 30px 15px; }
      .profile { max-width: 100%; }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        transition: none !important;
      }
    }
  </style>
</head>

<body class="${escapeHtml(theme)}">
  <main class="profile">
    <div class="brand">STREZLESS</div>

    <img
      class="avatar"
      id="profileAvatar"
      src="${escapeHtml(avatar)}"
      alt="${escapeHtml(displayName)}"
    >

    <h1>${escapeHtml(displayName)}</h1>
    <div class="username">@${escapeHtml(profile.username)}</div>
    <p class="bio">${escapeHtml(description)}</p>

    <section aria-label="Profile links">
      ${links || "<p>No links have been added yet.</p>"}
    </section>

    ${socialSection}

    ${offersSection}

    <div class="affiliate-disclosure">
      <strong>Affiliate disclosure</strong>
      ${escapeHtml(disclosureText)}
    </div>

    <div class="shares">
      <a href="https://wa.me/?text=${encodeURIComponent(pageUrl)}"
         target="_blank"
         rel="noopener noreferrer">WhatsApp</a>

      <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}"
         target="_blank"
         rel="noopener noreferrer">Facebook</a>

      <a href="https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(title)}"
         target="_blank"
         rel="noopener noreferrer">Telegram</a>

      <button type="button" id="copyLink">Copy profile link</button>
    </div>

    <footer>
      Created with <strong>STREZLESS Link Studio</strong>
    </footer>
  </main>

  <script>
    const defaultAvatar = ${JSON.stringify(defaultAvatar)};
    const pageUrl = ${JSON.stringify(pageUrl)};

    const avatarElement = document.getElementById("profileAvatar");

    avatarElement.addEventListener("error", () => {
      avatarElement.onerror = null;
      avatarElement.src = defaultAvatar;
    });

    document.getElementById("copyLink").addEventListener("click", async () => {
      const button = document.getElementById("copyLink");

      try {
        await navigator.clipboard.writeText(pageUrl);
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
