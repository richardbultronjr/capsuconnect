"use strict";
const express = require("express");
const jwt = require("jsonwebtoken");
const { getDb, nextId, intId, userDisplayName, withoutPassword } = require("../database/mongo");
const { countUnreadInConversation } = require("../services/message-unread");
const router = express.Router();
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ") || !process.env.JWT_SECRET) return res.status(401).json({ success: false, message: "Authentication token required." });
    req.user = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
    req.user.id = intId(req.user.id || req.user.userId);
    if (!req.user.id || req.user.purpose === "password_change") return res.status(401).json({ success: false, message: "Sign in with your account password to continue." });
    const db = await getDb();
    const user = await db.collection("users").findOne({ id: req.user.id }, { projection: { role: 1, account_status: 1, auth_version: 1, must_change_password: 1 } });
    if (!user || String(user.account_status || "active") !== "active" || user.must_change_password ||
        Number(req.user.auth_version || 0) !== Number(user.auth_version || 0) || String(req.user.role || "").toLowerCase() !== String(user.role || "").toLowerCase()) {
      return res.status(401).json({ success: false, message: "Session invalidated. Sign in again." });
    }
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
  // REST senders use the same private notification room as Socket.IO senders.
  try {
    const io = require("../services/meeting-realtime").getIo();
    if (io) {
      io.to(`user:${Number(senderId)}`).emit("notification:changed", { type: "message_sent", conversationId: Number(conversationId), messageId: doc.id });
      const members = await participantsFor(db, conversationId);
      members.filter(link => Number(link.user_id) !== Number(senderId)).forEach(link => {
        io.to(`user:${Number(link.user_id)}`).emit("notification:changed", { type: "message", conversationId: Number(conversationId), messageId: doc.id });
      });
    }
  } catch (error) { console.warn("MESSAGE BADGE NOTIFICATION ERROR:", error.message); }
  await db.collection("conversations").updateOne({ id: Number(conversationId) }, { $set: { updated_at: new Date() } });
  return doc;
}


router.get("/directory", async (req, res) => {
  try {
    const db = await getDb();
    const users = await db.collection("users").find(
      { account_status: "active", id: { $ne: Number(req.user.id) } },
      { projection: { _id: 0, password: 0 } }
    ).sort({ first_name: 1, last_name: 1 }).limit(1000).toArray();
    return res.json({ success: true, users: users.map(u => ({
      id: Number(u.id), first_name: u.first_name || "", last_name: u.last_name || "",
      username: u.username || "", role: u.role || "", course: u.course || "",
      year_level: u.year_level || "", section: u.section || ""
    })) });
  } catch (error) {
    console.error("GET message directory ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load users." });
  }
});

