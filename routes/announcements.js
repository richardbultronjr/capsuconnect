"use strict";
const express = require("express");
const { getDb, nextId, intId, userDisplayName, regexEscape } = require("../database/mongo");
const { sendAnnouncementNotifications } = require("../services/announcement-notifications");
const { normalizeAudience, normalizeCourse, normalizeYear, normalizeSection, allCourses, canViewAnnouncement, isAnnouncementRecipient } = require("../services/announcement-audience");
const { getActiveCourses } = require("../services/course-catalog");
const { enqueueAnnouncementEmails, processAnnouncementEmailQueue, announcementEmailStats } = require("../services/announcement-email-delivery");
const { sendPushToUser } = require("../services/push-notifications");
const { authenticateToken } = require("../middleware/auth");
const router = express.Router();
router.use(authenticateToken);
const clean = (v) => String(v ?? "").trim();
const roleOf = (req) => String(req.user?.role || "").toLowerCase();
const canManage = (req, doc) => roleOf(req) === "admin" || (roleOf(req) === "faculty" && Number(doc?.author_id) === Number(req.user.id));

async function canReceiveAnnouncement(db, user, doc) {
  return canViewAnnouncement(user, doc);
}

async function validateRecipientSelection(db, audience, targetCourse, participantIds, targetYear = "", targetSection = "") {
  if (audience === "students") {
    if (normalizeYear(targetYear) === "INVALID") return "Choose a valid student year (1st–4th).";
    const section = normalizeSection(targetSection);
    if (section && (!/^[A-Z0-9][A-Z0-9 _-]{0,29}$/.test(section) || !normalizeYear(targetYear)))
      return "Choose a year before choosing a valid section.";
  }
  if (audience === "students" && !allCourses(targetCourse)) {
    const courses = await getActiveCourses(db);
    if (!courses.some(course => normalizeCourse(course.code) === normalizeCourse(targetCourse))) {
      return "Choose an active student course from the list.";
    }
  }
  if (audience === "selected") {
    if (!participantIds.length) return "Select at least one participant.";
    const activeCount = await db.collection("users").countDocuments({
      id: { $in: participantIds }, account_status: "active",
      role: { $in: ["student", "faculty", "staff", "admin"] }
    });
    if (activeCount !== participantIds.length) return "One or more selected accounts are no longer active. Refresh the recipient list.";
  }
  return null;
}

async function findActiveRecipients(db, announcement) {
  const activeUsers = await db.collection("users").find(
    { account_status: "active", role: { $in: ["student", "faculty", "staff", "admin"] } },
    { projection: { _id: 0, id: 1, role: 1, email: 1, phone: 1, phone_number: 1,
      mobile: 1, mobile_number: 1, contact_number: 1, course: 1, year_level: 1, section: 1 } }
  ).toArray();
  return activeUsers.filter(user => isAnnouncementRecipient(user, announcement));
}

