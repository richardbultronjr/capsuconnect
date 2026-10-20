"use strict";
const express = require("express");
const { getDb, withoutPassword, intId, regexEscape } = require("../database/mongo");
const { authenticateToken } = require("../middleware/auth");
const router = express.Router();
const { saveProfileImage } = require("./profile-image");
const clean = (v) => String(v ?? "").trim();
router.use(authenticateToken);
router.use((req, res, next) => {
  if (String(req.user?.role || "").toLowerCase() !== "student") return res.status(403).json({ success: false, message: "Student access required." });
  next();
});
async function currentUser(db, id) { return db.collection("users").findOne({ id: intId(id) }, { projection: { _id: 0, password: 0 } }); }
router.get("/me", async (req, res) => {
  try { const db = await getDb(); const user = await currentUser(db, req.user.id || req.user.userId); if (!user) return res.status(404).json({ success: false, message: "Student account not found." }); return res.json({ success: true, user }); }
  catch (e) { console.error("STUDENT ME ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load student account." }); }
});
router.get("/statistics", async (req, res) => {
  try {
    const db = await getDb();
    const id = Number(req.user.id);
    const [announcements, meetings, faculty, memberConversations] = await Promise.all([
      db.collection("announcements").countDocuments({ is_published: { $in: [1, true] } }),
      (async () => { const links = await db.collection("meeting_participants").find({ user_id: id }, { projection: { meeting_id: 1, _id: 0 } }).toArray(); return db.collection("meetings").countDocuments({ id: { $in: links.map(x => Number(x.meeting_id)) }, status: { $ne: "cancelled" } }); })(),
      db.collection("users").countDocuments({ role: "faculty", account_status: "active" }),
      (async () => { const links = await db.collection("conversation_participants").find({ user_id: id }, { projection: { conversation_id: 1, _id: 0 } }).toArray(); return db.collection("messages").countDocuments({ conversation_id: { $in: links.map(x => Number(x.conversation_id)) } }); })()
    ]);
    return res.json({ success: true, statistics: { announcements, meetings, faculty, messages: memberConversations } });
  } catch (e) { console.error("STUDENT STATISTICS ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load statistics." }); }
});
router.get("/students", async (req, res) => {
  try {
    const db = await getDb();
    const search = clean(req.query.search);
    if (!search) return res.json({ success: true, students: [] });
    const rx = new RegExp(regexEscape(search), "i");
    const numericId = /^\\d+$/.test(search) ? Number(search) : null;
    const query = {
      role: "student",
      account_status: "active",
      id: { $ne: Number(req.user.id) },
      $or: [
        { first_name: rx }, { last_name: rx }, { full_name: rx },
        { username: rx }, { email: rx }, { student_id: rx }
      ]
    };
    if (numericId !== null) query.$or.push({ id: numericId });
    const students = await db.collection("users")
      .find(query, { projection: { _id: 0, id: 1, student_id: 1, first_name: 1, last_name: 1, full_name: 1, username: 1, email: 1, course: 1, year_level: 1, section: 1, role: 1 } })
      .sort({ first_name: 1, last_name: 1 })
      .limit(50)
      .toArray();
    return res.json({ success: true, students });
  } catch (e) {
    console.error("STUDENT RECIPIENT SEARCH ERROR:", e);
    return res.status(500).json({ success: false, message: "Unable to search students." });
  }
});

router.get("/faculty", async (req, res) => {
  try {
    const db = await getDb(); const search = clean(req.query.search); const query = { role: "faculty", account_status: "active" };
    if (search) { const rx = new RegExp(regexEscape(search), "i"); query.$or = ["username", "email", "first_name", "last_name", "department", "campus", "course"].map(k => ({ [k]: rx })); }
    const faculty = await db.collection("users").find(query, { projection: { _id: 0, password: 0 } }).sort({ first_name: 1, last_name: 1 }).toArray();
    return res.json({ success: true, faculty });
  } catch (e) { console.error("STUDENT FACULTY ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load faculty directory." }); }
});
router.post("/profile/avatar", async (req, res) => saveProfileImage(req, res, ["student"]));
router.get("/profile", async (req, res) => {
  try { const db = await getDb(); const user = await currentUser(db, req.user.id); if (!user) return res.status(404).json({ success: false, message: "Student profile not found." }); return res.json({ success: true, user }); }
  catch (e) { console.error("STUDENT PROFILE ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load student profile." }); }
});
router.put("/profile", async (req, res) => {
  try {
    const first_name = clean(req.body?.first_name); const last_name = clean(req.body?.last_name);
    if (!first_name || !last_name) return res.status(400).json({ success: false, message: "First and last name are required." });
    const $set = { first_name, last_name, updated_at: new Date() };
    for (const key of ["campus", "department", "course", "year_level", "section", "address", "advisor", "avatar"]) if (req.body?.[key] !== undefined) $set[key] = clean(req.body[key]);
    const db = await getDb(); const result = await db.collection("users").updateOne({ id: Number(req.user.id), role: "student" }, { $set });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "Student profile not found." });
    return res.json({ success: true, message: "Profile updated successfully.", user: await currentUser(db, req.user.id) });
  } catch (e) { console.error("UPDATE STUDENT PROFILE ERROR:", e); return res.status(500).json({ success: false, message: "Unable to update profile." }); }
});
module.exports = router;
