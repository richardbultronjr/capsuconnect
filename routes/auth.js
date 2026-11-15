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
    const mustChangePassword = Boolean(user.must_change_password);
    const token = jwt.sign({ id: user.id, userId: user.id, username: user.username, email: user.email, role,
      auth_version: Number(user.auth_version || 0), ...(mustChangePassword ? { purpose: "password_change" } : {})
    }, process.env.JWT_SECRET, { expiresIn: mustChangePassword ? "15m" : "8h" });
    await db.collection("users").updateOne({ id: user.id }, { $set: { is_online: 1, last_seen: new Date(), updated_at: new Date() } });
    safeUser.is_online = 1;
    return res.json({ success: true, message: mustChangePassword ? "Change your temporary password to continue." : "Login successful.", token, user: safeUser, passwordChangeRequired: mustChangePassword });
  } catch (error) {
    console.error("POST /api/auth/login ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to login." });
  }
});

router.post("/change-initial-password", async (req, res) => {
  try {
    const bearer = String(req.headers.authorization || "");
    if (!bearer.startsWith("Bearer ") || !process.env.JWT_SECRET) return res.status(401).json({ success: false, message: "Sign in again to change your password." });
    const claim = jwt.verify(bearer.slice(7).trim(), process.env.JWT_SECRET);
    if (claim.purpose !== "password_change") return res.status(403).json({ success: false, message: "This action requires a temporary password-change session." });
    const password = String(req.body?.new_password || "");
    const confirmation = String(req.body?.confirm_password || "");
    if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return res.status(400).json({ success: false, message: "Choose at least 12 characters with upper/lowercase letters and a number." });
    }
    if (password !== confirmation) return res.status(400).json({ success: false, message: "Passwords do not match." });
    const db = await getDb();
    const id = intId(claim.id || claim.userId);
    const user = await db.collection("users").findOne({ id, account_status: "active" });
    if (!user || !user.must_change_password || Number(user.auth_version || 0) !== Number(claim.auth_version || 0) || String(user.role) !== claim.role) {
      return res.status(401).json({ success: false, message: "Your password-change session is no longer valid. Sign in again." });
    }
    if (await bcrypt.compare(password, user.password)) return res.status(400).json({ success: false, message: "Your new password must differ from your temporary password." });
    const nextVersion = Number(user.auth_version || 0) + 1;
    const result = await db.collection("users").updateOne(
      { id, account_status: "active", must_change_password: true, auth_version: user.auth_version ?? { $exists: false } },
      { $set: { password: await bcrypt.hash(password, 12), must_change_password: false, auth_version: nextVersion, updated_at: new Date() } }
    );
    if (!result.modifiedCount) return res.status(409).json({ success: false, message: "Your password was already updated. Sign in again." });
    const token = jwt.sign({ id: user.id, userId: user.id, username: user.username, email: user.email, role: claim.role, auth_version: nextVersion }, process.env.JWT_SECRET, { expiresIn: "8h" });
    return res.json({ success: true, message: "Your password has been changed.", token, user: { ...withoutPassword(user), must_change_password: false, auth_version: nextVersion } });
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") return res.status(401).json({ success: false, message: "Your password-change session expired. Sign in again." });
    console.error("POST /api/auth/change-initial-password ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update the password." });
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
