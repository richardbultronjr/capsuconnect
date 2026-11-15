"use strict";
const express = require("express");
const { getDb, nextId, intId, userDisplayName, regexEscape } = require("../database/mongo");
const { sendAnnouncementNotifications } = require("../services/announcement-notifications");
const { sendPushToUser } = require("../services/push-notifications");
const { authenticateToken } = require("../middleware/auth");
const router = express.Router();
router.use(authenticateToken);
const clean = (v) => String(v ?? "").trim();
const roleOf = (req) => String(req.user?.role || "").toLowerCase();
const canManage = (req, doc) => roleOf(req) === "admin" || (roleOf(req) === "faculty" && Number(doc?.author_id) === Number(req.user.id));

function normalizeAudience(value) {
  const audience = clean(value || "all").toLowerCase();
  return ["all", "students", "faculty_staff", "selected"].includes(audience) ? audience : null;
}

async function canReceiveAnnouncement(db, user, doc) {
  const role = roleOf({ user });
  if (role === "admin") return true;
  if (Number(doc.author_id) === Number(user.id)) return true;

  const audience = normalizeAudience(doc.audience || "all") || "all";
  const userId = Number(user.id);
  if (audience === "selected") {
    return Array.isArray(doc.participant_ids) && doc.participant_ids.some(id => Number(id) === userId);
  }
  if (audience === "faculty_staff") {
    return ["faculty", "staff", "admin"].includes(role);
  }
  if (audience === "students") {
    if (role !== "student") return false;
    const targetCourse = clean(doc.target_course || "__ALL_COURSES__");
    if (!targetCourse || targetCourse === "__ALL_COURSES__" || targetCourse.toLowerCase() === "all courses") return true;
    const freshUser = await db.collection("users").findOne({ id: userId }, { projection: { course: 1, _id: 0 } });
    return clean(freshUser?.course).toLowerCase() === targetCourse.toLowerCase();
  }
  return ["student", "faculty", "staff", "admin"].includes(role);
}

async function populateAuthor(db, announcement) {
  if (!announcement) return null;
  const user = await db.collection("users").findOne({ id: Number(announcement.author_id) }, { projection: { _id: 0, password: 0 } });
  return { ...announcement, author: userDisplayName(user) === "Unknown user" ? "CAPSU" : userDisplayName(user), author_username: user?.username || null, author_email: user?.email || null, author_role: user?.role || null };
}

router.get("/", async (req, res) => {
  try {
    const db = await getDb();
    const query = roleOf(req) === "admin" || roleOf(req) === "faculty"
      ? {}
      : { is_published: { $in: [1, true] } };
    const docs = await db.collection("announcements").find(query, { projection: { _id: 0 } }).sort({ created_at: -1 }).toArray();
    const user = await db.collection("users").findOne({ id: Number(req.user.id) }, { projection: { _id: 0, password: 0 } }) || req.user;
    const visibleDocs = [];
    for (const doc of docs) {
      if (await canReceiveAnnouncement(db, user, doc)) visibleDocs.push(doc);
    }
    const announcements = await Promise.all(visibleDocs.map(doc => populateAuthor(db, doc)));
    return res.json({ success: true, announcements });
  } catch (error) {
    console.error("GET /api/announcements ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load announcements." });
  }
});

router.get("/recipients", async (req, res) => {
  try {
    if (!["admin", "faculty"].includes(roleOf(req))) {
      return res.status(403).json({ success: false, message: "Only faculty and administrators can search participants." });
    }
    const db = await getDb();
    const search = clean(req.query.search);
    const query = {
      account_status: "active",
      role: { $in: ["student", "faculty", "staff", "admin"] }
    };
    if (search) {
      const rx = new RegExp(regexEscape(search), "i");
      query.$or = ["first_name", "last_name", "full_name", "username", "email", "role", "course", "department"].map(key => ({ [key]: rx }));
    }
    const users = await db.collection("users")
      .find(query, { projection: { _id: 0, id: 1, first_name: 1, last_name: 1, full_name: 1, username: 1, email: 1, role: 1, course: 1, department: 1 } })
      .sort({ first_name: 1, last_name: 1 }).limit(500).toArray();
    return res.json({ success: true, users });
  } catch (error) {
    console.error("GET ANNOUNCEMENT RECIPIENTS ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load announcement participants." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid announcement ID." });
    const db = await getDb();
    const doc = await db.collection("announcements").findOne({ id }, { projection: { _id: 0 } });
    if (!doc) return res.status(404).json({ success: false, message: "Announcement not found." });
    const account = await db.collection("users").findOne({ id: Number(req.user.id) }, { projection: { _id: 0, password: 0 } }) || req.user;
    if (!(await canReceiveAnnouncement(db, account, doc))) return res.status(403).json({ success: false, message: "This announcement is not for your account." });
    if (!doc.is_published && !canManage(req, doc)) return res.status(403).json({ success: false, message: "This announcement is not published." });
    return res.json({ success: true, announcement: await populateAuthor(db, doc) });
  } catch (error) {
    console.error("GET /api/announcements/:id ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load announcement." });
  }
});

