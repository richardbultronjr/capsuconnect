"use strict";
const { getDb } = require("../database/mongo");
const { roomNameFor, livekitHttpUrl } = require("./meeting-lifecycle");
const { studentPermissions, livekitGrant } = require("./meeting-permissions");

// Configure LiveKit webhook URL to https://<Render host>/api/livekit/webhook.
// LiveKit's signed participant_joined event closes the old-token reconnect gap.
async function handleLivekitWebhook(req, res) {
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!key || !secret) return res.status(503).json({ error: "LiveKit webhook not configured" });
  try {
    const { WebhookReceiver, RoomServiceClient } = require("livekit-server-sdk");
    const receiver = new WebhookReceiver(key, secret);
    const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
    const event = await receiver.receive(raw, req.get("Authorization") || "");
    if (event.event !== "participant_joined") return res.status(200).json({ ok: true });
    const identity = String(event.participant?.identity || "");
    const roomName = String(event.room?.name || "");
    const identityMatch = /^capsu-user-(\d+)$/.exec(identity);
    const roomMatch = /^capsu-meeting-(\d+)-/.exec(roomName);
    if (!identityMatch || !roomMatch) return res.status(200).json({ ok: true });
    const userId = Number(identityMatch[1]), meetingId = Number(roomMatch[1]);
    const db = await getDb();
    const [meeting, user] = await Promise.all([
      db.collection("meetings").findOne({ id: meetingId }),
      db.collection("users").findOne({ id: userId }, { projection: { role: 1 } })
    ]);
    if (!meeting || roomNameFor(meeting) !== roomName || String(user?.role || "").toLowerCase() !== "student")
      return res.status(200).json({ ok: true });
    const kicked = await db.collection("meeting_kicks").findOne({ meeting_id: meetingId, user_id: userId, active: true });
    if (kicked) {
      const service = new RoomServiceClient(livekitHttpUrl(process.env.LIVEKIT_URL), key, secret);
      await service.removeParticipant(roomName, identity);
      return res.status(200).json({ ok: true, removed: true });
    }
    const permissions = await studentPermissions(db, meetingId, userId);
    if (Object.values(permissions).every(Boolean)) return res.status(200).json({ ok: true });
    const service = new RoomServiceClient(livekitHttpUrl(process.env.LIVEKIT_URL), key, secret);
    await service.updateParticipant(roomName, identity, undefined, livekitGrant(permissions));
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("[LIVEKIT WEBHOOK] Rejected or failed:", error.message);
    // LiveKit retries non-2xx deliveries.
    return res.status(503).json({ error: "Webhook not processed" });
  }
}
module.exports = { handleLivekitWebhook };
