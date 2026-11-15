"use strict";

const { sendPushToUser } = require("./push-notifications");
const { isEmailConfigured, sendMeetingEmail } = require("./email");

const CHECK_INTERVAL_MS = 30 * 1000;
let timer = null;
let running = false;

async function sendHostEndingWarning(db, io, meeting) {
  const hostId = Number(meeting.host_id);
  if (!Number.isSafeInteger(hostId) || hostId <= 0) return;
  const host = await db.collection("users").findOne(
    { id: hostId },
    { projection: { id: 1, email: 1, first_name: 1, last_name: 1, username: 1, _id: 0 } }
  );
  if (!host) return;
  const name = [host.first_name, host.last_name].filter(Boolean).join(" ") || host.username || "Host";
  const payload = {
    title: "Meeting ending in 5 minutes",
    body: `${meeting.title || "Your meeting"} is scheduled to end in five minutes. Extend it if needed.`,
    url: `${String(process.env.APP_URL || "https://capsuconnect.vercel.app").replace(/\/$/, "")}/meeting/${encodeURIComponent(meeting.room_id || "")}`,
    tag: `capsu-meeting-ending-${meeting.id}`
  };
  await sendPushToUser(db, hostId, payload);
  if (isEmailConfigured() && host.email) {
    await sendMeetingEmail(host.email, name, meeting, "endingSoon", {
      idempotencyKey: `capsu-meeting-ending-soon-${meeting.id}-${new Date(meeting.end_time).getTime()}`
    });
  }
  io?.to(`meeting-${Number(meeting.id)}`).emit("meeting:ending-soon", {
    meetingId: Number(meeting.id),
    title: meeting.title || "Meeting",
    endsAt: meeting.end_time,
    canExtend: true
  });
}

async function checkMeetings(db, io) {
  if (running) return;
  running = true;
  try {
    const now = new Date();
    const soon = new Date(now.getTime() + 5 * 60 * 1000);
    const meetings = await db.collection("meetings").find({
      status: { $in: ["approved", "ongoing"] },
      end_time: { $gt: now, $lte: soon },
      ending_warning_sent_at: { $exists: false }
    }).limit(100).toArray();

    for (const meeting of meetings) {
      // Claim the warning atomically so multiple Render instances do not send duplicates.
      const claim = await db.collection("meetings").updateOne(
        { id: Number(meeting.id), ending_warning_sent_at: { $exists: false }, end_time: meeting.end_time },
        { $set: { ending_warning_sent_at: new Date(), updated_at: new Date() } }
      );
      if (!claim.modifiedCount) continue;
      try {
        await sendHostEndingWarning(db, io, meeting);
        console.info(`[MEETING LIFECYCLE] Five-minute warning sent for meeting ${meeting.id}`);
      } catch (error) {
        console.error(`[MEETING LIFECYCLE] Warning delivery failed for meeting ${meeting.id}:`, error.message);
        await db.collection("meetings").updateOne(
          { id: Number(meeting.id) },
          { $set: { ending_warning_delivery_error: String(error.message || "Delivery failed").slice(0, 300) } }
        );
      }
    }
  } catch (error) {
    console.error("[MEETING LIFECYCLE] Scheduler check failed:", error.message);
  } finally {
    running = false;
  }
}

function startMeetingLifecycle(db, io) {
  if (timer) return;
  void checkMeetings(db, io);
  timer = setInterval(() => void checkMeetings(db, io), CHECK_INTERVAL_MS);
  timer.unref?.();
  console.info("[MEETING LIFECYCLE] Five-minute meeting-end warning scheduler enabled");
  return () => { clearInterval(timer); timer = null; };
}

module.exports = { startMeetingLifecycle, checkMeetings };
