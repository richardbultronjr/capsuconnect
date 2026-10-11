"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getDb, withoutPassword, intId } = require("../database/mongo");
const router = express.Router();
const clean = (v) => String(v ?? "").trim();

router.post("/login", async (req, res) => {
  try {
    const identifier = clean(req.body?.username || req.body?.email).toLowerCase();
    const password = String(req.body?.password ?? "");
    if (!identifier || !password) return res.status(400).json({ success: false, message: "Username/email and password are required." });
    if (!process.env.JWT_SECRET) return res.status(500).json({ success: false, message: "Server authentication configuration is missing." });

    const db = await getDb();
    const user = await db.collection("users").findOne({ $or: [ { username: { $regex: `^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } }, { email: identifier } ] });
    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: "Invalid username or password." });
    }
    const status = String(user.account_status || "active").toLowerCase();
    if (status !== "active") {
      const messages = {
        pending: "Your account is waiting for administrator approval.",
        rejected: "Your account registration was rejected.",
        suspended: "Your account has been suspended.",
        archived: "Your account has been archived."
      };
      return res.status(403).json({ success: false, message: messages[status] || "Your account is not active.", account_status: status, user: { id: user.id, email: user.email, role: user.role, account_status: status } });
    }
    const role = String(user.role || "").toLowerCase();
    if ((req.body?.login_type === "user" || req.body?.loginType === "user") && role === "admin") {
      return res.status(403).json({ success: false, message: "Administrators must use the Administrator Login." });
    }
    if (! ["admin", "staff", "faculty", "student", "interviewer", "applicant"].includes(role)) {
      return res.status(403).json({ success: false, message: "This account type is not allowed to log in." });
    }
    const safeUser = withoutPassword(user);
    const token = jwt.sign({ id: user.id, userId: user.id, username: user.username, email: user.email, role }, process.env.JWT_SECRET, { expiresIn: "8h" });
    await db.collection("users").updateOne({ id: user.id }, { $set: { is_online: 1, last_seen: new Date(), updated_at: new Date() } });
    safeUser.is_online = 1;
    return res.json({ success: true, message: "Login successful.", token, user: safeUser });
  } catch (error) {
    console.error("POST /api/auth/login ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to login." });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const db = await getDb();
    const userId = intId(req.body?.user_id || req.body?.userId);
    if (userId) await db.collection("users").updateOne({ id: userId }, { $set: { is_online: 0, last_seen: new Date(), updated_at: new Date() } });
    return res.json({ success: true, message: "Logged out successfully." });
  } catch (error) {
    console.error("POST /api/auth/logout ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to logout." });
  }
});

module.exports = router;
