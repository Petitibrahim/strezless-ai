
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
      return json({ error: "Seller order service is not configured." }, 500);
    }

    const authorization = request.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return json({ error: "Please sign in to view seller orders." }, 401);
    }

    // Verify the signed-in user.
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

    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`
    };

    // Find seller profiles belonging to this user only.
    const sellerResponse = await fetch(
      `${supabaseUrl}/rest/v1/seller_profiles?user_id=eq.${encodeURIComponent(user.id)}&select=id,seller_name,verification_status,is_active`,
      { headers }
    );

    if (!sellerResponse.ok) {
      console.error("Seller profile error:", await sellerResponse.text());
      return json({ error: "Unable to verify your seller profile." }, 500);
    }

    const sellers = await sellerResponse.json();

    if (!sellers || sellers.length === 0) {
      return json({
        orders: [],
        message: "No seller profile was found for your account."
      });
    }

    const sellerIds = sellers.map(seller => seller.id);

    // Find products owned by these seller profiles.
    const productResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_products?seller_id=in.(${sellerIds.join(",")})&select=id,product_name,seller_id`,
      { headers }
    );

    if (!productResponse.ok) {
      console.error("Seller products error:", await productResponse.text());
      return json({ error: "Unable to load your products." }, 500);
    }

    const products = await productResponse.json();

    if (!products || products.length === 0) {
      return json({
        orders: [],
        message: "You do not have any products linked to your seller profile yet."
      });
    }

    const productIds = products.map(product => product.id);

    // Find order items containing this seller's products.
    const itemsResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_order_items?product_id=in.(${productIds.join(",")})&select=id,order_id,product_id,product_name,quantity,unit_price,currency&order=created_at.asc`,
      { headers }
    );

    if (!itemsResponse.ok) {
      console.error("Seller order items error:", await itemsResponse.text());
      return json({ error: "Unable to load your order items." }, 500);
    }

    const items = await itemsResponse.json();

    if (!items || items.length === 0) {
      return json({
        orders: [],
        message: "No customer orders have been placed for your products yet."
      });
    }

    const orderIds = [...new Set(items.map(item => item.order_id))];

    // Retrieve only orders linked to those product items.
    const ordersResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_orders?id=in.(${orderIds.join(",")})&select=id,created_at,buyer_name,buyer_phone,delivery_country,delivery_address,total_amount,order_currency,payment_status,order_status&order=created_at.desc`,
      { headers }
    );

    if (!ordersResponse.ok) {
      console.error("Seller orders error:", await ordersResponse.text());
      return json({ error: "Unable to load customer orders." }, 500);
    }

    const orders = await ordersResponse.json();

    const ordersWithItems = orders.map(order => ({
      ...order,
      items: items.filter(item => item.order_id === order.id)
    }));

    return json({
      orders: ordersWithItems,
      message: "Your seller orders loaded successfully."
    });

  } catch (error) {
    console.error("Seller order history error:", error);

    return json({
      error: "An unexpected error occurred while loading seller orders."
    }, 500);
  }
}
