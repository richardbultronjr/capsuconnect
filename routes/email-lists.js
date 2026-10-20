"use strict";
const express = require("express");
const { getDb, nextId } = require("../database/mongo");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const router = express.Router();
router.use(authenticateToken, requireAdmin);
const clean = (v) => String(v ?? "").trim();
const intId = (v) => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 ? n : null; };
router.get("/domains", async (req, res) => {
  try { const db = await getDb(); const domains = await db.collection("email_domains").find({}, { projection: { _id: 0 } }).sort({ domain: 1 }).toArray(); return res.json({ success: true, domains }); }
  catch (e) { console.error("GET EMAIL DOMAINS ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load domains." }); }
});
router.post("/domains", async (req, res) => {
  try {
    const domain = clean(req.body?.domain).toLowerCase().replace(/^@/, "");
    if (!domain || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) return res.status(400).json({ success: false, message: "Enter a valid domain, such as capsu.edu.ph." });
    const db = await getDb(); const existing = await db.collection("email_domains").findOne({ domain });
    if (existing) return res.status(409).json({ success: false, message: "Domain already exists." });
    const doc = { id: await nextId("email_domains"), domain, description: clean(req.body?.description), account_type: clean(req.body?.account_type || "general"), is_allowed: req.body?.is_allowed === false || Number(req.body?.is_allowed) === 0 ? 0 : 1, created_at: new Date() };
    await db.collection("email_domains").insertOne(doc);
    return res.status(201).json({ success: true, domain: doc });
  } catch (e) { console.error("ADD EMAIL DOMAIN ERROR:", e); return res.status(500).json({ success: false, message: "Unable to add domain." }); }
});
router.put("/domains/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid domain ID." });
    const $set = { updated_at: new Date() };
    if (req.body?.is_allowed !== undefined) $set.is_allowed = req.body.is_allowed === true || Number(req.body.is_allowed) === 1 ? 1 : 0;
    if (req.body?.description !== undefined) $set.description = clean(req.body.description);
    if (req.body?.account_type !== undefined) $set.account_type = clean(req.body.account_type || "general");
    const db = await getDb();
    const result = await db.collection("email_domains").updateOne({ id }, { $set });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "Domain not found." });
    const domain = await db.collection("email_domains").findOne({ id }, { projection: { _id: 0 } });
    return res.json({ success: true, domain, message: "Domain updated." });
  } catch (e) { console.error("UPDATE EMAIL DOMAIN ERROR:", e); return res.status(500).json({ success: false, message: "Unable to update domain." }); }
});
router.delete("/domains/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid domain ID." });
    const db = await getDb();
    const result = await db.collection("email_domains").deleteOne({ id });
    if (!result.deletedCount) return res.status(404).json({ success: false, message: "Domain not found." });
    return res.json({ success: true, message: "Domain deleted." });
  } catch (e) { console.error("DELETE EMAIL DOMAIN ERROR:", e); return res.status(500).json({ success: false, message: "Unable to delete domain." }); }
});

router.get("/", async (req, res) => {
  try { const db = await getDb(); const emails = await db.collection("email_list").find({}, { projection: { _id: 0 } }).sort({ created_at: -1 }).toArray(); return res.json({ success: true, emails }); }
  catch (e) { console.error("GET EMAIL LIST ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load email list." }); }
});
router.post("/", async (req, res) => {
  try {
    const email = clean(req.body?.email).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: "Valid email is required." });
    const db = await getDb();
    if (await db.collection("email_list").findOne({ email })) return res.status(409).json({ success: false, message: "Email already exists." });
    const doc = { id: await nextId("email_list"), email, name: clean(req.body?.name) || null, account_type: clean(req.body?.account_type || "general"), verified: 0, invited: 0, created_at: new Date() };
    await db.collection("email_list").insertOne(doc);
    return res.status(201).json({ success: true, email: doc });
  } catch (e) { console.error("ADD EMAIL ERROR:", e); return res.status(500).json({ success: false, message: "Unable to add email." }); }
});
router.put("/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid email entry ID." });
    const $set = { updated_at: new Date() };
    if (req.body?.name !== undefined) $set.name = clean(req.body.name) || null;
    if (req.body?.account_type !== undefined) $set.account_type = clean(req.body.account_type || "general");
    if (req.body?.verified !== undefined) $set.verified = req.body.verified === true || Number(req.body.verified) === 1 ? 1 : 0;
    if (req.body?.invited !== undefined) $set.invited = req.body.invited === true || Number(req.body.invited) === 1 ? 1 : 0;
    const db = await getDb();
    const result = await db.collection("email_list").updateOne({ id }, { $set });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "Email entry not found." });
    const email = await db.collection("email_list").findOne({ id }, { projection: { _id: 0 } });
    return res.json({ success: true, email, message: "Email entry updated." });
  } catch (e) { console.error("UPDATE EMAIL ENTRY ERROR:", e); return res.status(500).json({ success: false, message: "Unable to update email entry." }); }
});
router.delete("/:id", async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid email entry ID." });
    const db = await getDb();
    const result = await db.collection("email_list").deleteOne({ id });
    if (!result.deletedCount) return res.status(404).json({ success: false, message: "Email entry not found." });
    return res.json({ success: true, message: "Email entry deleted." });
  } catch (e) { console.error("DELETE EMAIL ENTRY ERROR:", e); return res.status(500).json({ success: false, message: "Unable to delete email entry." }); }
});
module.exports = router;