router.get("/conversations", async (req, res) => {
  try {
    const db = await getDb();
    const memberLinks = await db.collection("conversation_participants").find({ user_id: Number(req.user.id) }, { projection: { conversation_id: 1, last_read_message_id: 1, _id: 0 } }).toArray();
    const memberByConversation = new Map(memberLinks.map(link => [Number(link.conversation_id), link]));
    const ids = memberLinks.map(x => Number(x.conversation_id));
    const conversations = await db.collection("conversations").find({ id: { $in: ids } }, { projection: { _id: 0 } }).sort({ updated_at: -1 }).toArray();
    const output = [];
    for (const conv of conversations) {
      const members = await participantsFor(db, conv.id);
      const otherLink = members.find(p => Number(p.user_id) !== Number(req.user.id));
      const other = otherLink ? await db.collection("users").findOne({ id: Number(otherLink.user_id) }, { projection: { _id: 0, password: 0 } }) : null;
      const last = await db.collection("messages").find({ conversation_id: Number(conv.id) }).sort({ created_at: -1, id: -1 }).limit(1).next();
      const unread_count = await countUnreadInConversation(db, conv.id, req.user.id, memberByConversation.get(Number(conv.id)));
      const otherName = userDisplayName(other);
      const isGroup = conv.conversation_type === "group";
      output.push({ ...conv, last_message: last?.message || "", last_message_at: last?.created_at || conv.updated_at, unread_count, other_user_id: isGroup ? null : (other?.id || null), other_user_name: isGroup ? (conv.title || "Group chat") : (other ? otherName : (conv.title || "Conversation")), role: other?.role || null, name: isGroup ? (conv.title || "Group chat") : (other ? otherName : (conv.title || "Conversation")), participant_name: other ? otherName : null, participants: members.map(x => Number(x.user_id)) });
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
    const singleRecipientId = b.recipient_id || b.recipientId || b.participant_id || b.participantId || b.user_id || b.userId;
    if (singleRecipientId !== undefined && singleRecipientId !== null && singleRecipientId !== "") {
      ids.push(Number(singleRecipientId));
    }
    ids = [...new Set(ids)];
    if (ids.length < 2) return res.status(400).json({ success: false, message: "Select at least one other participant." });
    const valid = await db.collection("users").find({ id: { $in: ids }, account_status: "active" }, { projection: { id: 1, _id: 0 } }).toArray();
    if (valid.length !== ids.length) return res.status(400).json({ success: false, message: "One or more participants are unavailable." });
    const type = ids.length > 2 ? "group" : "private";
    if (type === "group" && String(req.user?.role || "").toLowerCase() !== "faculty") {
      return res.status(403).json({ success: false, message: "Only faculty members can create group chats." });
    }
    if (type === "private") {
      const conv = await findOrCreatePrivate(db, req.user.id, ids.find(id => id !== Number(req.user.id)));
      // Student New Conversation includes an initial message. Persist it here;
      // previously the UI claimed "Message sent" without saving anything.
      const firstMessage = clean(b.message);
      const sent = firstMessage ? await sendMessage(db, conv.id, req.user.id, firstMessage) : null;
      return res.status(200).json({ success: true, message: sent ? "Message sent." : "Conversation ready.", conversation_id: conv.id, conversation: conv, sent_message: sent });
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


function requireFaculty(req, res, next) {
  if (String(req.user?.role || "").toLowerCase() !== "faculty") {
    return res.status(403).json({ success: false, message: "Only faculty members can create course group chats." });
  }
  return next();
}

// Faculty can discover active students and filter by multi-selected course/year/section.
router.get("/group-filters", requireFaculty, async (req, res) => {
  try {
    const db = await getDb();
    const recipientType = clean(req.query.recipient_type || "student").toLowerCase();
    if (recipientType === "faculty") {
      const faculty = await db.collection("users").find({ role: "faculty", account_status: "active" }, { projection: { _id: 0, department: 1 } }).toArray();
      const departments = [...new Set(faculty.map(u => clean(u.department)).filter(Boolean))].sort((a,b) => a.localeCompare(b));
      return res.json({ success: true, departments });
    }
    const students = await db.collection("users").find({ role: "student", account_status: "active" }, { projection: { _id: 0, course: 1, year_level: 1, section: 1 } }).toArray();
    const unique = key => [...new Set(students.map(s => clean(s[key])).filter(Boolean))].sort((a,b) => a.localeCompare(b));
    return res.json({ success: true, courses: unique("course"), years: unique("year_level"), sections: unique("section") });
  } catch (error) {
    console.error("GET group filters ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load student group filters." });
  }
});

router.get("/group-students", requireFaculty, async (req, res) => {
  try {
    const db = await getDb();
    const parse = value => String(value || "").split(",").map(v => clean(v)).filter(Boolean);
    const recipientType = clean(req.query.recipient_type || "student").toLowerCase();
    const courses = parse(req.query.courses);
    const years = parse(req.query.years);
    const sections = parse(req.query.sections);
    const departments = parse(req.query.departments);
    if (!["student", "faculty"].includes(recipientType)) return res.status(400).json({ success: false, message: "Invalid recipient type." });
    const query = { role: recipientType, account_status: "active" };
    if (recipientType === "student") {
      if (courses.length) query.course = { $in: courses };
      if (years.length) query.year_level = { $in: years };
      if (sections.length) query.section = { $in: sections };
    } else if (departments.length) query.department = { $in: departments };
    const students = await db.collection("users").find(query, { projection: { _id: 0, password: 0 } })
      .sort({ first_name: 1, last_name: 1 }).limit(1000).toArray();
    return res.json({ success: true, students: students.map(u => ({
      id: Number(u.id), first_name: u.first_name || "", last_name: u.last_name || "",
      username: u.username || "", course: u.course || "", year_level: u.year_level || "", section: u.section || "",
      student_id: u.student_id || "", department: u.department || ""
    })) });
  } catch (error) {
    console.error("GET group students ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load matching students." });
  }
});

router.post("/groups", requireFaculty, async (req, res) => {
  try {
    const db = await getDb();
    const title = clean(req.body?.title);
    let ids = req.body?.student_ids || req.body?.studentIds || [];
    if (typeof ids === "string") { try { ids = JSON.parse(ids); } catch { ids = ids.split(","); } }
    if (!Array.isArray(ids)) ids = [ids];
    ids = [...new Set(ids.map(intId).filter(Boolean))].filter(id => id !== Number(req.user.id));
    if (!title) return res.status(400).json({ success: false, message: "Enter a group name." });
    if (title.length > 100) return res.status(400).json({ success: false, message: "Group name must be 100 characters or fewer." });
    if (!ids.length) return res.status(400).json({ success: false, message: "Select at least one student." });
    if (ids.length > 500) return res.status(400).json({ success: false, message: "Select no more than 500 students per group." });
    const recipientType = clean(req.body?.recipient_type || "student").toLowerCase();
    if (!["student", "faculty"].includes(recipientType)) return res.status(400).json({ success: false, message: "Invalid group recipient type." });
    const selectedUsers = await db.collection("users").find({ id: { $in: ids }, role: recipientType, account_status: "active" }, { projection: { id: 1, _id: 0 } }).toArray();
    if (selectedUsers.length !== ids.length) return res.status(400).json({ success: false, message: `One or more selected recipients are unavailable or are not ${recipientType}s.` });
    const now = new Date();
    const conversation = {
      id: await nextId("conversations"),
      conversation_type: "group",
      title,
      created_by: Number(req.user.id),
      group_targeting: {
        courses: Array.isArray(req.body?.courses) ? req.body.courses.map(clean).filter(Boolean) : [],
        years: Array.isArray(req.body?.years) ? req.body.years.map(clean).filter(Boolean) : [],
        sections: Array.isArray(req.body?.sections) ? req.body.sections.map(clean).filter(Boolean) : [],
        departments: Array.isArray(req.body?.departments) ? req.body.departments.map(clean).filter(Boolean) : [],
        recipient_type: recipientType
      },
      created_at: now, updated_at: now
    };
    await db.collection("conversations").insertOne(conversation);
    await addParticipant(db, conversation.id, req.user.id);
    for (const id of ids) await addParticipant(db, conversation.id, id);
    return res.status(201).json({ success: true, message: "Group chat created.", conversation_id: conversation.id, conversation });
  } catch (error) {
    console.error("CREATE FACULTY GROUP ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to create group chat." });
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
    const newest = await db.collection("messages").findOne(
      { conversation_id: conversationId }, { projection: { _id: 0, id: 1 }, sort: { id: -1 } }
    );
    const latestId = Number(newest?.id) || 0;
    const requested = req.body?.up_to_message_id;
    const seenId = requested !== undefined && requested !== null && Number.isSafeInteger(Number(requested))
      ? Math.max(0, Math.min(Number(requested), latestId)) : latestId;
    // A per-user cursor fixes group chat: reading must not clear other members' badges.
    await db.collection("conversation_participants").updateOne(
      { conversation_id: conversationId, user_id: Number(req.user.id) },
      { $max: { last_read_message_id: seenId }, $set: { last_read_at: new Date() } }
    );
    // Preserve the legacy flag only for one-to-one conversations.
    const conversation = await db.collection("conversations").findOne({ id: conversationId }, { projection: { conversation_type: 1 } });
    if (conversation?.conversation_type !== "group") {
      await db.collection("messages").updateMany(
        { conversation_id: conversationId, sender_id: { $ne: Number(req.user.id) }, id: { $lte: seenId }, is_read: { $in: [0, false, null] } },
        { $set: { is_read: 1, read_at: new Date() } }
      );
    }
    req.app.get("io")?.to(`user:${Number(req.user.id)}`).emit("notification:changed", { type: "message_read", conversationId });
    return res.json({ success: true, message: "Conversation marked as read." });
  } catch (error) {
    console.error("MARK READ ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to mark conversation read." });
  }
});
module.exports = router;
