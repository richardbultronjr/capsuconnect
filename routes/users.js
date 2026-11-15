"use strict";
const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { getDb, nextId, intId, withoutPassword, regexEscape } = require("../database/mongo");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { decodeImageDataUrl, saveImageRecord, getAttachmentStatus, readAttachment } = require("../services/registration-images");
const router = express.Router();
const ALLOWED_ROLES = ["student", "faculty", "admin"];
const ALLOWED_STATUSES = ["pending", "active", "rejected", "suspended", "archived"];
const clean = (v) => String(v ?? "").trim();
router.use(authenticateToken, requireAdmin);

router.get("/", async (req, res) => {
  try {
    const db = await getDb();
    const { search = "", role = "", status = "" } = req.query;
    const query = {};
    if (role) {
      if (!ALLOWED_ROLES.includes(clean(role).toLowerCase())) return res.status(400).json({ success: false, message: "Invalid role filter." });
      query.role = clean(role).toLowerCase();
    }
    if (status) {
      if (!ALLOWED_STATUSES.includes(clean(status).toLowerCase())) return res.status(400).json({ success: false, message: "Invalid account status filter." });
      query.account_status = clean(status).toLowerCase();
    }
    if (clean(search)) {
      const rx = new RegExp(regexEscape(clean(search)), "i");
      query.$or = ["username", "email", "first_name", "last_name", "student_id", "course", "department"].map(key => ({ [key]: rx }));
    }
    const users = await db.collection("users").find(query, { projection: { password: 0, _id: 0 } }).sort({ created_at: -1 }).toArray();
    return res.json({ success: true, users });
  } catch (error) {
    console.error("GET /api/users ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load users." });
  }
});

// Private image URLs are stable, but bytes are read from MongoDB at request time.
// All routes here are protected by authenticateToken + requireAdmin above.
async function sendProtectedImage(req, res, kind) {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid account ID." });
    const db = await getDb();
    const account = await db.collection("users").findOne({ id },
      { projection: { student_id: 1, school_id_photos: 1, role: 1 } });
    if (!account) return res.status(404).json({ success: false, message: "Account not found." });
    const photo = await readAttachment(db, id, kind, account);
    if (!photo) return res.status(404).json({ success: false, message: "Attachment not uploaded or unavailable." });
    res.set({ "Cache-Control": "private, no-store", "Content-Type": photo.mime_type,
      "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "cross-origin" });
    return res.send(photo.bytes);
  } catch (error) {
    console.error("ADMIN IMAGE READ ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load attachment." });
  }
}

router.get("/:id/school-id/:side", (req, res) => {
  const side = String(req.params.side || "").toLowerCase();
  if (!["front", "back"].includes(side)) return res.sendStatus(400);
  return sendProtectedImage(req, res, side);
});
router.get("/:id/registration-photo", (req, res) => sendProtectedImage(req, res, "portrait"));

// Check which photos really exist before requesting them (prevents noisy 404s
// for accounts created before private MongoDB image storage was introduced).
router.get("/:id/attachments", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid account ID." });
    const db = await getDb();
    const account = await db.collection("users").findOne({ id },
      { projection: { id: 1, role: 1, student_id: 1, school_id_photos: 1 } });
    if (!account) return res.status(404).json({ success: false, message: "Account not found." });
    return res.json({ success: true, user_id: id, attachments: await getAttachmentStatus(db, id, account) });
  } catch (error) {
    console.error("ADMIN ATTACHMENT STATUS ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to check attachments." });
  }
});

// Admin may restore a missing attachment from a copy supplied by the applicant.
// Images are never placed in /public/assets; only the protected URL is saved.
router.post("/:id/attachments/:kind", async (req, res) => {
  try {
    const id = intId(req.params.id);
    const kind = String(req.params.kind || "").toLowerCase();
    if (!id || !["portrait", "front", "back"].includes(kind))
      return res.status(400).json({ success: false, message: "Invalid account or attachment type." });
    const db = await getDb();
    const account = await db.collection("users").findOne({ id }, { projection: { id: 1, role: 1 } });
    if (!account) return res.status(404).json({ success: false, message: "Account not found." });
    if (kind !== "portrait" && account.role !== "student")
      return res.status(400).json({ success: false, message: "School ID attachments are for student accounts." });
    let decoded;
    try { decoded = decodeImageDataUrl(req.body?.image, kind); }
    catch (error) { return res.status(400).json({ success: false, message: error.message }); }
    const attachment = await saveImageRecord(db, id, kind, decoded);
    const $set = { [`registration_attachments.${kind}`]: attachment, updated_at: new Date() };
    if (kind === "portrait") $set.avatar = `/assets/${id}/profile.jpg?v=${Date.now()}`;
    else $set[`school_id_photos.${kind}`] = { protected: true, storage: "mongodb", url: attachment.url, uploaded_at: attachment.uploaded_at };
    await db.collection("users").updateOne({ id }, { $set });
    return res.json({ success: true, message: "Attachment securely saved in MongoDB.", attachment });
  } catch (error) {
    console.error("ADMIN ATTACHMENT UPLOAD ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to save attachment." });
  }
});

