"use strict";

const { isAnnouncementRecipient } = require("./announcement-audience");
const { render: renderAnnouncement } = require("../public/js/announcement-format");
const { isEmailConfigured, sendEmail, escapeHtml } = require("./email");

const JOBS = "announcement_email_jobs";
const validEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
const clean = value => String(value ?? "").trim();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 90_000;
const MAX_BATCH = Math.min(30, Math.max(1, Number(process.env.ANNOUNCEMENT_EMAIL_BATCH_SIZE) || 5));
const TICK_MS = Math.max(3000, Number(process.env.ANNOUNCEMENT_EMAIL_POLL_MS) || 10000);
let timer = null;
let running = false;
let warnedMissingConfig = false;

function announcementEmailContent(announcement) {
  const appUrl = (clean(process.env.APP_URL) || "https://capsuconnect.vercel.app").replace(/\/+$/, "");
  const title = clean(announcement.title);
  const content = clean(announcement.content);
  const link = `${appUrl}/login.html`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;padding:24px;color:#203b54"><div style="border-bottom:3px solid #e4b954;padding-bottom:12px"><h2 style="color:#125d9b">CAPSU Connect</h2><p>New campus announcement</p></div><h2>${escapeHtml(title)}</h2><div style="line-height:1.55">${renderAnnouncement(content)}</div><p><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 18px;background:#146fc1;color:#fff;border-radius:8px;text-decoration:none">Open CAPSU Connect</a></p><p style="font-size:12px;color:#667c90">This announcement was sent to your CAPSU Connect account.</p></div>`;
  return { subject: `CAPSU Connect Announcement: ${title}`, html, text: `${title}\n\n${content}\n\nOpen CAPSU Connect: ${link}` };
}

// Queue is persisted in MongoDB so a Render restart does not discard emails.
// One document per recipient, uniquely keyed by announcement + user.
async function enqueueAnnouncementEmails(db, recipients, announcement) {
  const jobs = db.collection(JOBS);
  const now = new Date();
  const eligible = recipients.filter(user => Number.isSafeInteger(Number(user.id)) && validEmail(user.email));
  let queued = 0;
  for (let offset = 0; offset < eligible.length; offset += 400) {
    const batch = eligible.slice(offset, offset + 400);
    const result = await jobs.bulkWrite(batch.map(user => ({
      updateOne: {
        filter: { announcement_id: Number(announcement.id), user_id: Number(user.id) },
        update: { $setOnInsert: {
          announcement_id: Number(announcement.id), user_id: Number(user.id),
          email: clean(user.email).toLowerCase(), status: "pending", attempts: 0,
          next_attempt_at: now, created_at: now, updated_at: now
        } }, upsert: true
      }
    })), { ordered: false });
    queued += result.upsertedCount || 0;
  }
  return { recipients: recipients.length, emailQueued: queued, emailAlreadyQueued: eligible.length - queued,
    missingEmail: recipients.length - eligible.length, emailStatus: isEmailConfigured() ? "queued" : "waiting_for_email_configuration" };
}

async function claimNextJob(db) {
  const now = new Date();
  return db.collection(JOBS).findOneAndUpdate({
    $or: [
      { status: { $in: ["pending", "retry"] }, next_attempt_at: { $lte: now } },
      { status: "processing", locked_until: { $lte: now } }
    ]
  }, {
    $set: { status: "processing", locked_until: new Date(now.getTime() + LOCK_MS), updated_at: now },
    $inc: { attempts: 1 }
  }, { sort: { created_at: 1 }, returnDocument: "after" });
}

