"use strict";
const jwt = require("jsonwebtoken");
const { getDb, intId, nextId, withoutPassword } = require("../database/mongo");

function initializeChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token || !process.env.JWT_SECRET) return next(new Error("Authentication required."));
      const decoded = jwt.verify(String(token), process.env.JWT_SECRET);
      const id = intId(decoded.id || decoded.userId);
      if (!id) return next(new Error("Invalid token."));
      const db = await getDb();
      const user = await db.collection("users").findOne({ id, account_status: "active" }, { projection: { _id: 0, password: 0 } });
      if (!user || decoded.purpose === "password_change" || user.must_change_password ||
          Number(decoded.auth_version || 0) !== Number(user.auth_version || 0) ||
          String(decoded.role).toLowerCase() !== String(user.role).toLowerCase()) {
        return next(new Error("Active account and current sign-in required."));
      }
      socket.data.chatUser = withoutPassword(user);
      return next();
    } catch (error) {
      return next(new Error("Invalid or expired session."));
    }
  });

  io.on("connection", socket => {
    const connectedUserId = Number(socket.data.chatUser.id);
    socket.join(`user:${connectedUserId}`);
    socket.on("join-conversation", async conversationIdValue => {
      try {
        const conversationId = intId(conversationIdValue);
        if (!conversationId) return socket.emit("chat:error", { message: "Invalid conversation." });
        const db = await getDb();
        const membership = await db.collection("conversation_participants").findOne({ conversation_id: conversationId, user_id: Number(socket.data.chatUser.id) });
        if (!membership) return socket.emit("chat:error", { message: "You are not a participant in this conversation." });
        socket.join(`conversation:${conversationId}`);
        socket.data.chatConversationIds ||= new Set();
        socket.data.chatConversationIds.add(conversationId);
        socket.emit("conversation:joined", { conversationId });
      } catch (error) {
        console.error("CHAT JOIN ERROR:", error);
        socket.emit("chat:error", { message: "Unable to join conversation." });
      }
    });

    socket.on("send-message", async payload => {
      try {
        const conversationId = intId(payload?.conversationId);
        const message = String(payload?.message ?? "").trim();
        if (!conversationId || !message) return socket.emit("chat:error", { message: "Conversation and message are required." });
        const db = await getDb();
        const senderId = Number(socket.data.chatUser.id);
        const membership = await db.collection("conversation_participants").findOne({ conversation_id: conversationId, user_id: senderId });
        if (!membership) return socket.emit("chat:error", { message: "You are not a participant in this conversation." });
        const conversation = await db.collection("conversations").findOne({ id: conversationId });
        if (!conversation) return socket.emit("chat:error", { message: "Conversation not found." });
        const doc = { id: await nextId("messages"), conversation_id: conversationId, sender_id: senderId, message, message_type: "text", file_url: null, is_read: 0, created_at: new Date() };
        await db.collection("messages").insertOne(doc);
        await db.collection("conversations").updateOne({ id: conversationId }, { $set: { updated_at: doc.created_at } });
        io.to(`conversation:${conversationId}`).emit("new-message", { ...doc, conversationId, username: socket.data.chatUser.username, first_name: socket.data.chatUser.first_name, last_name: socket.data.chatUser.last_name, role: socket.data.chatUser.role });
        io.to(`user:${senderId}`).emit("notification:changed", { type: "message_sent", conversationId, messageId: doc.id });
        const members = await db.collection("conversation_participants").find({ conversation_id: conversationId }, { projection: { user_id: 1, _id: 0 } }).toArray();
        for (const member of members) {
          const recipientId = Number(member.user_id);
          if (recipientId && recipientId !== senderId) io.to(`user:${recipientId}`).emit("notification:changed", { type: "message", conversationId, messageId: doc.id });
        }
      } catch (error) {
        console.error("CHAT SEND ERROR:", error);
        socket.emit("chat:error", { message: "Unable to send message." });
      }
    });

    socket.on("disconnect", () => {
      socket.data.chatConversationIds?.clear?.();
    });
  });
}

module.exports = { initializeChatSocket };
