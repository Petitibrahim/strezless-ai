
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
      return json({
        error: "Order status service is not configured."
      }, 500);
    }

    // Verify the customer's authenticated session.
    const authorization = request.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return json({ error: "Please sign in first." }, 401);
    }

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
      return json({
        error: "Your session is invalid. Please sign in again."
      }, 401);
    }

    const user = await userResponse.json();

    if (!user || !user.id) {
      return json({
        error: "Unable to verify your account."
      }, 401);
    }

    // Read and validate the requested update.
    const body = await request.json();

    const orderId = String(body.order_id || "");
    const newStatus = String(body.status || "").toLowerCase();

    const validStatuses = [
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled"
    ];

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(orderId)) {
      return json({ error: "Invalid order ID." }, 400);
    }

    if (!validStatuses.includes(newStatus)) {
      return json({ error: "Invalid order status." }, 400);
    }

    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`
    };

    // Find only approved and active seller profiles
    // belonging to this authenticated user.
    const sellerResponse = await fetch(
      `${supabaseUrl}/rest/v1/seller_profiles?user_id=eq.${encodeURIComponent(user.id)}&verification_status=eq.approved&is_active=eq.true&select=id`,
      { headers }
    );

    if (!sellerResponse.ok) {
      console.error(
        "Seller verification error:",
        await sellerResponse.text()
      );

      return json({
        error: "Unable to verify your seller account."
      }, 500);
    }

    const sellers = await sellerResponse.json();

    if (!sellers || sellers.length === 0) {
      return json({
        error: "You need an approved and active seller account."
      }, 403);
    }

    const sellerIds = sellers.map(seller => seller.id);

    // Retrieve products belonging to these seller profiles.
    const productResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_products?seller_id=in.(${sellerIds.join(",")})&select=id,seller_id`,
      { headers }
    );

    if (!productResponse.ok) {
      console.error(
        "Seller product error:",
        await productResponse.text()
      );

      return json({
        error: "Unable to verify your products."
      }, 500);
    }

    const products = await productResponse.json();

    if (!products || products.length === 0) {
      return json({
        error: "No products were found for your seller account."
      }, 403);
    }

    const productIds = products.map(product => product.id);

    // Confirm this order contains products belonging
    // to this authenticated seller.
    const itemResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_order_items?order_id=eq.${encodeURIComponent(orderId)}&product_id=in.(${productIds.join(",")})&select=product_id`,
      { headers }
    );

    if (!itemResponse.ok) {
      console.error(
        "Order ownership check error:",
        await itemResponse.text()
      );

      return json({
        error: "Unable to verify this order."
      }, 500);
    }

    const matchingItems = await itemResponse.json();

    if (!matchingItems || matchingItems.length === 0) {
      return json({
        error: "You are not authorized to update this order."
      }, 403);
    }

    // Identify only the seller profiles whose products
    // actually appear in this order.
    const matchingProductIds = new Set(
      matchingItems.map(item => item.product_id)
    );

    const matchingSellerIds = [
      ...new Set(
        products
          .filter(product => matchingProductIds.has(product.id))
          .map(product => product.seller_id)
      )
    ];

    if (matchingSellerIds.length === 0) {
      return json({
        error: "No matching seller profile was found for this order."
      }, 403);
    }

    // Save the status separately for each matching seller.
    const statusRows = matchingSellerIds.map(sellerId => ({
      order_id: orderId,
      seller_id: sellerId,
      status: newStatus,
      updated_at: new Date().toISOString()
    }));

    const statusResponse = await fetch(
      `${supabaseUrl}/rest/v1/seller_order_status?on_conflict=order_id,seller_id`,
      {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=representation"
        },
        body: JSON.stringify(statusRows)
      }
    );

    if (!statusResponse.ok) {
      console.error(
        "Status update error:",
        await statusResponse.text()
      );

      return json({
        error: "Unable to save the new order status."
      }, 500);
    }

    return json({
      success: true,
      message: "Your order status was updated successfully.",
      order_id: orderId,
      status: newStatus
    });

  } catch (error) {
    console.error("Seller order status error:", error);

    return json({
      error: "An unexpected error occurred while updating the order."
    }, 500);
  }
}
