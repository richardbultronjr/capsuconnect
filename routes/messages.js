"use strict";
const express = require("express");
const jwt = require("jsonwebtoken");
const { getDb, nextId, intId, userDisplayName, withoutPassword } = require("../database/mongo");
const router = express.Router();
function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ") || !process.env.JWT_SECRET) return res.status(401).json({ success: false, message: "Authentication token required." });
    req.user = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
    req.user.id = intId(req.user.id || req.user.userId);
    if (!req.user.id) return res.status(401).json({ success: false, message: "Invalid token." });
    return next();
  } catch { return res.status(401).json({ success: false, message: "Invalid or expired token." }); }
}
router.use(requireAuth);
const clean = (v) => String(v ?? "").trim();
async function participantsFor(db, conversationId) { return db.collection("conversation_participants").find({ conversation_id: Number(conversationId) }, { projection: { _id: 0 } }).toArray(); }
async function isParticipant(db, conversationId, userId) { return Boolean(await db.collection("conversation_participants").findOne({ conversation_id: Number(conversationId), user_id: Number(userId) })); }
async function addParticipant(db, conversationId, userId) {
  await db.collection("conversation_participants").updateOne(
    { conversation_id: Number(conversationId), user_id: Number(userId) },
    { $setOnInsert: { id: await nextId("conversation_participants"), conversation_id: Number(conversationId), user_id: Number(userId), created_at: new Date() } },
    { upsert: true }
  );
}
async function conversationMessages(db, conversationId) {
  const messages = await db.collection("messages").find({ conversation_id: Number(conversationId) }, { projection: { _id: 0 } }).sort({ created_at: 1, id: 1 }).toArray();
  return Promise.all(messages.map(async m => {
    const user = await db.collection("users").findOne({ id: Number(m.sender_id) }, { projection: { _id: 0, password: 0 } });
    return { ...m, username: user?.username || null, first_name: user?.first_name || null, last_name: user?.last_name || null, role: user?.role || null };
  }));
}
async function findOrCreatePrivate(db, userId, recipientId) {
  if (!recipientId || Number(recipientId) === Number(userId)) throw Object.assign(new Error("Choose another user to message."), { status: 400 });
  const recipient = await db.collection("users").findOne({ id: Number(recipientId), account_status: "active" });
  if (!recipient) throw Object.assign(new Error("Recipient not found or inactive."), { status: 404 });
  const memberships = await db.collection("conversation_participants").find({ user_id: Number(userId) }, { projection: { conversation_id: 1, _id: 0 } }).toArray();
  const candidateIds = memberships.map(x => Number(x.conversation_id));
  for (const id of candidateIds) {
    const conv = await db.collection("conversations").findOne({ id, conversation_type: "private" });
    if (!conv) continue;
    const members = await participantsFor(db, id);
    if (members.length === 2 && members.some(m => Number(m.user_id) === Number(userId)) && members.some(m => Number(m.user_id) === Number(recipientId))) return conv;
  }
  const now = new Date();
  const conversation = { id: await nextId("conversations"), conversation_type: "private", title: null, created_by: Number(userId), created_at: now, updated_at: now };
  await db.collection("conversations").insertOne(conversation);
  await addParticipant(db, conversation.id, userId);
  await addParticipant(db, conversation.id, recipientId);
  return conversation;
}
async function sendMessage(db, conversationId, senderId, text, messageType = "text", extras = {}) {
  const message = clean(text);
  if (!message && !extras.file_url) throw Object.assign(new Error("Message is required."), { status: 400 });
  if (!["text", "image", "file", "system"].includes(messageType)) throw Object.assign(new Error("Invalid message type."), { status: 400 });
  const doc = { id: await nextId("messages"), conversation_id: Number(conversationId), sender_id: Number(senderId), message, message_type: messageType, file_url: extras.file_url || null, is_read: 0, created_at: new Date() };
  await db.collection("messages").insertOne(doc);
  await db.collection("conversations").updateOne({ id: Number(conversationId) }, { $set: { updated_at: new Date() } });
  return doc;
}

router.get("/conversations", async (req, res) => {
  try {
    const db = await getDb();
    const memberLinks = await db.collection("conversation_participants").find({ user_id: Number(req.user.id) }, { projection: { conversation_id: 1, _id: 0 } }).toArray();
    const ids = memberLinks.map(x => Number(x.conversation_id));
    const conversations = await db.collection("conversations").find({ id: { $in: ids } }, { projection: { _id: 0 } }).sort({ updated_at: -1 }).toArray();
    const output = [];
    for (const conv of conversations) {
      const members = await participantsFor(db, conv.id);
      const otherLink = members.find(p => Number(p.user_id) !== Number(req.user.id));
      const other = otherLink ? await db.collection("users").findOne({ id: Number(otherLink.user_id) }, { projection: { _id: 0, password: 0 } }) : null;
      const last = await db.collection("messages").find({ conversation_id: Number(conv.id) }).sort({ created_at: -1, id: -1 }).limit(1).next();
      const unread_count = await db.collection("messages").countDocuments({ conversation_id: Number(conv.id), sender_id: { $ne: Number(req.user.id) }, is_read: 0 });
      const otherName = userDisplayName(other);
      output.push({ ...conv, last_message: last?.message || "", last_message_at: last?.created_at || conv.updated_at, unread_count, other_user_id: other?.id || null, other_user_name: other ? otherName : (conv.title || "Conversation"), role: other?.role || null, name: other ? otherName : (conv.title || "Conversation"), participant_name: other ? otherName : null, participants: members.map(x => Number(x.user_id)) });
    }
    return res.json({ success: true, conversations: output });
  } catch (error) {
    console.error("GET conversations ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load conversations." });
  }
});

