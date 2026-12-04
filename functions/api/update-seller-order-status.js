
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

    // VERIFY AUTHENTICATED SELLER

    const authorization =
      request.headers.get("Authorization") || "";

    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return json({
        error: "Please sign in first."
      }, 401);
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

    // VALIDATE REQUEST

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
      return json({
        error: "Invalid order ID."
      }, 400);
    }

    if (!validStatuses.includes(newStatus)) {
      return json({
        error: "Invalid order status."
      }, 400);
    }

    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`
    };

    // VERIFY SELLER PROFILES

    const sellerResponse = await fetch(
      `${supabaseUrl}/rest/v1/seller_profiles?user_id=eq.${encodeURIComponent(user.id)}&verification_status=eq.approved&is_active=eq.true&select=id,seller_name`,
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

    // GET SELLER PRODUCTS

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

    // VERIFY ORDER OWNERSHIP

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
        error: "No matching seller profile was found."
      }, 403);
    }

    // CHECK PREVIOUS SELLER STATUSES

    const previousResponse = await fetch(
      `${supabaseUrl}/rest/v1/seller_order_status?order_id=eq.${encodeURIComponent(orderId)}&seller_id=in.(${matchingSellerIds.join(",")})&select=seller_id,status`,
      { headers }
    );

    if (!previousResponse.ok) {
      console.error(
        "Previous status lookup error:",
        await previousResponse.text()
      );

      return json({
        error: "Unable to check the previous order status."
      }, 500);
    }

    const previousStatuses = await previousResponse.json();

    const previousStatusMap = new Map(
      previousStatuses.map(row => [
        row.seller_id,
        row.status
      ])
    );

    const changedSellerIds = matchingSellerIds.filter(
      sellerId => previousStatusMap.get(sellerId) !== newStatus
    );

    // SAVE SELLER STATUS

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

    // CREATE CUSTOMER NOTIFICATIONS
    // Only notify when a seller's status actually changes.

    let notificationsCreated = 0;

    if (changedSellerIds.length > 0) {

      // Find the actual customer who placed the order.

      const orderResponse = await fetch(
        `${supabaseUrl}/rest/v1/marketplace_orders?id=eq.${encodeURIComponent(orderId)}&select=id,buyer_id`,
        { headers }
      );

      if (!orderResponse.ok) {
        console.error(
          "Customer order lookup error:",
          await orderResponse.text()
        );

      } else {
        const orders = await orderResponse.json();
        const customerId = orders[0]?.buyer_id;

        if (customerId) {

          const matchingSellers = sellers.filter(
            seller => changedSellerIds.includes(seller.id)
          );

          const notifications = matchingSellers.map(seller => {
            const sellerName =
              seller.seller_name || "A marketplace seller";

            const statusLabel =
              newStatus.charAt(0).toUpperCase() +
              newStatus.slice(1);

            return {
              user_id: customerId,
              order_id: orderId,
              seller_id: seller.id,
              title: "Order Update",
              message:
                sellerName +
                " updated your order to " +
                statusLabel +
                ".",
              is_read: false
            };
          });

          if (notifications.length > 0) {
            const notificationResponse = await fetch(
              `${supabaseUrl}/rest/v1/marketplace_notifications`,
              {
                method: "POST",
                headers: {
                  ...headers,
                  "Content-Type": "application/json",
                  Prefer: "return=representation"
                },
                body: JSON.stringify(notifications)
              }
            );

            if (notificationResponse.ok) {
              const created = await notificationResponse.json();

              notificationsCreated =
                Array.isArray(created) ? created.length : 0;

            } else {
              console.error(
                "Notification creation error:",
                await notificationResponse.text()
              );
            }
          }
        }
      }
    }

    return json({
      success: true,
      message: "Your order status was updated successfully.",
      order_id: orderId,
      status: newStatus,
      notifications_created: notificationsCreated
    });

  } catch (error) {
    console.error("Seller order status error:", error);

    return json({
      error: "An unexpected error occurred while updating the order."
    }, 500);
  }
}
