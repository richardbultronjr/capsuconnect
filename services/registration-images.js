"use strict";

// Private registration attachments live in MongoDB, not Render's ephemeral disk.
// Each ID side is a separate MongoDB document (max 15 MiB, below BSON's 16 MiB limit).
// The database stores binary bytes and an API URL; the API checks admin authorization.
const fs = require("node:fs/promises");
const path = require("node:path");

const MAX_PORTRAIT_BYTES = 5 * 1024 * 1024;
const MAX_ID_BYTES = 15 * 1024 * 1024;
const TYPES = {
  "image/jpeg": b => b.length >= 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9,
  "image/png": b => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  "image/webp": b => b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP"
};

function attachmentUrl(userId, kind) {
  if (!Number.isSafeInteger(Number(userId)) || Number(userId) <= 0) throw new Error("Invalid user ID.");
  if (kind === "portrait") return `/api/users/${userId}/registration-photo`;
  if (kind === "front" || kind === "back") return `/api/users/${userId}/school-id/${kind}`;
  throw new Error("Invalid attachment type.");
}

function imageBytes(record) {
  if (!record) return null;
  if (record.image_data) {
    const binary = record.image_data;
    if (Buffer.isBuffer(binary)) return binary;
    if (typeof binary.value === "function") return Buffer.from(binary.value(true));
    if (binary.buffer) return Buffer.from(binary.buffer);
  }
  if (typeof record.data_base64 === "string" && record.data_base64.length) {
    return Buffer.from(record.data_base64, "base64");
  }
  return null;
}

function decodeImageDataUrl(value, kind) {
  const maxBytes = kind === "portrait" ? MAX_PORTRAIT_BYTES : ["front", "back"].includes(kind) ? MAX_ID_BYTES : 0;
  if (!maxBytes) throw new Error("Invalid attachment type.");
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(value || ""));
  if (!match) throw new Error("Upload a JPEG, PNG, or WebP image.");
  const estimatedSize = Math.floor(match[2].length * 3 / 4);
  if (estimatedSize > maxBytes + 2) throw new Error(`Image exceeds ${Math.floor(maxBytes / 1048576)} MB.`);
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > maxBytes || !TYPES[match[1]](bytes)) {
    throw new Error(`Invalid image or file exceeds ${Math.floor(maxBytes / 1048576)} MB.`);
  }
  return { bytes, mime_type: match[1] };
}

async function saveImageRecord(db, userId, kind, decoded) {
  const url = attachmentUrl(userId, kind);
  const now = new Date();
  const common = { user_id: Number(userId), content_type: decoded.mime_type, image_data: decoded.bytes,
    size: decoded.bytes.length, storage: "mongodb", url, updated_at: now };
  if (kind === "portrait") {
    await db.collection("profile_images").updateOne({ user_id: Number(userId) },
      { $set: common, $unset: { data_base64: "" } }, { upsert: true });
  } else {
    await db.collection("school_id_images").updateOne({ user_id: Number(userId), side: kind },
      { $set: { ...common, side: kind } }, { upsert: true });
  }
  return { storage: "mongodb", url, mime_type: decoded.mime_type, size: decoded.bytes.length, uploaded_at: now };
}

function legacyFileFor(account, side) {
  const filename = path.basename(String(account?.school_id_photos?.[side]?.file_name || ""));
  const folder = String(account?.student_id || "").trim().replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
  if (!folder || !/^([FB])-[-_a-zA-Z0-9]+\.(jpg|png|webp)$/i.test(filename)) return null;
  if (!filename.startsWith(side === "front" ? "F-" : "B-")) return null;
  return path.join(__dirname, "..", "public", "assets", folder, filename);
}

async function getAttachmentStatus(db, userId, account) {
  const id = Number(userId);
  const [portrait, front, back] = await Promise.all([
    db.collection("profile_images").findOne({ user_id: id,
      $or: [{ image_data: { $exists: true } }, { data_base64: { $exists: true } }] },
    { projection: { content_type: 1, updated_at: 1, size: 1, storage: 1 } }),
    db.collection("school_id_images").findOne({ user_id: id, side: "front", image_data: { $exists: true } },
    { projection: { content_type: 1, updated_at: 1, size: 1, storage: 1 } }),
    db.collection("school_id_images").findOne({ user_id: id, side: "back", image_data: { $exists: true } },
    { projection: { content_type: 1, updated_at: 1, size: 1, storage: 1 } })
  ]);
  const attachments = {};
  for (const [kind, record] of [["portrait", portrait], ["front", front], ["back", back]]) {
    let source = record ? "mongodb" : null;
    if (!record && kind !== "portrait") {
      const filename = legacyFileFor(account, kind);
      if (filename) {
        try { await fs.access(filename); source = "legacy_disk"; } catch (_) { /* disk lost on Render */ }
      }
    }
    attachments[kind] = { available: Boolean(source), storage: source,
      url: source ? attachmentUrl(id, kind) : null,
      mime_type: record?.content_type || null, size: record?.size || null,
      uploaded_at: record?.updated_at || null };
  }
  return attachments;
}

async function readAttachment(db, userId, kind, account) {
  const id = Number(userId);
  const record = kind === "portrait"
    ? await db.collection("profile_images").findOne({ user_id: id })
    : await db.collection("school_id_images").findOne({ user_id: id, side: kind });
  const bytes = imageBytes(record);
  if (bytes?.length) return { bytes, mime_type: record.content_type || "application/octet-stream" };
  if (kind === "portrait") return null;
  const filename = legacyFileFor(account, kind);
  if (!filename) return null;
  try {
    const legacy = await fs.readFile(filename);
    const mime_type = filename.endsWith(".png") ? "image/png" : filename.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return { bytes: legacy, mime_type };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

module.exports = { MAX_PORTRAIT_BYTES, MAX_ID_BYTES, attachmentUrl, imageBytes,
  decodeImageDataUrl, saveImageRecord, legacyFileFor, getAttachmentStatus, readAttachment };
