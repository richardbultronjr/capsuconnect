"use strict";
const express = require("express");
const { getDb, withoutPassword, userDisplayName, intId, regexEscape } = require("../database/mongo");
const { authenticateToken, requireFaculty } = require("../middleware/auth");
const router = express.Router();
const { saveProfileImage } = require("./profile-image");
const clean = (v) => String(v ?? "").trim();
router.use(authenticateToken, requireFaculty);
async function currentUser(db, id) { return db.collection("users").findOne({ id: intId(id) }, { projection: { _id: 0, password: 0 } }); }
router.get("/me", async (req, res) => {
  try { const db = await getDb(); const user = await currentUser(db, req.user.id); if (!user) return res.status(404).json({ success: false, message: "Faculty account not found." }); return res.json({ success: true, user }); }
  catch (e) { console.error("FACULTY ME ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load faculty account." }); }
});
router.get("/statistics", async (req, res) => {
  try {
    const db = await getDb();
    const [announcements, meetings, students, messages] = await Promise.all([
      db.collection("announcements").countDocuments({}),
      db.collection("meetings").countDocuments({ status: { $ne: "cancelled" } }),
      db.collection("users").countDocuments({ role: "student", account_status: "active" }),
      db.collection("messages").countDocuments({ sender_id: Number(req.user.id) })
    ]);
    return res.json({ success: true, statistics: { announcements, meetings, students, messages } });
  } catch (e) { console.error("FACULTY STATISTICS ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load faculty statistics." }); }
});
router.get("/announcements", async (req, res) => {
  try {
    const db = await getDb();
    const docs = await db.collection("announcements").find({ is_published: { $in: [1, true] } }, { projection: { _id: 0 } }).sort({ created_at: -1 }).toArray();
    const announcements = await Promise.all(docs.map(async a => {
      const author = await db.collection("users").findOne({ id: Number(a.author_id) }, { projection: { password: 0, _id: 0 } });
      return { ...a, author: author ? userDisplayName(author) : "CAPSU" };
    }));
    return res.json({ success: true, announcements });
  } catch (e) { console.error("FACULTY ANNOUNCEMENTS ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load announcements." }); }
});
router.get("/students", async (req, res) => {
  try {
    const db = await getDb(); const search = clean(req.query.search);
    const query = { role: "student", account_status: "active" };
    if (search) { const rx = new RegExp(regexEscape(search), "i"); query.$or = ["username", "email", "first_name", "last_name", "student_id", "course", "department", "section"].map(k => ({ [k]: rx })); }
    const students = await db.collection("users").find(query, { projection: { _id: 0, password: 0 } }).sort({ first_name: 1, last_name: 1 }).toArray();
    return res.json({ success: true, students });
  } catch (e) { console.error("FACULTY STUDENTS ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load students." }); }
});
router.post("/profile/avatar", async (req, res) => saveProfileImage(req, res, ["faculty", "admin"]));
router.get("/profile", async (req, res) => {
  try { const db = await getDb(); const user = await currentUser(db, req.user.id); if (!user) return res.status(404).json({ success: false, message: "Faculty profile not found." }); return res.json({ success: true, user }); }
  catch (e) { console.error("FACULTY PROFILE ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load faculty profile." }); }
});
router.put("/profile", async (req, res) => {
  try {
    const first_name = clean(req.body?.first_name); const last_name = clean(req.body?.last_name);
    if (!first_name) return res.status(400).json({ success: false, message: "First name is required." });
    if (!last_name) return res.status(400).json({ success: false, message: "Last name is required." });
    const $set = { first_name, last_name, updated_at: new Date() };
    for (const key of ["campus", "department", "course", "year_level", "section", "avatar", "address"]) if (req.body?.[key] !== undefined) $set[key] = clean(req.body[key]);
    const db = await getDb();
    const result = await db.collection("users").updateOne({ id: Number(req.user.id), role: { $in: ["faculty", "admin"] } }, { $set });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "Faculty profile not found." });
    const user = await currentUser(db, req.user.id);
    return res.json({ success: true, message: "Profile updated successfully.", user });
  } catch (e) { console.error("UPDATE FACULTY PROFILE ERROR:", e); return res.status(500).json({ success: false, message: "Unable to update faculty profile." }); }
});
router.get("/courses", async (req, res) => {
  try {
    const db = await getDb();
    const docs = await db.collection("users").find({ role: "student", course: { $type: "string", $ne: "" } }, { projection: { course: 1, _id: 0 } }).toArray();
    const courses = [...new Set(docs.map(x => clean(x.course)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    return res.json({ success: true, courses });
  } catch (e) { console.error("FACULTY COURSES ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load courses." }); }
});
module.exports = router;
