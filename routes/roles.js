"use strict";
const express = require("express");
const { getDb } = require("../database/mongo");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const router = express.Router();
router.use(authenticateToken, requireAdmin);

const DEFAULT_ROLE_PERMISSIONS = {
  admin: {
    manage_users: true, approve_registrations: true, manage_roles: true,
    manage_meetings: true, publish_announcements: true, manage_guest_access: true,
    manage_email_lists: true
  },
  faculty: {
    create_meetings: true, manage_own_meetings: true,
    communicate_with_students: true, publish_announcements: true
  },
  student: {
    join_meetings: true, view_announcements: true, manage_personal_account: true
  }
};

// Permissions are stored in MongoDB in the role_permissions collection.
router.get("/permissions", async (req, res) => {
  try {
    const db = await getDb();
    const saved = await db.collection("role_permissions").find({}).toArray();
    const permissions = JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS));
    for (const row of saved) {
      if (permissions[row.role] && row.permissions && typeof row.permissions === "object") {
        permissions[row.role] = { ...permissions[row.role], ...row.permissions };
      }
    }
    return res.json({ success: true, permissions });
  } catch (error) {
    console.error("GET ROLE PERMISSIONS ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load role permissions." });
  }
});

router.put("/permissions/:role", async (req, res) => {
  try {
    const role = String(req.params.role || "").trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_ROLE_PERMISSIONS, role)) {
      return res.status(400).json({ success: false, message: "Invalid role." });
    }
    const incoming = req.body?.permissions;
    if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
      return res.status(400).json({ success: false, message: "A permissions object is required." });
    }
    const allowedKeys = Object.keys(DEFAULT_ROLE_PERMISSIONS[role]);
    const permissions = {};
    for (const key of allowedKeys) {
      if (typeof incoming[key] !== "boolean") {
        return res.status(400).json({ success: false, message: `Permission '${key}' must be true or false.` });
      }
      permissions[key] = incoming[key];
    }
    const db = await getDb();
    await db.collection("role_permissions").updateOne(
      { role },
      { $set: { role, permissions, updated_at: new Date(), updated_by: req.user?.id ?? null } },
      { upsert: true }
    );
    return res.json({ success: true, message: `${role} permissions saved.`, role, permissions });
  } catch (error) {
    console.error("SAVE ROLE PERMISSIONS ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to save role permissions." });
  }
});
router.get("/", async (req, res) => {
  try {
    const db = await getDb();
    const names = ["admin", "faculty", "student"];
    const roles = await Promise.all(names.map(async role => ({ role, user_count: await db.collection("users").countDocuments({ role }) })));
    return res.json({ success: true, roles });
  } catch (error) {
    console.error("GET /api/roles ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load roles." });
  }
});
module.exports = router;
