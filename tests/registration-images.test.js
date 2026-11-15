"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { attachmentUrl, imageBytes, decodeImageDataUrl, saveImageRecord, getAttachmentStatus, readAttachment } = require("../services/registration-images");

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9d0pUi4AAAAASUVORK5CYII=", "base64");
function fakeDb() {
  const collections = new Map();
  return { collection(name) {
    if (!collections.has(name)) collections.set(name, new Map());
    const rows = collections.get(name);
    return {
      async updateOne(filter, update) {
        const key = `${filter.user_id}:${filter.side || "portrait"}`;
        const previous = rows.get(key) || {};
        const next = { ...previous, ...update.$set };
        for (const k of Object.keys(update.$unset || {})) delete next[k];
        rows.set(key, next);
        return { acknowledged: true, matchedCount: previous.user_id ? 1 : 0 };
      },
      async findOne(filter, opts = {}) {
        const key = `${filter.user_id}:${filter.side || "portrait"}`;
        const record = rows.get(key);
        if (!record) return null;
        if (filter.image_data?.$exists && !record.image_data) return null;
        if (filter.$or && !record.image_data && !record.data_base64) return null;
        if (!opts.projection) return record;
        const out = {};
        for (const [k, v] of Object.entries(opts.projection)) if (v && k in record) out[k] = record[k];
        return out;
      },
      seed(key, value) { rows.set(key, value); }
    };
  } };
}

test("private URLs refer to API endpoints, not disk paths", () => {
  assert.equal(attachmentUrl(9, "portrait"), "/api/users/9/registration-photo");
  assert.equal(attachmentUrl(9, "front"), "/api/users/9/school-id/front");
  assert.equal(attachmentUrl(9, "back"), "/api/users/9/school-id/back");
  assert.throws(() => attachmentUrl(9, "invalid"));
});

test("rejects invalid file types and accepts valid image data URLs", () => {
  const data = `data:image/png;base64,${png.toString("base64")}`;
  const result = decodeImageDataUrl(data, "front");
  assert.equal(result.mime_type, "image/png");
  assert.deepEqual(result.bytes, png);
  assert.throws(() => decodeImageDataUrl("data:image/svg+xml;base64,AA==", "portrait"));
  assert.throws(() => decodeImageDataUrl("data:image/png;base64,AA==", "front"));
});

test("new attachments persist as binary in MongoDB and can be retrieved", async () => {
  const db = fakeDb();
  const saved = await saveImageRecord(db, 9, "front", { bytes: png, mime_type: "image/png" });
  assert.equal(saved.storage, "mongodb");
  assert.equal(saved.url, "/api/users/9/school-id/front");
  const status = await getAttachmentStatus(db, 9, { student_id: "S9" });
  assert.equal(status.front.available, true);
  assert.equal(status.front.storage, "mongodb");
  assert.equal(status.portrait.available, false);
  assert.equal(status.back.available, false);
  const image = await readAttachment(db, 9, "front", {});
  assert.deepEqual(image.bytes, png);
});

test("existing base64 profile photos remain readable, new binary uploads replace them", async () => {
  const db = fakeDb();
  db.collection("profile_images").seed("9:portrait", { user_id: 9, content_type: "image/png", data_base64: png.toString("base64") });
  const old = await readAttachment(db, 9, "portrait", {});
  assert.deepEqual(old.bytes, png);
  assert.deepEqual(imageBytes({ image_data: png }), png);
  await saveImageRecord(db, 9, "portrait", { bytes: png, mime_type: "image/png" });
  const updated = await db.collection("profile_images").findOne({ user_id: 9 });
  assert.equal(updated.data_base64, undefined);
  assert.deepEqual(updated.image_data, png);
});