router.post("/", async (req, res) => {
  try {
    const role = roleOf(req);
    if (!["admin", "faculty"].includes(role)) return res.status(403).json({ success: false, message: "Only administrators and faculty can create announcements." });
    const title = clean(req.body?.title);
    const content = clean(req.body?.content);
    const priority = clean(req.body?.priority || "normal").toLowerCase();
    const audience = normalizeAudience(req.body?.audience || "all");
    const target_course = clean(req.body?.target_course || "__ALL_COURSES__");
    const participant_ids = Array.isArray(req.body?.participant_ids)
      ? [...new Set(req.body.participant_ids.map(Number).filter(id => Number.isSafeInteger(id) && id > 0))]
      : [];
    const is_published = req.body?.is_published === undefined ? 1 : (req.body.is_published === true || Number(req.body.is_published) === 1 ? 1 : 0);
    if (!audience) return res.status(400).json({ success: false, message: "Choose a valid announcement audience." });
    if (audience === "selected" && !participant_ids.length) return res.status(400).json({ success: false, message: "Select at least one participant." });
    if (!title) return res.status(400).json({ success: false, message: "Announcement title is required." });
    if (title.length > 255) return res.status(400).json({ success: false, message: "Announcement title must not exceed 255 characters." });
    if (!content) return res.status(400).json({ success: false, message: "Announcement content is required." });
    const db = await getDb();
    const now = new Date();
    const doc = {
      id: await nextId("announcements"), title, content, author_id: Number(req.user.id),
      priority, is_published, audience,
      target_course: audience === "students" ? target_course : null,
      participant_ids: audience === "selected" ? participant_ids : [],
      created_at: now, updated_at: now
    };
    for (const key of ["category", "audience", "attachment_url", "image_url", "expires_at"]) if (req.body?.[key] !== undefined) doc[key] = req.body[key];
    await db.collection("announcements").insertOne(doc);
    let delivery = { emailSent: 0, smsSent: 0, failed: 0 };
    if (is_published) {
      const activeUsers = await db.collection("users").find(
        { account_status: "active", role: { $in: ["student", "faculty", "staff", "admin"] } },
        { projection: { _id: 0, id: 1, role: 1, email: 1, phone: 1, phone_number: 1, mobile: 1, mobile_number: 1, contact_number: 1, course: 1 } }
      ).toArray();
      const recipients = [];
      for (const user of activeUsers) if (await canReceiveAnnouncement(db, user, doc)) recipients.push(user);
      delivery = await sendAnnouncementNotifications(recipients, doc);
      const io = req.app.get("io");
      if (io) for (const recipient of recipients) io.to(`user:${Number(recipient.id)}`).emit("notification:changed", { type: "announcement", announcementId: doc.id });
      for (const recipient of recipients) {
        const role = String(recipient.role || "student").toLowerCase();
        const target = role === "faculty" ? "/faculty/faculty.html" : role === "admin" || role === "staff" ? "/admin/admin.html" : "/student/student.html";
        const push = await sendPushToUser(db, recipient.id, {
          title: `CAPSU Announcement: ${title}`,
          body: content.slice(0, 180),
          url: `${clean(process.env.APP_URL) || "https://capsuconnect.vercel.app"}${target}`,
          tag: `capsu-announcement-${doc.id}`
        });
        if (push.sent) delivery.pushSent = (delivery.pushSent || 0) + push.sent;
      }
    }
    return res.status(201).json({ success: true, message: "Announcement created successfully.", announcement: await populateAuthor(db, doc), delivery });
  } catch (error) {
    console.error("CREATE ANNOUNCEMENT ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to create announcement." });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid announcement ID." });
    const db = await getDb();
    const current = await db.collection("announcements").findOne({ id });
    if (!current) return res.status(404).json({ success: false, message: "Announcement not found." });
    if (!canManage(req, current)) return res.status(403).json({ success: false, message: "You cannot update this announcement." });
    const allowed = ["title", "content", "priority", "is_published", "category", "audience", "target_course", "participant_ids", "attachment_url", "image_url", "expires_at"];
    const set = { updated_at: new Date() };
    for (const key of allowed) {
      if (req.body?.[key] === undefined) continue;
      if (key === "is_published") set[key] = req.body[key] === true || Number(req.body[key]) === 1 ? 1 : 0;
      else if (key === "audience") {
        const audience = normalizeAudience(req.body[key]);
        if (!audience) return res.status(400).json({ success: false, message: "Choose a valid announcement audience." });
        set[key] = audience;
      } else if (key === "participant_ids") {
        if (!Array.isArray(req.body[key])) return res.status(400).json({ success: false, message: "Participant selection is invalid." });
        set[key] = [...new Set(req.body[key].map(Number).filter(id => Number.isSafeInteger(id) && id > 0))];
      } else set[key] = req.body[key];
    }
    if ((set.audience || current.audience) === "selected" && !((set.participant_ids || current.participant_ids || []).length)) {
      return res.status(400).json({ success: false, message: "Select at least one participant." });
    }
    if (set.title !== undefined && !clean(set.title)) return res.status(400).json({ success: false, message: "Announcement title is required." });
    if (set.content !== undefined && !clean(set.content)) return res.status(400).json({ success: false, message: "Announcement content is required." });
    await db.collection("announcements").updateOne({ id }, { $set: set });
    const updated = await db.collection("announcements").findOne({ id }, { projection: { _id: 0 } });
    let delivery = null;
    if (Number(set.is_published) === 1 && !current.is_published) {
      const activeUsers = await db.collection("users").find(
        { account_status: "active", role: { $in: ["student", "faculty", "staff", "admin"] } },
        { projection: { _id: 0, id: 1, role: 1, email: 1, phone: 1, phone_number: 1, mobile: 1, mobile_number: 1, contact_number: 1, course: 1 } }
      ).toArray();
      const recipients = [];
      for (const user of activeUsers) if (await canReceiveAnnouncement(db, user, updated)) recipients.push(user);
      delivery = await sendAnnouncementNotifications(recipients, updated);
      const io = req.app.get("io");
      if (io) for (const recipient of recipients) io.to(`user:${Number(recipient.id)}`).emit("notification:changed", { type: "announcement", announcementId: updated.id });
      for (const recipient of recipients) {
        const role = String(recipient.role || "student").toLowerCase();
        const target = role === "faculty" ? "/faculty/faculty.html" : role === "admin" || role === "staff" ? "/admin/admin.html" : "/student/student.html";
        const push = await sendPushToUser(db, recipient.id, { title: `CAPSU Announcement: ${updated.title}`, body: String(updated.content || "").slice(0, 180), url: `${clean(process.env.APP_URL) || "https://capsuconnect.vercel.app"}${target}`, tag: `capsu-announcement-${updated.id}` });
        if (push.sent) delivery.pushSent = (delivery.pushSent || 0) + push.sent;
      }
    }
    return res.json({ success: true, message: "Announcement updated successfully.", announcement: await populateAuthor(db, updated), delivery });
  } catch (error) {
    console.error("UPDATE ANNOUNCEMENT ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update announcement." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid announcement ID." });
    const db = await getDb();
    const doc = await db.collection("announcements").findOne({ id });
    if (!doc) return res.status(404).json({ success: false, message: "Announcement not found." });
    if (!canManage(req, doc)) return res.status(403).json({ success: false, message: "You cannot delete this announcement." });
    await db.collection("announcements").deleteOne({ id });
    return res.json({ success: true, message: "Announcement deleted successfully." });
  } catch (error) {
    console.error("DELETE ANNOUNCEMENT ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to delete announcement." });
  }
});
module.exports = router;