router.get("/statistics", async (req, res) => {
  try {
    const db = await getDb();
    const users = db.collection("users");
    const [total_users, active_accounts, pending_accounts, suspended_accounts, rejected_accounts, students, faculty, administrators] = await Promise.all([
      users.countDocuments({}), users.countDocuments({ account_status: "active" }), users.countDocuments({ account_status: "pending" }),
      users.countDocuments({ account_status: "suspended" }), users.countDocuments({ account_status: "rejected" }), users.countDocuments({ role: "student" }),
      users.countDocuments({ role: "faculty" }), users.countDocuments({ role: "admin" })
    ]);
    return res.json({ success: true, statistics: { total_users, active_accounts, pending_accounts, suspended_accounts, rejected_accounts, students, faculty, administrators } });
  } catch (error) {
    console.error("GET /api/users/statistics ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load statistics." });
  }
});

router.get("/pending-students", async (req, res) => {
  try {
    const db = await getDb();
    const students = await db.collection("users").find({ role: "student", account_status: "pending" }, { projection: { password: 0, _id: 0 } }).sort({ created_at: -1 }).toArray();
    return res.json({ success: true, students });
  } catch (error) {
    console.error("GET pending students ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load pending students." });
  }
});

router.post("/", async (req, res) => {
  try {
    const b = req.body || {};
    const username = clean(b.username);
    const email = clean(b.email).toLowerCase();
    const password = String(b.password || "");
    const first_name = clean(b.first_name || b.firstName);
    const last_name = clean(b.last_name || b.lastName);
    const role = clean(b.role || "student").toLowerCase();
    const account_status = clean(b.account_status || b.status || "active").toLowerCase();
    if (!username || !email || !password || !first_name || !last_name) return res.status(400).json({ success: false, message: "Username, email, password, first name and last name are required." });
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: "Invalid email address." });
    if (!ALLOWED_ROLES.includes(role)) return res.status(400).json({ success: false, message: "Invalid user role. Allowed roles: student, faculty, admin." });
    if (!ALLOWED_STATUSES.includes(account_status)) return res.status(400).json({ success: false, message: "Invalid account status." });
    const db = await getDb();
    const dup = await db.collection("users").findOne({ $or: [{ username: { $regex: `^${regexEscape(username)}$`, $options: "i" } }, { email }] });
    if (dup) return res.status(409).json({ success: false, message: dup.email === email ? "Email already exists." : "Username already exists." });
    const now = new Date();
    const doc = {
      id: await nextId("users"), username, email, password: await bcrypt.hash(password, 12), first_name, last_name, role,
      campus: clean(b.campus), department: clean(b.department), course: clean(b.course), year_level: clean(b.year_level), section: clean(b.section),
      student_id: clean(b.student_id), age: Number(b.age) || null, birth_date: b.birth_date || null, address: clean(b.address), advisor: clean(b.advisor),
      account_status, email_verified: Number(b.email_verified) || 0, avatar: b.avatar || null, must_change_password: true, auth_version: 0, is_online: 0, last_seen: null, created_at: now, updated_at: now
    };
    await db.collection("users").insertOne(doc);
    return res.status(201).json({ success: true, message: "User created successfully.", user: withoutPassword(doc) });
  } catch (error) {
    console.error("POST /api/users ERROR:", error);
    if (error.code === 11000) return res.status(409).json({ success: false, message: "Username or email already exists." });
    return res.status(500).json({ success: false, message: "Unable to create user." });
  }
});

router.put("/:id/approve", async (req, res) => updateStatus(req, res, "active"));
router.put("/:id/reject", async (req, res) => updateStatus(req, res, "rejected"));
async function updateStatus(req, res, status) {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid user ID." });
    const db = await getDb();
    const result = await db.collection("users").updateOne({ id }, { $set: { account_status: status, updated_at: new Date() } });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "User not found." });
    if (status === "rejected") {
      // Do not retain rejected applicants' private ID and portrait photos.
      await Promise.all([
        db.collection("school_id_images").deleteMany({ user_id: id }),
        db.collection("profile_images").deleteMany({ user_id: id })
      ]);
    }
    return res.json({ success: true, message: status === "active" ? "User approved successfully." : "User rejected successfully.", account_status: status });
  } catch (error) {
    console.error("UPDATE USER STATUS ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update user status." });
  }
}

