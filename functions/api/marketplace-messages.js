
const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

function response(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: JSON_HEADERS
  });
}

function fail(message, status = 400) {
  return response({ success: false, error: message }, status);
}

function isUuid(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function makeUrl(base, table, filters = {}) {
  const url = new URL(`${base}/rest/v1/${table}`);

  for (const [key, value] of Object.entries(filters)) {
    url.searchParams.set(key, value);
  }

  return url;
}

async function db(env, table, method = "GET", filters = {}, body = null) {
  const url = makeUrl(env.SUPABASE_URL, table, filters);

  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json"
  };

  if (method !== "GET") {
    headers.Prefer = "return=representation";
  }

  const result = await fetch(url.toString(), {
    method,
    headers,
    body: body === null ? undefined : JSON.stringify(body)
  });

  const text = await result.text();
  let data = [];

  try {
    data = text ? JSON.parse(text) : [];
  } catch {
    throw new Error("The database returned an invalid response.");
  }

  if (!result.ok) {
    console.error("Marketplace database error:", data);
    throw new Error("A database operation failed.");
  }

  return data;
}

async function authenticate(request, env) {
  const authorization = request.headers.get("Authorization");

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7);

  const result = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`
    }
  });

  if (!result.ok) return null;

  const user = await result.json();

  return user && isUuid(user.id) ? user : null;
}

async function getConversation(env, conversationId) {
  const rows = await db(env, "marketplace_conversations", "GET", {
    id: `eq.${conversationId}`,
    select: "*",
    limit: "1"
  });

  return rows[0] || null;
}

async function getMembership(env, conversationId, userId) {
  const rows = await db(env, "marketplace_conversation_members", "GET", {
    conversation_id: `eq.${conversationId}`,
    user_id: `eq.${userId}`,
    is_active: "eq.true",
    select: "*",
    limit: "1"
  });

  return rows[0] || null;
}

async function requireMember(env, conversationId, userId) {
  const conversation = await getConversation(env, conversationId);

  if (!conversation || !conversation.is_active) {
    throw new Error("Conversation not found or inactive.");
  }

  const membership = await getMembership(env, conversationId, userId);

  if (!membership) {
    throw new Error("You are not a member of this conversation.");
  }

  return { conversation, membership };
}

async function isBlocked(env, firstUser, secondUser) {
  const rows = await db(env, "marketplace_user_blocks", "GET", {
    select: "id",
    or: `(and(blocker_id.eq.${firstUser},blocked_user_id.eq.${secondUser}),and(blocker_id.eq.${secondUser},blocked_user_id.eq.${firstUser}))`,
    limit: "1"
  });

  return rows.length > 0;
}


// CHECK WHETHER A USER CAN BE FOUND IN MARKETPLACE SEARCH
async function isDiscoverableUser(env, targetUserId) {
  if (!isUuid(targetUserId)) return false;

  const profiles = await db(env, "profiles", "GET", {
    id: `eq.${targetUserId}`,
    select: "id,is_discoverable",
    limit: "1"
  });

  if (!profiles.length) return false;

  if (profiles[0].is_discoverable === true) {
    return true;
  }

  const sellers = await db(env, "seller_profiles", "GET", {
    user_id: `eq.${targetUserId}`,
    is_active: "eq.true",
    verification_status: "eq.approved",
    select: "user_id",
    limit: "1"
  });

  return sellers.length > 0;
}


// SEARCH MARKETPLACE USERS
async function searchMarketplaceUsers(env, currentUserId, body) {
  const term = String(body.search_term || "")
    .trim()
    .slice(0, 60);

  if (term.length < 2) {
    throw new Error("Enter at least two characters to search.");
  }

  const users = await db(
    env,
    "rpc/search_marketplace_users",
    "POST",
    {},
    { search_term: term }
  );

  return users
    .filter(item => item.user_id !== currentUserId)
    .slice(0, 20)
    .map(item => ({
      user_id: item.user_id,
      display_name: item.display_name || "Marketplace User",
      country: item.country || null,
      account_type: item.account_type
    }));
}


// GET CUSTOMER DISCOVERABILITY SETTING
async function getDiscoverability(env, userId) {
  const rows = await db(env, "profiles", "GET", {
    id: `eq.${userId}`,
    select: "is_discoverable",
    limit: "1"
  });

  if (!rows.length) {
    throw new Error("Your marketplace profile could not be found.");
  }

  return {
    is_discoverable: rows[0].is_discoverable === true
  };
}


// UPDATE CUSTOMER DISCOVERABILITY SETTING
async function setDiscoverability(env, userId, body) {
  if (typeof body.is_discoverable !== "boolean") {
    throw new Error("Invalid discovery setting.");
  }

  const updated = await db(env, "profiles", "PATCH", {
    id: `eq.${userId}`
  }, {
    is_discoverable: body.is_discoverable
  });

  if (!updated.length) {
    throw new Error("Your marketplace profile could not be updated.");
  }

  return {
    is_discoverable: updated[0].is_discoverable === true
  };
}


async function addMember(env, conversationId, userId, role = "member") {
  const existing = await db(
    env,
    "marketplace_conversation_members",
    "GET",
    {
      conversation_id: `eq.${conversationId}`,
      user_id: `eq.${userId}`,
      select: "id,is_active",
      limit: "1"
    }
  );

  if (existing.length) {
    if (!existing[0].is_active) {
      await db(
        env,
        "marketplace_conversation_members",
        "PATCH",
        { id: `eq.${existing[0].id}` },
        {
          is_active: true,
          role,
          joined_at: new Date().toISOString()
        }
      );
    }

    return;
  }

  await db(env, "marketplace_conversation_members", "POST", {}, {
    conversation_id: conversationId,
    user_id: userId,
    role
  });
}

async function getUserConversations(env, userId) {
  const memberships = await db(
    env,
    "marketplace_conversation_members",
    "GET",
    {
      user_id: `eq.${userId}`,
      is_active: "eq.true",
      select: "conversation_id,role,last_read_at,is_muted",
      order: "joined_at.desc",
      limit: "200"
    }
  );

  const results = [];

  const unreadReceipts = await db(
    env,
    "marketplace_message_receipts",
    "GET",
    {
      user_id: `eq.${userId}`,
      read_at: "is.null",
      select: "message_id",
      limit: "500"
    }
  );

  const unreadMessageIds = unreadReceipts.map(item => item.message_id);

  for (const membership of memberships) {
    const conversation = await getConversation(
      env,
      membership.conversation_id
    );

    if (!conversation || !conversation.is_active) continue;

    const messages = await db(env, "marketplace_messages", "GET", {
      conversation_id: `eq.${conversation.id}`,
      select: "id,sender_id,message,message_type,created_at,deleted_at",
      order: "created_at.desc",
      limit: "1"
    });

    let unreadCount = 0;

    if (unreadMessageIds.length) {
      const unreadMessages = await db(
        env,
        "marketplace_messages",
        "GET",
        {
          conversation_id: `eq.${conversation.id}`,
          id: `in.(${unreadMessageIds.join(",")})`,
          select: "id",
          limit: "500"
        }
      );

      unreadCount = unreadMessages.length;
    }

    results.push({
      ...conversation,
      my_role: membership.role,
      last_read_at: membership.last_read_at,
      is_muted: membership.is_muted,
      last_message: messages[0] || null,
      unread_count: unreadCount
    });
  }

  return results;
}


async function createPrivate(env, userId, targetUserId) {
  if (!isUuid(targetUserId) || targetUserId === userId) {
    throw new Error("Please provide a valid other participant.");
  }

  if (!(await isDiscoverableUser(env, targetUserId))) {
    throw new Error(
      "This user is not available for marketplace messaging."
    );
  }

  if (await isBlocked(env, userId, targetUserId)) {
    throw new Error(
      "This conversation cannot be created because a participant has blocked the other."
    );
  }

  const existingMemberships = await db(
    env,
    "marketplace_conversation_members",
    "GET",
    {
      user_id: `eq.${userId}`,
      is_active: "eq.true",
      select: "conversation_id",
      limit: "200"
    }
  );

  for (const item of existingMemberships) {
    const conversation = await getConversation(env, item.conversation_id);

    if (!conversation || conversation.conversation_type !== "private") {
      continue;
    }

    const otherMember = await db(
      env,
      "marketplace_conversation_members",
      "GET",
      {
        conversation_id: `eq.${conversation.id}`,
        user_id: `eq.${targetUserId}`,
        is_active: "eq.true",
        select: "id",
        limit: "1"
      }
    );

    if (otherMember.length) return conversation;
  }

  const created = await db(env, "marketplace_conversations", "POST", {}, {
    conversation_type: "private",
    created_by: userId,
    is_active: true
  });

  const conversation = created[0];

  await addMember(env, conversation.id, userId, "owner");
  await addMember(env, conversation.id, targetUserId, "member");

  return conversation;
}


async function createGroup(env, userId, body) {
  const title = String(body.title || "").trim();
  const description = String(body.description || "").trim();
  const requestedMembers = Array.isArray(body.member_ids)
    ? body.member_ids
    : [];

  if (!title || title.length > 100) {
    throw new Error("Group name must be between 1 and 100 characters.");
  }

  if (description.length > 1000) {
    throw new Error("Group description is too long.");
  }

  if (requestedMembers.length > 99) {
    throw new Error("A group can have at most 100 participants.");
  }

  const members = [...new Set(requestedMembers)];

  if (members.length === 0) {
    throw new Error("Select at least one person for your group.");
  }

  if (members.some(id => !isUuid(id) || id === userId)) {
    throw new Error("One or more group member IDs are invalid.");
  }

  for (const memberId of members) {
    if (!(await isDiscoverableUser(env, memberId))) {
      throw new Error(
        "One of the selected users is not available for marketplace messaging."
      );
    }

    if (await isBlocked(env, userId, memberId)) {
      throw new Error("A group member cannot be added because of a block.");
    }
  }

  const created = await db(env, "marketplace_conversations", "POST", {}, {
    conversation_type: "group",
    title,
    description: description || null,
    created_by: userId,
    is_active: true
  });

  const conversation = created[0];

  await addMember(env, conversation.id, userId, "owner");

  for (const memberId of members) {
    await addMember(env, conversation.id, memberId, "member");
  }

  return conversation;
}


async function createOrderConversation(env, userId, body) {
  const orderId = body.order_id;
  const sellerId = body.seller_id;

  if (!isUuid(orderId) || !isUuid(sellerId)) {
    throw new Error("A valid order ID and seller ID are required.");
  }

  const orders = await db(env, "marketplace_orders", "GET", {
    id: `eq.${orderId}`,
    buyer_id: `eq.${userId}`,
    select: "id,buyer_id",
    limit: "1"
  });

  if (!orders.length) {
    throw new Error("This order does not belong to your account.");
  }

  const sellerProfiles = await db(env, "seller_profiles", "GET", {
    id: `eq.${sellerId}`,
    select: "id,user_id,is_active,verification_status",
    limit: "1"
  });

  if (!sellerProfiles.length ||
      !sellerProfiles[0].is_active ||
      sellerProfiles[0].verification_status !== "approved") {
    throw new Error("The seller is not active and approved.");
  }

  const items = await db(env, "marketplace_order_items", "GET", {
    order_id: `eq.${orderId}`,
    select: "product_id",
    limit: "100"
  });

  let sellerOwnsItem = false;

  for (const item of items) {
    const products = await db(env, "marketplace_products", "GET", {
      id: `eq.${item.product_id}`,
      seller_id: `eq.${sellerId}`,
      select: "id",
      limit: "1"
    });

    if (products.length) {
      sellerOwnsItem = true;
      break;
    }
  }

  if (!sellerOwnsItem) {
    throw new Error("This seller is not associated with the order.");
  }

  const sellerUserId = sellerProfiles[0].user_id;

  if (!isUuid(sellerUserId)) {
    throw new Error("The seller account could not be verified.");
  }

  const existing = await db(env, "marketplace_conversations", "GET", {
    order_id: `eq.${orderId}`,
    seller_id: `eq.${sellerId}`,
    select: "*",
    limit: "1"
  });

  let conversation = existing[0];

  if (!conversation) {
    const created = await db(env, "marketplace_conversations", "POST", {}, {
      conversation_type: "order",
      order_id: orderId,
      buyer_id: userId,
      seller_id: sellerId,
      created_by: userId,
      is_active: true
    });

    conversation = created[0];
  }

  await addMember(env, conversation.id, userId, "owner");
  await addMember(env, conversation.id, sellerUserId, "member");

  return conversation;
}


async function sendMessage(env, userId, body) {
  const conversationId = body.conversation_id;
  const message = String(body.message || "").trim();

  if (!isUuid(conversationId)) {
    throw new Error("A valid conversation ID is required.");
  }

  if (!message || message.length > 5000) {
    throw new Error("Messages must be between 1 and 5000 characters.");
  }

  await requireMember(env, conversationId, userId);

  const members = await db(env, "marketplace_conversation_members", "GET", {
    conversation_id: `eq.${conversationId}`,
    is_active: "eq.true",
    select: "user_id",
    limit: "100"
  });

  for (const member of members) {
    if (member.user_id !== userId &&
        await isBlocked(env, userId, member.user_id)) {
      throw new Error(
        "This message cannot be sent because of a participant block."
      );
    }
  }

  let replyTo = body.reply_to_message_id || null;

  if (replyTo) {
    if (!isUuid(replyTo)) {
      throw new Error("Invalid reply message.");
    }

    const reply = await db(env, "marketplace_messages", "GET", {
      id: `eq.${replyTo}`,
      conversation_id: `eq.${conversationId}`,
      select: "id",
      limit: "1"
    });

    if (!reply.length) {
      throw new Error("The message you are replying to was not found.");
    }
  }

  const inserted = await db(env, "marketplace_messages", "POST", {}, {
    conversation_id: conversationId,
    sender_id: userId,
    message,
    message_type: "text",
    reply_to_message_id: replyTo,
    metadata: {}
  });

  const newMessage = inserted[0];
  const now = new Date().toISOString();

  await db(env, "marketplace_conversations", "PATCH", {
    id: `eq.${conversationId}`
  }, {
    last_message_at: now
  });

  for (const member of members) {
    if (member.user_id === userId) continue;

    await db(env, "marketplace_message_receipts", "POST", {}, {
      message_id: newMessage.id,
      user_id: member.user_id,
      delivered_at: now
    });
  }

  return newMessage;
}


async function loadMessages(env, userId, body) {
  const conversationId = body.conversation_id;

  if (!isUuid(conversationId)) {
    throw new Error("A valid conversation ID is required.");
  }

  await requireMember(env, conversationId, userId);

  const messages = await db(env, "marketplace_messages", "GET", {
    conversation_id: `eq.${conversationId}`,
    select: "id,conversation_id,sender_id,message,message_type,is_read,created_at,edited_at,deleted_at,reply_to_message_id,metadata",
    order: "created_at.asc",
    limit: "100"
  });

  const messageIds = messages.map(item => item.id);
  let attachments = [];
  let reactions = [];

  if (messageIds.length) {
    const inFilter = `in.(${messageIds.join(",")})`;

    attachments = await db(env, "marketplace_message_attachments", "GET", {
      message_id: inFilter,
      select: "id,message_id,original_name,mime_type,file_size,created_at",
      order: "created_at.asc"
    });

    reactions = await db(env, "marketplace_message_reactions", "GET", {
      message_id: inFilter,
      select: "id,message_id,user_id,reaction,created_at"
    });
  }

  return messages.map(item => ({
    ...item,
    attachments: attachments.filter(file => file.message_id === item.id),
    reactions: reactions.filter(reaction => reaction.message_id === item.id),
    message: item.deleted_at ? "This message was deleted." : item.message
  }));
}


async function markRead(env, userId, body) {
  const conversationId = body.conversation_id;

  if (!isUuid(conversationId)) {
    throw new Error("A valid conversation ID is required.");
  }

  await requireMember(env, conversationId, userId);

  const now = new Date().toISOString();

  await db(env, "marketplace_conversation_members", "PATCH", {
    conversation_id: `eq.${conversationId}`,
    user_id: `eq.${userId}`
  }, {
    last_read_at: now
  });

  const receipts = await db(env, "marketplace_message_receipts", "GET", {
    user_id: `eq.${userId}`,
    read_at: "is.null",
    select: "id,message_id",
    limit: "500"
  });

  for (const receipt of receipts) {
    const message = await db(env, "marketplace_messages", "GET", {
      id: `eq.${receipt.message_id}`,
      conversation_id: `eq.${conversationId}`,
      select: "id",
      limit: "1"
    });

    if (message.length) {
      await db(env, "marketplace_message_receipts", "PATCH", {
        id: `eq.${receipt.id}`
      }, {
        read_at: now
      });
    }
  }

  return { marked_read: true, read_at: now };
}


async function editMessage(env, userId, body) {
  const messageId = body.message_id;
  const newText = String(body.message || "").trim();

  if (!isUuid(messageId) || !newText || newText.length > 5000) {
    throw new Error("A valid message ID and message text are required.");
  }

  const messages = await db(env, "marketplace_messages", "GET", {
    id: `eq.${messageId}`,
    select: "*",
    limit: "1"
  });

  const message = messages[0];

  if (!message || message.sender_id !== userId || message.deleted_at) {
    throw new Error("You cannot edit this message.");
  }

  await requireMember(env, message.conversation_id, userId);

  const age = Date.now() - new Date(message.created_at).getTime();

  if (age > 15 * 60 * 1000) {
    throw new Error("Messages can only be edited within 15 minutes.");
  }

  const updated = await db(env, "marketplace_messages", "PATCH", {
    id: `eq.${messageId}`
  }, {
    message: newText,
    edited_at: new Date().toISOString()
  });

  return updated[0];
}


async function deleteMessage(env, userId, body) {
  const messageId = body.message_id;

  if (!isUuid(messageId)) {
    throw new Error("A valid message ID is required.");
  }

  const messages = await db(env, "marketplace_messages", "GET", {
    id: `eq.${messageId}`,
    select: "*",
    limit: "1"
  });

  const message = messages[0];

  if (!message || message.sender_id !== userId || message.deleted_at) {
    throw new Error("You cannot delete this message.");
  }

  await requireMember(env, message.conversation_id, userId);

  const updated = await db(env, "marketplace_messages", "PATCH", {
    id: `eq.${messageId}`
  }, {
    message: "This message was deleted.",
    deleted_at: new Date().toISOString()
  });

  return { deleted: true, message: updated[0] };
}


async function manageGroup(env, userId, body, action) {
  const conversationId = body.conversation_id;

  if (!isUuid(conversationId)) {
    throw new Error("A valid conversation ID is required.");
  }

  const { conversation, membership } = await requireMember(
    env,
    conversationId,
    userId
  );

  if (conversation.conversation_type !== "group") {
    throw new Error("This action is only available in group conversations.");
  }

  if (action === "update_group") {
    if (!["owner", "admin"].includes(membership.role)) {
      throw new Error("Only group owners and admins can edit group details.");
    }

    const updates = {};

    if (body.title !== undefined) {
      const title = String(body.title).trim();

      if (!title || title.length > 100) {
        throw new Error("Group name must be between 1 and 100 characters.");
      }

      updates.title = title;
    }

    if (body.description !== undefined) {
      const description = String(body.description).trim();

      if (description.length > 1000) {
        throw new Error("Group description is too long.");
      }

      updates.description = description || null;
    }

    if (!Object.keys(updates).length) {
      throw new Error("No group changes were supplied.");
    }

    const result = await db(env, "marketplace_conversations", "PATCH", {
      id: `eq.${conversationId}`
    }, updates);

    return result[0];
  }

  if (action === "add_member") {
    if (!["owner", "admin", "moderator"].includes(membership.role)) {
      throw new Error("You do not have permission to add members.");
    }

    const target = body.user_id;

    if (!isUuid(target)) {
      throw new Error("A valid user ID is required.");
    }

    if (!(await isDiscoverableUser(env, target))) {
      throw new Error(
        "This user is not available for marketplace messaging."
      );
    }

    if (await isBlocked(env, userId, target)) {
      throw new Error("This user cannot be added because of a block.");
    }

    const activeMembers = await db(env, "marketplace_conversation_members", "GET", {
      conversation_id: `eq.${conversationId}`,
      is_active: "eq.true",
      select: "id",
      limit: "100"
    });

    if (activeMembers.length >= 100) {
      throw new Error("This group has reached its 100-member limit.");
    }

    await addMember(env, conversationId, target, "member");

    return { added: true };
  }

  if (action === "remove_member") {
    const target = body.user_id;

    if (!isUuid(target)) {
      throw new Error("A valid user ID is required.");
    }

    const targetMembership = await getMembership(env, conversationId, target);

    if (!targetMembership) {
      throw new Error("That user is not an active group member.");
    }

    const removingSelf = target === userId;

    if (!removingSelf &&
        !["owner", "admin"].includes(membership.role)) {
      throw new Error("You do not have permission to remove this member.");
    }

    if (targetMembership.role === "owner") {
      throw new Error("The group owner cannot be removed.");
    }

    await db(env, "marketplace_conversation_members", "PATCH", {
      conversation_id: `eq.${conversationId}`,
      user_id: `eq.${target}`
    }, {
      is_active: false
    });

    return { removed: true };
  }

  throw new Error("Unsupported group action.");
}


export async function onRequestPost({ request, env }) {
  try {
    if (!env.SUPABASE_URL ||
        !env.SUPABASE_ANON_KEY ||
        !env.SUPABASE_SERVICE_ROLE_KEY) {
      return fail("Marketplace messaging backend is not configured.", 500);
    }

    const user = await authenticate(request, env);

    if (!user) {
      return fail("Please sign in to use marketplace messaging.", 401);
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return fail("Invalid request body.");
    }

    const action = body.action;
    let result;

    switch (action) {
      case "inbox":
        result = await getUserConversations(env, user.id);
        break;

      case "messages":
        result = await loadMessages(env, user.id, body);
        break;

      case "send":
        result = await sendMessage(env, user.id, body);
        break;

      case "create_private":
        result = await createPrivate(env, user.id, body.target_user_id);
        break;

      case "create_group":
        result = await createGroup(env, user.id, body);
        break;

      case "create_order":
        result = await createOrderConversation(env, user.id, body);
        break;

      case "mark_read":
        result = await markRead(env, user.id, body);
        break;

      case "edit_message":
        result = await editMessage(env, user.id, body);
        break;

      case "delete_message":
        result = await deleteMessage(env, user.id, body);
        break;

      case "add_member":
      case "remove_member":
      case "update_group":
        result = await manageGroup(env, user.id, body, action);
        break;

      case "search_users":
        result = await searchMarketplaceUsers(env, user.id, body);
        break;

      case "get_discoverability":
        result = await getDiscoverability(env, user.id);
        break;

      case "set_discoverability":
        result = await setDiscoverability(env, user.id, body);
        break;

      default:
        return fail("Unsupported messaging action.");
    }

    return response({ success: true, data: result });

  } catch (error) {
    console.error("Marketplace messaging error:", error);
    return fail(error.message || "Something went wrong.", 400);
  }
}
