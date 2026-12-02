
const json = (data, status = 200) => {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
};

async function authenticateAdmin(request, env) {
  const authorization = request.headers.get("Authorization");

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return { error: json({ error: "Authentication required." }, 401) };
  }

  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_ANON_KEY ||
    !env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return { error: json({ error: "Server configuration is incomplete." }, 500) };
  }

  const accessToken = authorization.slice(7);

  // Verify the signed-in user with Supabase Auth.
  const authResponse = await fetch(
    `${env.SUPABASE_URL}/auth/v1/user`,
    {
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`
      }
    }
  );

  if (!authResponse.ok) {
    return { error: json({ error: "Invalid or expired session." }, 401) };
  }

  const user = await authResponse.json();

  // Check administrator permission using the server-only service key.
  const adminResponse = await fetch(
    `${env.SUPABASE_URL}/rest/v1/marketplace_admins?user_id=eq.${encodeURIComponent(user.id)}&select=user_id&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
      }
    }
  );

  if (!adminResponse.ok) {
    return { error: json({ error: "Unable to verify administrator access." }, 500) };
  }

  const admins = await adminResponse.json();

  if (!admins.length) {
    return { error: json({ error: "Administrator access denied." }, 403) };
  }

  return { user };
}

// GET: List seller registrations for administrators.
export async function onRequestGet({ request, env }) {
  try {
    const result = await authenticateAdmin(request, env);

    if (result.error) return result.error;

    const response = await fetch(
      `${env.SUPABASE_URL}/rest/v1/seller_profiles?select=id,created_at,seller_type,seller_name,country,phone,verification_status,is_active,user_id&order=created_at.desc`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
        }
      }
    );

    if (!response.ok) {
      return json({ error: "Could not load seller registrations." }, 500);
    }

    const sellers = await response.json();

    return json({ success: true, sellers });

  } catch (error) {
    return json({ error: "Server error while loading sellers." }, 500);
  }
}

// POST: Approve or reject a seller.
export async function onRequestPost({ request, env }) {
  try {
    const result = await authenticateAdmin(request, env);

    if (result.error) return result.error;

    let body;

    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid request body." }, 400);
    }

    const { seller_id, action } = body;

    if (
      typeof seller_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seller_id)
    ) {
      return json({ error: "A valid seller ID is required." }, 400);
    }

    if (!["approve", "reject"].includes(action)) {
      return json({ error: "Action must be approve or reject." }, 400);
    }

    const approved = action === "approve";

    const updateResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/seller_profiles?id=eq.${encodeURIComponent(seller_id)}`,
      {
        method: "PATCH",
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=representation"
        },
        body: JSON.stringify({
          verification_status: approved ? "approved" : "rejected",
          is_active: approved
        })
      }
    );

    if (!updateResponse.ok) {
      return json({ error: "Could not update seller approval." }, 500);
    }

    const updatedSellers = await updateResponse.json();

    if (!updatedSellers.length) {
      return json({ error: "Seller registration not found." }, 404);
    }

    return json({
      success: true,
      message: approved
        ? "Seller approved and activated successfully."
        : "Seller rejected successfully.",
      seller: updatedSellers[0]
    });

  } catch (error) {
    return json({ error: "Server error while updating seller." }, 500);
  }
}
