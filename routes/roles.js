"use strict";
const express = require("express");
const { getDb } = require("../database/mongo");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const router = express.Router();
router.use(authenticateToken, requireAdmin);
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
