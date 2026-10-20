"use strict";
const express = require("express");
const { getDb } = require("../database/mongo");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { ensureCourseCatalog, getActiveCourses } = require("../services/course-catalog");

const router = express.Router();
const clean = value => String(value ?? "").trim();
const normalizeCode = value => clean(value).toUpperCase().replace(/\s+/g, "");

router.use(authenticateToken, requireAdmin);

router.get("/", async (req, res) => {
  try {
    const db = await getDb();
    await ensureCourseCatalog(db);
    const courses = await db.collection("courses").find({}, { projection: { _id: 0 } }).sort({ code: 1 }).toArray();
    return res.json({ success: true, courses });
  } catch (error) {
    console.error("COURSE CATALOG LOAD ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load courses." });
  }
});

router.post("/", async (req, res) => {
  try {
    const code = normalizeCode(req.body?.code);
    const name = clean(req.body?.name).replace(/\s+/g, " ").toUpperCase();
    if (!/^[A-Z0-9_-]{2,12}$/.test(code)) return res.status(400).json({ success: false, message: "Course code must be 2–12 letters or numbers." });
    if (name.length < 4 || name.length > 160) return res.status(400).json({ success: false, message: "Enter a valid course name (4–160 characters)." });

    const db = await getDb();
    const collection = await ensureCourseCatalog(db);
    const existing = await collection.findOne({ code });
    if (existing) return res.status(409).json({ success: false, message: "That course code already exists. Use Edit to change it." });
    const course = { code, name, active: true, created_at: new Date(), updated_at: new Date() };
    await collection.insertOne(course);
    return res.status(201).json({ success: true, message: "Course added.", course });
  } catch (error) {
    console.error("COURSE CREATE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to add course." });
  }
});

router.put("/:code", async (req, res) => {
  try {
    const originalCode = normalizeCode(req.params.code);
    const code = normalizeCode(req.body?.code);
    const name = clean(req.body?.name).replace(/\s+/g, " ").toUpperCase();
    if (!/^[A-Z0-9_-]{2,12}$/.test(code)) return res.status(400).json({ success: false, message: "Course code must be 2–12 letters or numbers." });
    if (name.length < 4 || name.length > 160) return res.status(400).json({ success: false, message: "Enter a valid course name (4–160 characters)." });
    const db = await getDb();
    const collection = await ensureCourseCatalog(db);
    // Prevent changing a course code to one already in use.
    if (code !== originalCode && await collection.findOne({ code })) {
      return res.status(409).json({ success: false, message: "That course code is already in use." });
    }
    const existing = await collection.findOne({ code: originalCode });
    if (!existing) return res.status(404).json({ success: false, message: "Course not found." });
    await collection.updateOne(
      { code: originalCode },
      { $set: { code, name, updated_at: new Date() } }
    );
    const updated = await collection.findOne({ code }, { projection: { _id: 0 } });
    return res.json({ success: true, message: "Course updated.", course: updated });
  } catch (error) {
    console.error("COURSE UPDATE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update course." });
  }
});

router.delete("/:code", async (req, res) => {
  try {
    const code = normalizeCode(req.params.code);
    const db = await getDb();
    const collection = await ensureCourseCatalog(db);
    const result = await collection.updateOne({ code }, { $set: { active: false, updated_at: new Date() } });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "Course not found." });
    return res.json({ success: true, message: "Course removed from meeting options." });
  } catch (error) {
    console.error("COURSE DELETE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to remove course." });
  }
});

module.exports = router;
