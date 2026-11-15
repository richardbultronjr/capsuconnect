"use strict";

const { sendPushToUser } = require("./push-notifications");
const { isEmailConfigured, sendMeetingEmail } = require("./email");
const { notifyMeetingUsers, meetingRecipientIds } = require("./meeting-notifications");

const CHECK_INTERVAL_MS = 30 * 1000;
let timer = null;
let running = false;

function livekitHttpUrl(value) {
  return String(value || "").replace(/^wss:/i, "https:").replace(/^ws:/i, "http:");
}
function roomNameFor(meeting) {
  return `capsu-meeting-${Number(meeting.id)}-${String(meeting.room_id || "").replace(/[^a-zA-Z0-9_-]/g, "")}`;
}
async function closeLivekitRoom(meeting) {
  if (!process.env.LIVEKIT_URL || !process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) {
    throw new Error("LiveKit server configuration missing: cannot remove connected participants.");
  }
  const { RoomServiceClient } = require("livekit-server-sdk");
  const client = new RoomServiceClient(livekitHttpUrl(process.env.LIVEKIT_URL), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);
  try {
    await client.deleteRoom(roomNameFor(meeting));
  } catch (error) {
    // LiveKit reports 'not found' when a room is already empty or was deleted.
    if (!(error?.code === "not_found" || error?.code === 5 || error?.status === 404 || /not found|does not exist|no room/i.test(String(error?.message || "")))) throw error;
  }
}

async function sendHostEndingWarning(db, io, meeting) {
  const hostId = Number(meeting.host_id);
  if (!Number.isSafeInteger(hostId) || hostId <= 0) return;
  const host = await db.collection("users").findOne({ id: hostId }, { projection: { id: 1, email: 1, first_name: 1, last_name: 1, username: 1, _id: 0 } });
  if (!host) return;
  const name = [host.first_name, host.last_name].filter(Boolean).join(" ") || host.username || "Host";
  const endsAt = new Date(meeting.end_time).getTime();
  await notifyMeetingUsers(db, io, meeting, "meeting_reminder", `ending-${endsAt}`, "Meeting ends in five minutes", "Extend your meeting or let it end at the scheduled time.", [hostId]);
  // Emit to the host's authenticated private socket room, never a public room.
  io?.to(`user:${hostId}`).emit("meeting:ending-soon", { meetingId: Number(meeting.id), endsAt: meeting.end_time });
  await sendPushToUser(db, hostId, {
    title: "Meeting ending in 5 minutes",
    body: `${meeting.title || "Your meeting"} ends soon. Extend it if needed.`,
    url: `${String(process.env.APP_URL || "https://capsuconnect.vercel.app").replace(/\/$/, "")}/meeting/${encodeURIComponent(meeting.room_id || "")}`,
    tag: `capsu-meeting-ending-${meeting.id}-${endsAt}`
  });
  if (isEmailConfigured() && host.email) await sendMeetingEmail(host.email, name, meeting, "endingSoon", { idempotencyKey: `capsu-meeting-ending-soon-${meeting.id}-${endsAt}` });
}

