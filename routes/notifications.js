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


// Unified unread summary used by student, faculty, and admin dashboards.
router.get('/summary', async (req, res) => {
  try {
    const db = await getDb();
    const userId = Number(req.user.id);
    const links = await db.collection('conversation_participants').find({ user_id: userId }, { projection: { conversation_id: 1, _id: 0 } }).toArray();
    const conversationIds = links.map(x => Number(x.conversation_id));
    const unreadMessages = conversationIds.length
      ? await db.collection('messages').countDocuments({ conversation_id: { $in: conversationIds }, sender_id: { $ne: userId }, is_read: { $in: [0, false] } })
      : 0;

    const user = await db.collection('users').findOne({ id: userId }, { projection: { _id: 0, role: 1, course: 1 } });
    const role = String(user?.role || '').toLowerCase();
    const published = await db.collection('announcements').find({ is_published: { $in: [1, true] } }, { projection: { _id: 0, id: 1, audience: 1, target_course: 1, participant_ids: 1 } }).toArray();
    const eligibleIds = published.filter(a => {
      const audience = String(a.audience || 'all').toLowerCase();
      if (audience === 'selected') return (a.participant_ids || []).map(Number).includes(userId);
      if (audience === 'faculty_staff') return ['faculty', 'staff', 'admin'].includes(role);
      if (audience === 'students') return role === 'student' && (!a.target_course || a.target_course === '__ALL_COURSES__' || String(a.target_course).trim().toLowerCase() === String(user?.course || '').trim().toLowerCase());
      return true;
    }).map(a => Number(a.id));
    const readDocs = eligibleIds.length ? await db.collection('announcement_reads').find({ user_id: userId, announcement_id: { $in: eligibleIds } }, { projection: { announcement_id: 1, _id: 0 } }).toArray() : [];
    const readIds = new Set(readDocs.map(x => Number(x.announcement_id)));
    const unreadAnnouncements = eligibleIds.filter(id => !readIds.has(id)).length;

    const unreadMeetingNotifications = await db.collection('notifications').countDocuments({ user_id: userId, is_read: { $in: [0, false, null] }, type: { $in: ['meeting', 'meeting_update', 'meeting_reminder'] } });
    return res.json({ success: true, counts: { unread_messages: unreadMessages, unread_announcements: unreadAnnouncements, unread_meeting_notifications: unreadMeetingNotifications, total: unreadMessages + unreadAnnouncements + unreadMeetingNotifications } });
  } catch (error) {
    console.error('GET NOTIFICATION SUMMARY ERROR:', error);
    return res.status(500).json({ success: false, message: 'Unable to load notification counts.' });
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
    const role = String(user?.role || '').toLowerCase();
    const audience = String(announcement.audience || 'all').toLowerCase();
    const allowed = audience === 'selected'
      ? (announcement.participant_ids || []).map(Number).includes(userId)
      : audience === 'faculty_staff'
        ? ['faculty', 'staff', 'admin'].includes(role)
        : audience === 'students'
          ? role === 'student' && (!announcement.target_course || announcement.target_course === '__ALL_COURSES__' || String(announcement.target_course).trim().toLowerCase() === String(user?.course || '').trim().toLowerCase())
          : true;
    if (!allowed) return res.status(403).json({ success: false, message: 'This announcement is not addressed to your account.' });
    await db.collection('announcement_reads').updateOne(
      { user_id: userId, announcement_id: announcementId },
      { $setOnInsert: { user_id: userId, announcement_id: announcementId, read_at: new Date() } },
      { upsert: true }
    );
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