router.post("/conversations", async (req, res) => {
  try {
    const db = await getDb();
    const b = req.body || {};
    let ids = b.participant_ids || b.participantIds || b.user_ids || b.userIds || b.participants || [];
    if (typeof ids === "string") { try { ids = JSON.parse(ids); } catch { ids = ids.split(","); } }
    if (!Array.isArray(ids)) ids = [ids];
    ids = [...new Set([Number(req.user.id), ...ids.map(Number).filter(Number.isSafeInteger)])];
    if (b.recipient_id || b.recipientId || b.user_id || b.userId) ids.push(Number(b.recipient_id || b.recipientId || b.user_id || b.userId));
    ids = [...new Set(ids)];
    if (ids.length < 2) return res.status(400).json({ success: false, message: "Select at least one other participant." });
    const valid = await db.collection("users").find({ id: { $in: ids }, account_status: "active" }, { projection: { id: 1, _id: 0 } }).toArray();
    if (valid.length !== ids.length) return res.status(400).json({ success: false, message: "One or more participants are unavailable." });
    const type = ids.length > 2 ? "group" : "private";
    if (type === "private") {
      const conv = await findOrCreatePrivate(db, req.user.id, ids.find(id => id !== Number(req.user.id)));
      return res.status(200).json({ success: true, message: "Conversation ready.", conversation_id: conv.id, conversation: conv });
    }
    const now = new Date();
    const conv = { id: await nextId("conversations"), conversation_type: type, title: clean(b.title) || "Group conversation", created_by: Number(req.user.id), created_at: now, updated_at: now };
    await db.collection("conversations").insertOne(conv);
    for (const id of ids) await addParticipant(db, conv.id, id);
    return res.status(201).json({ success: true, message: "Conversation created.", conversation_id: conv.id, conversation: conv });
  } catch (error) {
    console.error("CREATE CONVERSATION ERROR:", error);
    return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Unable to create conversation." });
  }
});

// Compatibility endpoint used by the older message composer: POST /api/messages
router.post("/", async (req, res) => {
  try {
    const db = await getDb();
    const recipientId = intId(req.body?.recipient_id || req.body?.recipientId || req.body?.user_id || req.body?.userId);
    const message = req.body?.message;
    if (!recipientId) return res.status(400).json({ success: false, message: "Recipient is required." });
    const conv = await findOrCreatePrivate(db, req.user.id, recipientId);
    const saved = await sendMessage(db, conv.id, req.user.id, message, req.body?.message_type || "text", { file_url: req.body?.file_url });
    return res.status(201).json({ success: true, message: "Message sent.", conversation_id: conv.id, message_id: saved.id, data: saved });
  } catch (error) {
    console.error("POST /api/messages ERROR:", error);
    return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Unable to send message." });
  }
});

async function returnConversationMessages(req, res) {
  try {
    const conversationId = intId(req.params.id);
    if (!conversationId) return res.status(400).json({ success: false, message: "Invalid conversation." });
    const db = await getDb();
    if (!(await isParticipant(db, conversationId, req.user.id))) return res.status(403).json({ success: false, message: "You are not a participant in this conversation." });
    const messages = await conversationMessages(db, conversationId);
    return res.json({ success: true, messages });
  } catch (error) {
    console.error("GET conversation messages ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load messages." });
  }
}
router.get("/conversations/:id", returnConversationMessages);
router.get("/:id", returnConversationMessages);

router.post("/conversations/:id/messages", async (req, res) => {
  try {
    const conversationId = intId(req.params.id);
    if (!conversationId) return res.status(400).json({ success: false, message: "Invalid conversation." });
    const db = await getDb();
    if (!(await isParticipant(db, conversationId, req.user.id))) return res.status(403).json({ success: false, message: "You are not part of this conversation." });
    const saved = await sendMessage(db, conversationId, req.user.id, req.body?.message, req.body?.message_type || "text", { file_url: req.body?.file_url });
    return res.status(201).json({ success: true, message: "Message sent.", message_id: saved.id, data: saved });
  } catch (error) {
    console.error("SEND MESSAGE ERROR:", error);
    return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Unable to send message." });
  }
});

router.put("/conversations/:id/read", async (req, res) => {
  try {
    const conversationId = intId(req.params.id);
    if (!conversationId) return res.status(400).json({ success: false, message: "Invalid conversation." });
    const db = await getDb();
    if (!(await isParticipant(db, conversationId, req.user.id))) return res.status(403).json({ success: false, message: "You are not part of this conversation." });
    await db.collection("messages").updateMany({ conversation_id: conversationId, sender_id: { $ne: Number(req.user.id) }, is_read: 0 }, { $set: { is_read: 1, read_at: new Date() } });
    return res.json({ success: true, message: "Conversation marked as read." });
  } catch (error) {
    console.error("MARK READ ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to mark conversation read." });
  }
});
module.exports = router;
