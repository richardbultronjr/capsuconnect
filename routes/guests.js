"use strict";
const express = require("express");
const crypto = require("crypto");
const { getDb, nextId, intId } = require("../database/mongo");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const router = express.Router();
router.use(authenticateToken, requireAdmin);
router.get("/", async (req, res) => {
  try { const db = await getDb(); const guests = await db.collection("guest_access").find({}, { projection: { _id: 0 } }).sort({ created_at: -1 }).toArray(); return res.json({ success: true, guests }); }
  catch (e) { console.error("GET GUESTS ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load guest accounts." }); }
});
router.post("/", async (req, res) => {
  try {
    const guestName = String(req.body?.guestName || req.body?.guest_name || "").trim();
    const duration = Number(req.body?.durationHours || req.body?.duration_hours) || 24;
    const purpose = String(req.body?.purpose || "").trim() || null;
    if (!guestName) return res.status(400).json({ success: false, message: "Guest name is required." });
    if (duration < 1 || duration > 168) return res.status(400).json({ success: false, message: "Duration must be between 1 and 168 hours." });
    const db = await getDb();
    const accessId = "GUEST-" + crypto.randomBytes(4).toString("hex").toUpperCase();
    const expiresAt = new Date(Date.now() + duration * 3600000);
    const doc = { id: await nextId("guest_access"), access_id: accessId, guest_name: guestName, purpose, duration_hours: duration, status: "active", expires_at: expiresAt, created_by: Number(req.user.id), created_at: new Date() };
    await db.collection("guest_access").insertOne(doc);
    return res.status(201).json({ success: true, message: "Guest access created.", guest: { id: doc.id, accessId, guestName, purpose, status: "active", expiresAt } });
  } catch (e) { console.error("CREATE GUEST ERROR:", e); return res.status(500).json({ success: false, message: "Unable to create guest account." }); }
});
router.put("/:id/revoke", async (req, res) => {
  try { const id = intId(req.params.id); if (!id) return res.status(400).json({ success: false, message: "Invalid guest ID." }); const db = await getDb(); const result = await db.collection("guest_access").updateOne({ id }, { $set: { status: "revoked", updated_at: new Date() } }); if (!result.matchedCount) return res.status(404).json({ success: false, message: "Guest access not found." }); return res.json({ success: true, message: "Guest access revoked." }); }
  catch (e) { console.error("REVOKE GUEST ERROR:", e); return res.status(500).json({ success: false, message: "Unable to revoke guest access." }); }
});
module.exports = router;
