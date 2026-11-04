"use strict";
const express = require("express");
const { getDb } = require("../database/mongo");
const { authenticateToken } = require("../middleware/auth");
const { configured } = require("../services/push-notifications");
const router = express.Router();
router.use(authenticateToken);

router.get("/public-key", (req, res) => {
  if (!configured()) return res.status(503).json({ success: false, message: "Push notifications are not configured on the server." });
  return res.json({ success: true, publicKey: process.env.VAPID_PUBLIC_KEY });
});

router.post("/subscribe", async (req, res) => {
  try {
    if (!configured()) return res.status(503).json({ success: false, message: "Push notifications are not configured on the server." });
    const subscription = req.body?.subscription;
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return res.status(400).json({ success: false, message: "A valid browser push subscription is required." });
    }
    const db = await getDb();
    await db.collection("push_subscriptions").updateOne(
      { user_id: Number(req.user.id), endpoint: subscription.endpoint },
      { $set: { user_id: Number(req.user.id), endpoint: subscription.endpoint, subscription, updated_at: new Date() }, $setOnInsert: { created_at: new Date() } },
      { upsert: true }
    );
    return res.json({ success: true, message: "Phone notifications enabled." });
  } catch (error) {
    console.error("PUSH SUBSCRIBE ERROR:", error.message);
    return res.status(500).json({ success: false, message: "Unable to save this device notification subscription." });
  }
});

router.delete("/subscription", async (req, res) => {
  try {
    const endpoint = String(req.body?.endpoint || "");
    if (!endpoint) return res.status(400).json({ success: false, message: "Subscription endpoint is required." });
    const db = await getDb();
    await db.collection("push_subscriptions").deleteOne({ user_id: Number(req.user.id), endpoint });
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to remove notification subscription." });
  }
});
module.exports = router;
