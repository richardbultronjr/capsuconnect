"use strict";
const express = require("express");
const { getDb } = require("../database/mongo");
const { authenticateToken } = require("../middleware/auth");
const { configured } = require("../services/push-notifications");
const { dashboardSummary } = require("../services/dashboard-counts");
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


// Unified unread summary used by student, faculty, and admin dashboards.
router.get('/summary', async (req, res) => {
  try {
    const db = await getDb();
    const summary = await dashboardSummary(db, req.user.id);
    return res.json({ success: true, ...summary });
  } catch (error) {
    console.error('GET NOTIFICATION SUMMARY ERROR:', error);
    return res.status(500).json({ success: false, message: 'Unable to load dashboard counts.' });
  }
});

router.post('/announcements/:id/read', async (req, res) => {
  try {
    const announcementId = Number(req.params.id);
    if (!Number.isSafeInteger(announcementId) || announcementId <= 0) return res.status(400).json({ success: false, message: 'Invalid announcement ID.' });
    const db = await getDb();
    const userId = Number(req.user.id);
    const announcement = await db.collection('announcements').findOne({ id: announcementId, is_published: { $in: [1, true] } });
    if (!announcement) return res.status(404).json({ success: false, message: 'Published announcement not found.' });
    const user = await db.collection('users').findOne({ id: userId }, { projection: { _id: 0, role: 1, course: 1 } });
    const { canViewPublishedAnnouncement } = require('../services/dashboard-counts');
    const allowed = canViewPublishedAnnouncement(announcement, { ...user, id: userId });
    if (!allowed) return res.status(403).json({ success: false, message: 'This announcement is not addressed to your account.' });
    await db.collection('announcement_reads').updateOne(
      { user_id: userId, announcement_id: announcementId },
      { $setOnInsert: { user_id: userId, announcement_id: announcementId, read_at: new Date() } },
      { upsert: true }
    );
    req.app.get('io')?.to(`user:${userId}`).emit('notification:changed', { type: 'announcement_read', announcementId });
    return res.json({ success: true, message: 'Announcement marked as read.' });
  } catch (error) {
    console.error('MARK ANNOUNCEMENT READ ERROR:', error);
    return res.status(500).json({ success: false, message: 'Unable to mark announcement as read.' });
  }
});

// List recent meeting notifications with safe same-site links.
router.get('/meetings', async (req, res) => {
  try {
    const db = await getDb();
    const records = await db.collection('notifications').find({ user_id: Number(req.user.id), type: { $in: ['meeting', 'meeting_update', 'meeting_reminder'] } }, { projection: { _id: 0, notification_key: 1, type: 1, title: 1, message: 1, url: 1, is_read: 1, created_at: 1 } }).sort({ created_at: -1 }).limit(50).toArray();
    return res.json({ success: true, notifications: records });
  } catch (error) { console.error('MEETING NOTIFICATION LIST ERROR', error); return res.status(500).json({ success: false, message: 'Notifications unavailable.' }); }
});
router.post('/meetings/read', async (req, res) => {
  try {
    const db = await getDb();
    const key = String(req.body?.key || '').trim();
    if (key.length > 250) return res.status(400).json({ success: false, message: 'Invalid notification key.' });
    const query = { user_id: Number(req.user.id), type: { $in: ['meeting', 'meeting_update', 'meeting_reminder'] }, is_read: { $in: [0, false, null] } };
    if (key) query.notification_key = key;
    await db.collection('notifications').updateMany(query, { $set: { is_read: 1, read_at: new Date() } });
    req.app.get('io')?.to(`user:${Number(req.user.id)}`).emit('notification:changed', { type: 'meeting_read' });
    return res.json({ success: true });
  } catch (error) { console.error('MEETING NOTIFICATION READ ERROR', error); return res.status(500).json({ success: false, message: 'Unable to mark notifications read.' }); }
});

module.exports = router;
