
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
      return json({
        error: "Order history service is not configured."
      }, 500);
    }

    const authorization = request.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return json({
        error: "Please sign in to view your orders."
      }, 401);
    }

    // Verify the customer's session.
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

    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`
    };

    // Retrieve only this customer's orders.
    const ordersResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_orders?buyer_id=eq.${encodeURIComponent(user.id)}&select=id,created_at,buyer_name,buyer_phone,delivery_country,delivery_address,total_amount,order_currency,payment_status,order_status&order=created_at.desc`,
      { headers }
    );

    if (!ordersResponse.ok) {
      console.error(
        "Order history database error:",
        await ordersResponse.text()
      );

      return json({
        error: "Unable to load your orders. Please try again."
      }, 500);
    }

    const orders = await ordersResponse.json();

    if (!orders || orders.length === 0) {
      return json({
        orders: [],
        message: "You have not placed any orders yet."
      });
    }

    const orderIds = orders.map(order => order.id);

    // Retrieve the products purchased in these orders.
    const itemsResponse = await fetch(
      `${supabaseUrl}/rest/v1/marketplace_order_items?order_id=in.(${orderIds.join(",")})&select=id,order_id,product_id,product_name,quantity,unit_price,currency&order=created_at.asc`,
      { headers }
    );

    if (!itemsResponse.ok) {
      console.error(
        "Order items database error:",
        await itemsResponse.text()
      );

      return json({
        error: "Unable to load your order items."
      }, 500);
    }

    const items = await itemsResponse.json();

    const productIds = [
      ...new Set(items.map(item => item.product_id).filter(Boolean))
    ];

    let products = [];

    if (productIds.length > 0) {
      const productsResponse = await fetch(
        `${supabaseUrl}/rest/v1/marketplace_products?id=in.(${productIds.join(",")})&select=id,seller_id`,
        { headers }
      );

      if (!productsResponse.ok) {
        console.error(
          "Order seller lookup error:",
          await productsResponse.text()
        );

        return json({
          error: "Unable to load seller information for your orders."
        }, 500);
      }

      products = await productsResponse.json();
    }

    const sellerIds = [
      ...new Set(products.map(product => product.seller_id).filter(Boolean))
    ];

    let sellers = [];
    let savedStatuses = [];

    if (sellerIds.length > 0) {
      // Retrieve seller display names.
      const sellersResponse = await fetch(
        `${supabaseUrl}/rest/v1/seller_profiles?id=in.(${sellerIds.join(",")})&select=id,seller_name`,
        { headers }
      );

      if (!sellersResponse.ok) {
        console.error(
          "Seller name lookup error:",
          await sellersResponse.text()
        );

        return json({
          error: "Unable to load seller details."
        }, 500);
      }

      sellers = await sellersResponse.json();

      // Retrieve seller-specific order statuses.
      const statusesResponse = await fetch(
        `${supabaseUrl}/rest/v1/seller_order_status?order_id=in.(${orderIds.join(",")})&seller_id=in.(${sellerIds.join(",")})&select=order_id,seller_id,status,updated_at`,
        { headers }
      );

      if (!statusesResponse.ok) {
        console.error(
          "Seller status lookup error:",
          await statusesResponse.text()
        );

        return json({
          error: "Unable to load order progress."
        }, 500);
      }

      savedStatuses = await statusesResponse.json();
    }

    // Attach purchased items and seller-specific progress to each order.
    const ordersWithDetails = orders.map(order => {
      const orderItems = items.filter(
        item => item.order_id === order.id
      );

      const orderProductIds = new Set(
        orderItems.map(item => item.product_id)
      );

      const orderSellerIds = [
        ...new Set(
          products
            .filter(product => orderProductIds.has(product.id))
            .map(product => product.seller_id)
            .filter(Boolean)
        )
      ];

      const sellerUpdates = orderSellerIds.map(sellerId => {
        const seller = sellers.find(
          entry => entry.id === sellerId
        );

        const savedStatus = savedStatuses.find(
          entry =>
            entry.order_id === order.id &&
            entry.seller_id === sellerId
        );

        return {
          seller_name: seller?.seller_name || "Marketplace Seller",
          status: savedStatus ? savedStatus.status : "pending",
          updated_at: savedStatus ? savedStatus.updated_at : null
        };
      });

      return {
        ...order,
        items: orderItems,
        seller_updates: sellerUpdates
      };
    });

    return json({
      orders: ordersWithDetails,
      message: "Your orders loaded successfully."
    });

  } catch (error) {
    console.error("Customer order history error:", error);

    return json({
      error: "An unexpected error occurred while loading your orders."
    }, 500);
  }
}
