"use strict";

// Persist meeting events so the dashboard and /api/notifications/summary agree.
// eventKey is stable for retries and distinct when the event legitimately repeats.
async function notifyMeetingUsers(db, io, meeting, type, eventKey, title, body, ids) {
  const eligible = [...new Set((ids || []).map(Number).filter(id => Number.isSafeInteger(id) && id > 0))];
  for (const userId of eligible) {
    const key = `meeting:${Number(meeting.id)}:${eventKey}:${userId}`;
    try {
      const result = await db.collection("notifications").updateOne(
        { notification_key: key },
        { $setOnInsert: {
          notification_key: key,
          user_id: userId,
          type,
          meeting_id: Number(meeting.id),
          title: String(title).slice(0, 180),
          message: String(body).slice(0, 500),
          url: ["completed", "cancelled"].includes(String(meeting.status).toLowerCase())
            ? "/dashboard.html" : `/meeting/${encodeURIComponent(meeting.room_id || "")}`,
          is_read: 0,
          created_at: new Date()
        } },
        { upsert: true }
      );
      if (result.upsertedCount) io?.to(`user:${userId}`).emit("notification:changed", { type, meetingId: meeting.id });
    } catch (error) {
      // Another instance may have inserted the same unique notification concurrently.
      if (error.code !== 11000) console.error("MEETING NOTIFICATION WRITE ERROR:", error.message);
    }
  }
}
async function meetingRecipientIds(db, meeting) {
  const links = await db.collection("meeting_participants").find(
    { meeting_id: Number(meeting.id) }, { projection: { user_id: 1, _id: 0 } }
  ).toArray();
  return [...new Set([Number(meeting.host_id), ...links.map(x => Number(x.user_id))].filter(Number.isSafeInteger))];
}
module.exports = { notifyMeetingUsers, meetingRecipientIds };
