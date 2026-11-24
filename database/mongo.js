"use strict";

const { MongoClient } = require("mongodb");

let clientPromise;

async function getClient() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured.");
  }
  if (!clientPromise) {
    const client = new MongoClient(process.env.MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000
    });
    clientPromise = client.connect().catch((error) => {
      clientPromise = undefined;
      throw error;
    });
  }
  return clientPromise;
}

async function getDb() {
  const client = await getClient();
  return client.db(process.env.MONGODB_DB || "capsuconnect");
}

async function nextId(name, count = 1) {
  if (!Number.isSafeInteger(count) || count < 1) throw new Error("Invalid ID allocation count.");
  const db = await getDb();
  const counters = db.collection("_counters");
  // Initialize the counter from existing numeric IDs so seeded or migrated
  // documents don't collide with newly allocated IDs.
  const latest = await db.collection(name).findOne({}, { projection: { id: 1, _id: 0 }, sort: { id: -1 } });
  const existingMax = Number(latest?.id) || 0;
  await counters.updateOne({ _id: name }, { $max: { seq: existingMax } }, { upsert: true });
  const updated = await counters.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: count } },
    { upsert: true, returnDocument: "after" }
  );
  const row = updated && (updated.value || updated);
  if (!row || !Number.isFinite(Number(row.seq))) {
    throw new Error(`Unable to allocate numeric ID for ${name}.`);
  }
  return Number(row.seq);
}

async function ensureIndexes() {
  const db = await getDb();
  await Promise.all([
    db.collection("users").createIndex({ id: 1 }, { unique: true }),
    db.collection("users").createIndex({ username: 1 }, { unique: true }),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("announcements").createIndex({ id: 1 }, { unique: true }),
    db.collection("meetings").createIndex({ id: 1 }, { unique: true }),
    db.collection("meetings").createIndex({ room_id: 1 }, { unique: true, sparse: true }),
    db.collection("meeting_participants").createIndex({ meeting_id: 1, user_id: 1 }, { unique: true }),
    db.collection("conversations").createIndex({ id: 1 }, { unique: true }),
    db.collection("conversation_participants").createIndex({ conversation_id: 1, user_id: 1 }, { unique: true }),
    db.collection("messages").createIndex({ id: 1 }, { unique: true }),
    db.collection("registration_otps").createIndex({ email: 1 }, { unique: true }),
    db.collection("registration_otps").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("meeting_email_reminders").createIndex({ meeting_id: 1, user_id: 1 }, { unique: true }),
    db.collection("profile_images").createIndex({ user_id: 1 }, { unique: true }),
    db.collection("school_id_images").createIndex({ user_id: 1, side: 1 }, { unique: true }),
    db.collection("announcement_email_jobs").createIndex({ announcement_id: 1, user_id: 1 }, { unique: true }),
    db.collection("announcement_email_jobs").createIndex({ status: 1, next_attempt_at: 1, created_at: 1 }),
    db.collection("announcements").createIndex({ email_queue_state: 1, is_published: 1 }),
    db.collection("notifications").createIndex({ notification_key: 1 }, { unique: true, sparse: true }),
    db.collection("notifications").createIndex({ user_id: 1, is_read: 1, created_at: -1 }),
    db.collection("meeting_kicks").createIndex({ meeting_id: 1, user_id: 1 }, { unique: true }),
    db.collection("password_reset_tokens").createIndex({ token_hash: 1 }, { unique: true }),
    db.collection("password_reset_tokens").createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 })
  ]);
}

function intId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function withoutPassword(user) {
  if (!user) return null;
  const { password, _id, ...safe } = user;
  return safe;
}

function userDisplayName(user) {
  if (!user) return "Unknown user";
  return [user.first_name, user.last_name].filter(Boolean).join(" ").trim() || user.username || user.email || "User";
}

function regexEscape(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = { getClient, getDb, nextId, ensureIndexes, intId, withoutPassword, userDisplayName, regexEscape };
