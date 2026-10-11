"use strict";
const express = require("express");
const bcrypt = require("bcryptjs");
const { getDb, nextId } = require("../database/mongo");
const router = express.Router();
const clean = (v) => String(v ?? "").trim();
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

router.post("/check-email", async (req, res) => {
  try {
    const email = clean(req.body?.email).toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: "Email address is required." });
    if (!validEmail(email)) return res.status(400).json({ success: false, message: "Invalid email address." });
    const db = await getDb();
    const user = await db.collection("users").findOne({ email });
    if (user && user.account_status !== "rejected") {
      const message = user.account_status === "pending" ? "This email already has a registration waiting for administrator approval." : user.account_status === "suspended" ? "This account has been suspended." : user.account_status === "archived" ? "This account has been archived." : "An account with this email already exists.";
      return res.status(409).json({ success: false, message });
    }
    return res.json({ success: true, available: true, message: "Email is available." });
  } catch (error) {
    console.error("POST /api/registration/check-email ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to check email address." });
  }
});

router.post("/register", async (req, res) => {
  try {
    const b = req.body || {};
    const email = clean(b.email).toLowerCase();
    const first_name = clean(b.first_name || b.firstName);
    const last_name = clean(b.last_name || b.lastName);
    const student_id = clean(b.student_id || b.studentId);
    const course = clean(b.course);
    const year_level = clean(b.year_level || b.yearLevel);
    const section = clean(b.section);
    const password = String(b.password || "");
    if (!email || !first_name || !last_name || !student_id || !course || !year_level || !section || !password) return res.status(400).json({ success: false, message: "Please complete all required fields." });
    if (!validEmail(email)) return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });
    const db = await getDb();
    const exists = await db.collection("users").findOne({ $or: [{ email }, { student_id }] });
    if (exists && exists.account_status !== "rejected") return res.status(409).json({ success: false, message: "An account using this email or student ID already exists." });
    const base = clean(b.username) || email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
    let username = base || `student${Date.now()}`;
    let suffix = 1;
    while (await db.collection("users").findOne({ username: { $regex: `^${username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }, ...(exists ? { id: { $ne: exists.id } } : {}) })) username = `${base}${suffix++}`;
    const now = new Date();
    const doc = {
      id: await nextId("users"), username, email, password: await bcrypt.hash(password, 12),
      first_name, last_name, role: "student", campus: clean(b.campus), department: clean(b.department), course,
      year_level, section, student_id, address: clean(b.address), advisor: clean(b.advisor), birth_date: b.birth_date || null,
      age: Number(b.age) || null, account_status: "pending", email_verified: 0, avatar: null, is_online: 0,
      last_seen: null, created_at: now, updated_at: now
    };
    if (exists?.account_status === "rejected") await db.collection("users").replaceOne({ id: exists.id }, doc);
    else await db.collection("users").insertOne(doc);
    return res.status(201).json({ success: true, message: "Registration submitted. Please wait for administrator approval.", user: { id: doc.id, username, email, role: doc.role, account_status: doc.account_status } });
  } catch (error) {
    console.error("POST /api/registration/register ERROR:", error);
    if (error.code === 11000) return res.status(409).json({ success: false, message: "An account with these details already exists." });
    return res.status(500).json({ success: false, message: "Unable to register account." });
  }
});
module.exports = router;
