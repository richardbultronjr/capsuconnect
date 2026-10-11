"use strict";
const express = require("express");
const { getDb, nextId } = require("../database/mongo");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const router = express.Router();
router.use(authenticateToken, requireAdmin);
const clean = (v) => String(v ?? "").trim();
router.get("/domains", async (req, res) => {
  try { const db = await getDb(); const domains = await db.collection("email_domains").find({}, { projection: { _id: 0 } }).sort({ domain: 1 }).toArray(); return res.json({ success: true, domains }); }
  catch (e) { console.error("GET EMAIL DOMAINS ERROR:", e); return res.status(500).json({ success: false, message: "Unable to load domains." }); }
});
router.post("/domains", async (req, res) => {
  try {
    const domain = clean(req.body?.domain).toLowerCase().replace(/^@/, "");
    if (!domain) return res.status(400).json({ success: false, message: "Domain is required." });
    const db = await getDb(); const existing = await db.collection("email_domains").findOne({ domain });
    if (existing) return res.status(409).json({ success: false, message: "Domain already exists." });
    const doc = { id: await nextId("email_domains"), domain, description: clean(req.body?.description), account_type: clean(req.body?.account_type || "general"), is_allowed: req.body?.is_allowed === false || Number(req.body?.is_allowed) === 0 ? 0 : 1, created_at: new Date() };
    await db.collection("email_domains").insertOne(doc);
    return res.status(201).json({ success: true, domain: doc });
  } catch (e) { console.error("ADD EMAIL DOMAIN ERROR:", e); return res.status(500).json({ success: false, message: "Unable to add domain." }); }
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
module.exports = router;
