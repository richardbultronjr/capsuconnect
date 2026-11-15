"use strict";

// Message read state is per conversation member, not per message: one group
// member reading a message must not clear everybody else's unread badge.
// Older conversations without a read cursor retain their legacy is_read flag.
function unreadQuery(conversationId, userId, membership) {
  const query = {
    conversation_id: Number(conversationId),
    sender_id: { $ne: Number(userId) }
  };
  const cursor = membership?.last_read_message_id;
  if (cursor !== undefined && cursor !== null && Number.isSafeInteger(Number(cursor)) && Number(cursor) >= 0) {
    query.id = { $gt: Number(cursor) };
  } else {
    query.is_read = { $in: [0, false, null] };
  }
  return query;
}

async function countUnreadInConversation(db, conversationId, userId, membership) {
  return db.collection('messages').countDocuments(unreadQuery(conversationId, userId, membership));
}

async function getMemberships(db, userId) {
  return db.collection('conversation_participants')
    .find({ user_id: Number(userId) }, { projection: { _id: 0, conversation_id: 1, last_read_message_id: 1 } })
    .toArray();
}

async function countUnreadForUser(db, userId, memberships) {
  const links = memberships || await getMemberships(db, userId);
  const counts = await Promise.all(links.map(link => countUnreadInConversation(db, link.conversation_id, userId, link)));
  return counts.reduce((sum, count) => sum + count, 0);
}

module.exports = { unreadQuery, countUnreadInConversation, getMemberships, countUnreadForUser };