async function sendClaimedJob(db, job) {
  const jobs = db.collection(JOBS);
  const announcement = await db.collection("announcements").findOne({ id: job.announcement_id });
  // If the announcement was removed or unpublished, don't send stale mail.
  if (!announcement || ![1, true].includes(announcement.is_published)) {
    await jobs.updateOne({ _id: job._id, status: "processing" }, { $set: { status: "cancelled", updated_at: new Date() }, $unset: { locked_until: "" } });
    return;
  }
  const user = await db.collection("users").findOne({ id: job.user_id },
    { projection: { _id: 0, id: 1, role: 1, course: 1, year_level: 1, section: 1, account_status: 1, email: 1 } });
  if (!user || user.account_status !== "active" || !isAnnouncementRecipient(user, announcement) ||
      clean(user.email).toLowerCase() !== clean(job.email).toLowerCase()) {
    await jobs.updateOne({ _id: job._id, status: "processing" },
      { $set: { status: "cancelled", updated_at: new Date() }, $unset: { locked_until: "" } });
    return;
  }
  try {
    const provider = await sendEmail({ to: job.email, ...announcementEmailContent(announcement),
      idempotencyKey: `announcement-${job.announcement_id}-user-${job.user_id}` });
    await jobs.updateOne({ _id: job._id, status: "processing" }, {
      $set: { status: "sent", sent_at: new Date(), updated_at: new Date(), provider_message_id: provider?.messageId || null },
      $unset: { locked_until: "", last_error: "" }
    });
  } catch (error) {
    const attempts = Number(job.attempts) || 1;
    const retry = attempts < MAX_ATTEMPTS;
    const backoffMs = Math.min(30 * 60_000, 30_000 * Math.pow(2, attempts - 1));
    await jobs.updateOne({ _id: job._id, status: "processing" }, {
      $set: { status: retry ? "retry" : "failed", updated_at: new Date(),
        next_attempt_at: new Date(Date.now() + backoffMs), last_error: clean(error.message).slice(0, 400) },
      $unset: { locked_until: "" }
    });
    console.warn(`[CAPSU announcement email] announcement=${job.announcement_id} user=${job.user_id} attempt=${attempts}: ${error.message}`);
  }
}

async function processAnnouncementEmailQueue(db) {
  if (running) return;
  if (!isEmailConfigured()) {
    if (!warnedMissingConfig) {
      console.warn("[CAPSU announcement email] BREVO_API_KEY and BREVO_FROM_EMAIL must be configured; emails remain queued.");
      warnedMissingConfig = true;
    }
    return;
  }
  running = true;
  try {
    const database = db || await require("../database/mongo").getDb();
    // Recover a published announcement if its initial HTTP request ended
    // before its recipient jobs could be persisted.
    const pending = await database.collection("announcements").findOne({
      email_queue_state: "pending", is_published: { $in: [1, true] }
    }, { sort: { created_at: 1 } });
    if (pending) {
      const active = await database.collection("users").find({
        account_status: "active", role: { $in: ["student", "faculty", "staff", "admin"] }
      }, { projection: { _id: 0, id: 1, role: 1, email: 1, course: 1, year_level: 1, section: 1 } }).toArray();
      const recipients = active.filter(user => isAnnouncementRecipient(user, pending));
      await enqueueAnnouncementEmails(database, recipients, pending);
      await database.collection("announcements").updateOne({ id: pending.id, email_queue_state: "pending" },
        { $set: { email_queue_state: "queued", email_recipient_count: recipients.length, email_queued_at: new Date() } });
    }
    for (let i = 0; i < MAX_BATCH; i++) {
      const job = await claimNextJob(database);
      if (!job) break;
      await sendClaimedJob(database, job);
    }
  } catch (error) {
    console.error("[CAPSU announcement email] Worker error:", error);
  } finally { running = false; }
}

function startAnnouncementEmailWorker(db) {
  if (timer) return;
  timer = setInterval(() => { void processAnnouncementEmailQueue(db); }, TICK_MS);
  timer.unref?.();
  void processAnnouncementEmailQueue(db);
  console.log(`[CAPSU announcement email] MongoDB queue worker started (${MAX_BATCH} emails per ${TICK_MS / 1000}s).`);
}
function stopAnnouncementEmailWorker() { if (timer) clearInterval(timer); timer = null; }
async function announcementEmailStats(db, announcementId) {
  const jobs = await db.collection(JOBS).aggregate([
    { $match: { announcement_id: Number(announcementId) } },
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]).toArray();
  const status = { pending: 0, processing: 0, retry: 0, sent: 0, failed: 0, cancelled: 0 };
  for (const item of jobs) if (Object.hasOwn(status, item._id)) status[item._id] = item.count;
  return { ...status, total: Object.values(status).reduce((sum, n) => sum + n, 0), configured: isEmailConfigured() };
}
module.exports = { announcementEmailContent, enqueueAnnouncementEmails, processAnnouncementEmailQueue,
  startAnnouncementEmailWorker, stopAnnouncementEmailWorker, announcementEmailStats, sendClaimedJob };