async function queuePublishedAnnouncement(db, announcement, req) {
  const recipients = await findActiveRecipients(db, announcement);
  const delivery = await enqueueAnnouncementEmails(db, recipients, announcement);
  await db.collection("announcements").updateOne({ id: announcement.id, email_queue_state: "pending" },
    { $set: { email_queue_state: "queued", email_recipient_count: recipients.length, email_queued_at: new Date() } });
  const io = req.app.get("io");
  if (io) for (const recipient of recipients) {
    io.to(`user:${Number(recipient.id)}`).emit("notification:changed", { type: "announcement", announcementId: announcement.id });
  }
  // Push and optional SMS are separate from the durable email queue and never
  // delay the HTTP response or cause duplicate announcement creation.
  setImmediate(async () => {
    try {
      const sms = await sendAnnouncementNotifications(recipients, announcement, { email: false });
      if (sms.smsSent) console.log(`[CAPSU announcement] ${sms.smsSent} SMS queued for ${announcement.id}`);
    } catch (error) { console.warn("Announcement SMS error:", error.message); }
    for (const recipient of recipients) {
      try {
        const role = String(recipient.role || "student").toLowerCase();
        const target = role === "faculty" ? "/faculty/faculty.html" :
          role === "admin" || role === "staff" ? "/admin/admin.html" : "/student/student.html";
        await sendPushToUser(db, recipient.id, {
          title: `CAPSU Announcement: ${announcement.title}`,
          body: String(announcement.content || "").slice(0, 180),
          url: `${clean(process.env.APP_URL) || "https://capsuconnect.vercel.app"}${target}`,
          tag: `capsu-announcement-${announcement.id}`
        });
      } catch (error) { console.warn("Announcement push error:", error.message); }
    }
  });
  setImmediate(() => { void processAnnouncementEmailQueue(db); });
  return delivery;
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

// Populate cascading course → year → section options from real active student accounts.
router.get("/student-groups", async (req, res) => {
  try {
    if (!["admin", "faculty"].includes(roleOf(req))) return res.status(403).json({ success: false, message: "Not authorized." });
    const course = clean(req.query.course || "__ALL_COURSES__");
    const year = normalizeYear(req.query.year || "__ALL_YEARS__");
    if (year === "INVALID") return res.status(400).json({ success: false, message: "Invalid year." });
    const db = await getDb();
    const students = await db.collection("users").find({ account_status: "active", role: "student" },
      { projection: { _id: 0, course: 1, year_level: 1, section: 1 } }).toArray();
    const filtered = students.filter(u => (allCourses(course) || normalizeCourse(u.course) === normalizeCourse(course)) &&
      (!year || normalizeYear(u.year_level) === year));
    const sections = [...new Set(filtered.map(u => normalizeSection(u.section)).filter(Boolean))].sort();
    return res.json({ success: true, sections, matchingStudents: filtered.length });
  } catch (error) { console.error("STUDENT GROUPS ERROR:", error); return res.status(500).json({ success: false, message: "Unable to load student groups." }); }
});

router.get("/:id/email-delivery", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid announcement ID." });
    const db = await getDb();
    const announcement = await db.collection("announcements").findOne({ id });
    if (!announcement) return res.status(404).json({ success: false, message: "Announcement not found." });
    if (!canManage(req, announcement)) return res.status(403).json({ success: false, message: "Only the author or administrator can see email delivery status." });
    const stats = await announcementEmailStats(db, id);
    return res.json({ success: true, delivery: stats, email_queue_state: announcement.email_queue_state || null,
      email_recipient_count: announcement.email_recipient_count || 0 });
  } catch (error) {
    console.error("ANNOUNCEMENT DELIVERY STATUS ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load email delivery status." });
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
    const target_year = clean(req.body?.target_year || "__ALL_YEARS__");
    const target_section = clean(req.body?.target_section || "__ALL_SECTIONS__");
    const participant_ids = Array.isArray(req.body?.participant_ids)
      ? [...new Set(req.body.participant_ids.map(Number).filter(id => Number.isSafeInteger(id) && id > 0))]
      : [];
    const is_published = req.body?.is_published === undefined ? 1 : (req.body.is_published === true || Number(req.body.is_published) === 1 ? 1 : 0);
    if (!audience) return res.status(400).json({ success: false, message: "Choose a valid announcement audience." });
    if (audience === "selected" && !participant_ids.length) return res.status(400).json({ success: false, message: "Select at least one participant." });
    if (!title) return res.status(400).json({ success: false, message: "Announcement title is required." });
    if (title.length > 255) return res.status(400).json({ success: false, message: "Announcement title must not exceed 255 characters." });
    if (!content) return res.status(400).json({ success: false, message: "Announcement content is required." });
    if (content.length > 5000) return res.status(400).json({ success: false, message: "Announcement content must not exceed 5000 characters." });
    const db = await getDb();
    const selectionError = await validateRecipientSelection(db, audience, target_course, participant_ids, target_year, target_section);
    if (selectionError) return res.status(400).json({ success: false, message: selectionError });
    const now = new Date();
    const doc = {
      id: await nextId("announcements"), title, content, author_id: Number(req.user.id),
      priority, is_published, audience,
      target_course: audience === "students" ? target_course : null,
      target_year: audience === "students" ? target_year : null,
      target_section: audience === "students" ? target_section : null,
      participant_ids: audience === "selected" ? participant_ids : [],
      created_at: now, updated_at: now, email_queue_state: is_published ? "pending" : null
    };
    for (const key of ["category", "attachment_url", "image_url", "expires_at"]) if (req.body?.[key] !== undefined) doc[key] = req.body[key];
    await db.collection("announcements").insertOne(doc);
    let delivery = null;
    if (is_published) {
      try { delivery = await queuePublishedAnnouncement(db, doc, req); }
      catch (error) {
        console.error("ANNOUNCEMENT EMAIL QUEUE ERROR:", error);
        delivery = { emailQueued: 0, emailStatus: "pending_retry", message: "Announcement published; email queue will retry." };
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
    const allowed = ["title", "content", "priority", "is_published", "category", "audience", "target_course", "target_year", "target_section", "participant_ids", "attachment_url", "image_url", "expires_at"];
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
    if (set.content !== undefined && clean(set.content).length > 5000) return res.status(400).json({ success: false, message: "Announcement content must not exceed 5000 characters." });
    if (set.audience !== undefined || set.target_course !== undefined || set.target_year !== undefined || set.target_section !== undefined || set.participant_ids !== undefined) {
      const selectionError = await validateRecipientSelection(db, set.audience || current.audience || "all",
        set.target_course === undefined ? current.target_course : set.target_course,
        set.participant_ids === undefined ? (current.participant_ids || []) : set.participant_ids,
        set.target_year === undefined ? current.target_year : set.target_year,
        set.target_section === undefined ? current.target_section : set.target_section);
      if (selectionError) return res.status(400).json({ success: false, message: selectionError });
    }
    if (Number(set.is_published) === 1 && !current.is_published) set.email_queue_state = "pending";
    await db.collection("announcements").updateOne({ id }, { $set: set });
    const updated = await db.collection("announcements").findOne({ id }, { projection: { _id: 0 } });
    let delivery = null;
    if (Number(set.is_published) === 1 && !current.is_published) {
      try { delivery = await queuePublishedAnnouncement(db, updated, req); }
      catch (error) {
        console.error("ANNOUNCEMENT EMAIL QUEUE ERROR:", error);
        delivery = { emailQueued: 0, emailStatus: "pending_retry", message: "Announcement published; email queue will retry." };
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