router.get("/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid user ID." });
    const db = await getDb();
    const user = await db.collection("users").findOne({ id }, { projection: { password: 0, _id: 0 } });
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    return res.json({ success: true, user });
  } catch (error) {
    console.error("GET USER ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load user." });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid user ID." });
    const allowed = ["username", "email", "first_name", "last_name", "campus", "department", "course", "year_level", "section", "student_id", "age", "birth_date", "address", "advisor", "account_status", "email_verified", "avatar"];
    const $set = { updated_at: new Date() };
    for (const key of allowed) if (req.body?.[key] !== undefined) $set[key] = key === "email" ? clean(req.body[key]).toLowerCase() : req.body[key];
    if ($set.account_status && !ALLOWED_STATUSES.includes(String($set.account_status).toLowerCase())) return res.status(400).json({ success: false, message: "Invalid account status." });
    const db = await getDb();
    const result = await db.collection("users").updateOne({ id }, { $set });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "User not found." });
    const user = await db.collection("users").findOne({ id }, { projection: { password: 0, _id: 0 } });
    return res.json({ success: true, message: "User updated successfully.", user });
  } catch (error) {
    console.error("UPDATE USER ERROR:", error);
    if (error.code === 11000) return res.status(409).json({ success: false, message: "Username or email already exists." });
    return res.status(500).json({ success: false, message: "Unable to update user." });
  }
});

router.put("/:id/role", async (req, res) => {
  try {
    const id = intId(req.params.id);
    const role = clean(req.body?.role).toLowerCase();
    if (!id) return res.status(400).json({ success: false, message: "Invalid user ID." });
    if (!ALLOWED_ROLES.includes(role)) return res.status(400).json({ success: false, message: "Invalid role. Allowed roles: student, faculty, admin." });
    if (Number(req.user?.id) === id) return res.status(400).json({ success: false, message: "You cannot change your own role." });
    const db = await getDb();
    const target = await db.collection("users").findOne({ id }, { projection: { role: 1, _id: 0 } });
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target.role === "admin" && role !== "admin") {
      const adminCount = await db.collection("users").countDocuments({ role: "admin" });
      if (adminCount <= 1) return res.status(400).json({ success: false, message: "You cannot remove the last administrator." });
    }
    const result = await db.collection("users").updateOne({ id }, { $set: { role, updated_at: new Date() } });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "User not found." });
    return res.json({ success: true, message: "User role updated successfully.", role });
  } catch (error) {
    console.error("UPDATE USER ROLE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update user role." });
  }
});

router.put("/:id/status", async (req, res) => {
  const status = clean(req.body?.account_status || req.body?.status).toLowerCase();
  if (!ALLOWED_STATUSES.includes(status)) return res.status(400).json({ success: false, message: "Invalid account status." });
  return updateStatus(req, res, status);
});

router.put("/:id/password", async (req, res) => {
  try {
    const id = intId(req.params.id);
    const password = String(req.body?.password || req.body?.new_password || "");
    if (!id) return res.status(400).json({ success: false, message: "Invalid user ID." });
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });
    const db = await getDb();
    const result = await db.collection("users").updateOne({ id }, { $set: { password: await bcrypt.hash(password, 12), must_change_password: true, updated_at: new Date() }, $inc: { auth_version: 1 } });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "User not found." });
    return res.json({ success: true, message: "Temporary password saved. The user must change it at next login; existing sessions were invalidated." });
  } catch (error) {
    console.error("UPDATE USER PASSWORD ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update password." });
  }
});

// A unique, single-use temporary password is displayed once to the administrator.
// Never reuse a predictable school-wide password such as Pass.1234.
router.post("/:id/reset-password", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid account ID." });
    const db = await getDb();
    const user = await db.collection("users").findOne({ id }, { projection: { id: 1, role: 1, account_status: 1 } });
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    if (id === Number(req.user.id)) return res.status(403).json({ success: false, message: "You cannot reset your own administrator password here." });
    const temporary_password = crypto.randomBytes(18).toString("base64url") + "A1!";
    await db.collection("users").updateOne({ id }, { $set: { password: await bcrypt.hash(temporary_password, 12), must_change_password: true, updated_at: new Date() }, $inc: { auth_version: 1 } });
    res.set("Cache-Control", "no-store");
    return res.json({ success: true, message: "Temporary password generated. Copy it now; it will not be shown again.", temporary_password });
  } catch (error) {
    console.error("ADMIN PASSWORD RESET ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to reset password." });
  }
});

module.exports = router;
