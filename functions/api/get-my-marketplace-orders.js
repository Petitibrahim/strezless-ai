
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequestGet({ request, env }) {
  try {
    const supabaseUrl = env.SUPABASE_URL;
    const anonKey = env.SUPABASE_ANON_KEY;
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ error: "Order history service is not configured." }, 500);
    }

    const authorization = request.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return json({ error: "Please sign in to view your orders." }, 401);
    }

    // Verify the customer's session with Supabase.
    const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`
      }
    });

    if (!userResponse.ok) {
      return json({ error: "Your session is invalid. Please sign in again." }, 401);
    }

    const user = await userResponse.json();

    if (!user || !user.id) {
      return json({ error: "Unable to verify your account." }, 401);
    }

    // Retrieve only this customer's orders.
    const ordersResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_orders?buyer_id=eq.${encodeURIComponent(user.id)}&select=id,created_at,buyer_name,buyer_phone,delivery_country,delivery_address,total_amount,order_currency,payment_status,order_status&order=created_at.desc`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`
        }
      }
    );

    if (!ordersResponse.ok) {
      const error = await ordersResponse.json();
      console.error("Order history database error:", error);

      return json({
        error: "Unable to load your orders. Please try again."
      }, 500);
    }

    const orders = await ordersResponse.json();

    if (orders.length === 0) {
      return json({
        orders: [],
        message: "You have not placed any orders yet."
      });
    }

    const orderIds = orders.map(order => order.id);

    const itemsResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_order_items?order_id=in.(${orderIds.join(",")})&select=id,order_id,product_id,product_name,quantity,unit_price,currency&order=created_at.asc`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`
        }
      }
    );

    if (!itemsResponse.ok) {
      console.error("Order items database error:", await itemsResponse.text());

      return json({
        error: "Unable to load your order items."
      }, 500);
    }

    const items = await itemsResponse.json();

    const ordersWithItems = orders.map(order => ({
      ...order,
      items: items.filter(item => item.order_id === order.id)
    }));

    return json({
      orders: ordersWithItems,
      message: "Your orders loaded successfully."
    });

  } catch (error) {
    console.error("Customer order history error:", error);

    return json({
      error: "An unexpected error occurred while loading your orders."
    }, 500);
  }
}
