
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequestPost({ request, env }) {
  try {
    const supabaseUrl = env.SUPABASE_URL;
    const anonKey = env.SUPABASE_ANON_KEY;
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json(
        { error: "Marketplace order service is not configured." },
        500
      );
    }

    const authorization = request.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return json({ error: "Please sign in before placing an order." }, 401);
    }

    // Verify the customer's access token with Supabase.
    const userResponse = await fetch(
      `${supabaseUrl}/auth/v1/user`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!userResponse.ok) {
      return json({ error: "Your session is invalid. Please sign in again." }, 401);
    }

    const user = await userResponse.json();

    if (!user || !user.id) {
      return json({ error: "Unable to verify your account." }, 401);
    }

    const body = await request.json();

    const buyerName = String(body.buyer_name || "").trim();
    const buyerPhone = String(body.buyer_phone || "").trim();
    const deliveryCountry = String(body.delivery_country || "").trim();
    const deliveryAddress = String(body.delivery_address || "").trim();

    if (
      !buyerName ||
      !buyerPhone ||
      !deliveryCountry ||
      !deliveryAddress
    ) {
      return json(
        { error: "Please complete all customer and delivery details." },
        400
      );
    }

    if (
      buyerName.length > 150 ||
      buyerPhone.length > 40 ||
      deliveryCountry.length > 100 ||
      deliveryAddress.length > 1000
    ) {
      return json({ error: "One or more fields are too long." }, 400);
    }

    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      return json({ error: "Your cart is empty or contains too many items." }, 400);
    }

    const items = [];
    const seenProducts = new Set();

    for (const item of body.items) {
      const productId = String(item.product_id || "");
      const quantity = Number(item.quantity);

      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId) ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > 1000
      ) {
        return json({ error: "Your cart contains an invalid product or quantity." }, 400);
      }

      if (seenProducts.has(productId)) {
        return json({ error: "Your cart contains a duplicate product." }, 400);
      }

      seenProducts.add(productId);
      items.push({
        product_id: productId,
        quantity
      });
    }

    // Call the protected database function using the service role.
    const orderResponse = await fetch(
      `${supabaseUrl}/rest/v1/rpc/create_marketplace_order`,
      {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          p_buyer_id: user.id,
          p_buyer_name: buyerName,
          p_buyer_phone: buyerPhone,
          p_delivery_country: deliveryCountry,
          p_delivery_address: deliveryAddress,
          p_items: items
        })
      }
    );

    const result = await orderResponse.json();

    if (!orderResponse.ok) {
      console.error("Order database error:", result);

      return json(
        {
          error: result.message ||
            result.details ||
            "Unable to create your order. Please check your cart and try again."
        },
        400
      );
    }

    return json({
      message: "Your order was created successfully. Payment is still pending.",
      order: result
    });

  } catch (error) {
    console.error("Marketplace order error:", error);

    return json(
      { error: "An unexpected error occurred while creating your order." },
      500
    );
  }
}