// Automatically end a meeting at its authoritative database end time.
// The conditional update prevents a scheduler race from ending an extended meeting.
async function finishExpiredMeeting(db, io, meeting) {
  const now = new Date();
  const transition = await db.collection("meetings").updateOne(
    { id: Number(meeting.id), status: { $in: ["pending", "approved", "ongoing"] }, end_time: { $lte: now } },
    { $set: { status: "completed", completed_at: now, updated_at: now } }
  );
  const latest = await db.collection("meetings").findOne({ id: Number(meeting.id) });
  if (!latest || !["completed", "cancelled"].includes(latest.status)) return;

  // Announce the transition to every invited participant (student, faculty,
  // administrator). The dashboard and in-room clients can update immediately.
  if (transition.modifiedCount) {
    try {
      const ids = await meetingRecipientIds(db, latest);
      for (const id of ids) io?.to(`user:${id}`).emit("meeting:ended", { meetingId: Number(latest.id), reason: "scheduled_end" });
      // Do not delay forcibly closing the LiveKit room while writing thousands
      // of individual unread notifications for a large meeting.
      void notifyMeetingUsers(db, io, latest, "meeting_update", "auto-ended", "Meeting ended",
        "The scheduled end time was reached. This meeting link is no longer active.", ids)
        .catch(error => console.warn(`[MEETING LIFECYCLE] End notification write failed for ${meeting.id}:`, error.message));
    } catch (error) {
      console.warn(`[MEETING LIFECYCLE] Could not deliver end notification for ${meeting.id}:`, error.message);
    }
  }

  // LiveKit deleteRoom forcibly disconnects every participant. Retry if the
  // LiveKit API is temporarily unavailable; never mark closure as successful
  // unless deletion succeeded or LiveKit confirmed that no room exists.
  if (latest.livekit_room_closed_at) return;
  try {
    await closeLivekitRoom(latest);
    await db.collection("meetings").updateOne(
      { id: Number(latest.id), status: { $in: ["completed", "cancelled"] } },
      { $set: { livekit_room_closed_at: new Date() },
        $unset: { livekit_room_close_error: "", livekit_room_close_retry_after: "" } }
    );
  } catch (error) {
    console.warn(`[MEETING LIFECYCLE] Room ${meeting.id} closure pending:`, error.message);
    await db.collection("meetings").updateOne({ id: Number(meeting.id) },
      { $set: { livekit_room_close_error: String(error.message).slice(0, 300),
        livekit_room_close_retry_after: new Date(Date.now() + 60 * 1000) } });
  }
  io?.to(`meeting-${Number(meeting.id)}`).emit("meeting:ended", { meetingId: Number(meeting.id) });
}

async function checkMeetings(db, io) {
  if (running) return;
  running = true;
  try {
    const now = new Date();
    const soon = new Date(now.getTime() + 5 * 60 * 1000);
    const ending = await db.collection("meetings").find({
      status: { $in: ["approved", "ongoing"] },
      end_time: { $gt: now, $lte: soon },
      ending_warning_sent_at: { $exists: false }
    }).limit(200).toArray();
    for (const meeting of ending) {
      const claim = await db.collection("meetings").updateOne(
        { id: Number(meeting.id), status: { $in: ["approved", "ongoing"] }, end_time: meeting.end_time, ending_warning_sent_at: { $exists: false } },
        { $set: { ending_warning_sent_at: new Date(), updated_at: new Date() } }
      );
      if (!claim.modifiedCount) continue;
      try { await sendHostEndingWarning(db, io, meeting); }
      catch (error) {
        console.error(`[MEETING LIFECYCLE] Warning error for ${meeting.id}:`, error.message);
        await db.collection("meetings").updateOne({ id: Number(meeting.id) }, { $set: { ending_warning_delivery_error: String(error.message).slice(0, 300) } });
      }
    }
    // Expired meetings remain closed even when their original JWT is valid.
    const expired = await db.collection("meetings").find({
      $or: [
        { status: { $in: ["pending", "approved", "ongoing"] }, end_time: { $lte: new Date() } },
        { status: { $in: ["completed", "cancelled"] }, livekit_room_closed_at: { $exists: false },
          $or: [ { livekit_room_close_retry_after: { $exists: false } }, { livekit_room_close_retry_after: { $lte: new Date() } } ] }
      ]
    }).limit(200).toArray();
    for (const meeting of expired) await finishExpiredMeeting(db, io, meeting);
  } catch (error) {
    console.error("[MEETING LIFECYCLE] Scheduler check failed:", error.message);
  } finally { running = false; }
}

function startMeetingLifecycle(db, io) {
  if (timer) return;
  void checkMeetings(db, io);
  timer = setInterval(() => void checkMeetings(db, io), CHECK_INTERVAL_MS);
  timer.unref?.();
  console.info("[MEETING LIFECYCLE] Meeting warnings and room expiry enabled");
  return () => { clearInterval(timer); timer = null; };
}
module.exports = { startMeetingLifecycle, checkMeetings, finishExpiredMeeting, closeLivekitRoom, livekitHttpUrl, roomNameFor };
