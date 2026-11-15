"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");

function lifecycleWith(db, deleted, notices = []) {
  const source = fs.readFileSync(path.join(root, "services/meeting-lifecycle.js"), "utf8");
  const module = { exports: {} };
  vm.runInNewContext(source, {
    module, exports: module.exports,
    require(name) {
      if (name === "./push-notifications") return { sendPushToUser: async () => {} };
      if (name === "./email") return { isEmailConfigured: () => false };
      if (name === "./meeting-notifications") return {
        meetingRecipientIds: async () => [1, 2, 3],
        notifyMeetingUsers: async (_db, _io, _m, _type, key) => notices.push(key)
      };
      if (name === "livekit-server-sdk") return { RoomServiceClient: class {
        async deleteRoom(room) { deleted.push(room); }
      } };
      throw new Error(`Unexpected module: ${name}`);
    },
    process: { env: { LIVEKIT_URL: "wss://example.livekit.cloud", LIVEKIT_API_KEY: "test", LIVEKIT_API_SECRET: "test" } },
    console, Date, Number, String, Set, Map, Array, Boolean, Object, setInterval, clearInterval
  }, { filename: "meeting-lifecycle.js", timeout: 5000 });
  return module.exports;
}

test("Optional phone number has no frontend/backend rejection and keeps fixed +63 prefix", () => {
  const form = fs.readFileSync(path.join(root, "public/register.html"), "utf8");
  const client = fs.readFileSync(path.join(root, "public/register.js"), "utf8");
  const server = fs.readFileSync(path.join(root, "routes/registration.js"), "utf8");
  const phoneInput = form.match(/<input id="phoneNumber"[^>]*>/)?.[0];
  assert.ok(phoneInput);
  assert.doesNotMatch(phoneInput, /\brequired\b|\bpattern=/);
  assert.match(form, /capsu-phone-prefix[^>]*>\+63</);
  assert.doesNotMatch(client, /if\s*\(phoneNumber\s*&&\s*!/);
  assert.doesNotMatch(server, /if\s*\(phone_number\s*&&\s*!/);
});

test("An expired meeting is closed, but a concurrently extended meeting is not", async () => {
  const meeting = { id: 91, host_id: 1, room_id: "TEST91", status: "ongoing", end_time: new Date(Date.now() - 1000) };
  const deleted = [], notices = [], emitted = [];
  const db = { collection(name) {
    assert.equal(name, "meetings");
    return {
      async updateOne(_query, update) {
        if (update.$set?.status === "completed") {
          // Host extended while the expiry job was reading the old record.
          meeting.end_time = new Date(Date.now() + 30 * 60_000);
          return { modifiedCount: 0 };
        }
        return { modifiedCount: 0 };
      },
      async findOne() { return meeting; }
    };
  } };
  const lifecycle = lifecycleWith(db, deleted, notices);
  await lifecycle.finishExpiredMeeting(db, { to: room => ({ emit: event => emitted.push({ room, event }) }) }, meeting);
  assert.equal(meeting.status, "ongoing");
  assert.deepEqual(deleted, []);
  assert.deepEqual(notices, []);
  assert.deepEqual(emitted, []);
});

test("Completed meeting notifications lead to dashboard rather than expired room link", async () => {
  const docs = [];
  const db = { collection: () => ({ async updateOne(_filter, update) {
    docs.push(update.$setOnInsert);
    return { upsertedCount: 1 };
  } }) };
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, "services/meeting-notifications.js"), "utf8"), { module, exports: module.exports, Date, Set, Number, String, console });
  await module.exports.notifyMeetingUsers(db, null, { id: 99, room_id: "OLD99", status: "completed" }, "meeting_update", "ended", "Ended", "Time expired", [1]);
  assert.equal(docs.length, 1);
  assert.equal(docs[0].url, "/dashboard.html");
});

test("All three dashboards and meeting page include end-of-meeting handling", () => {
  const api = fs.readFileSync(path.join(root, "routes/meetings.js"), "utf8");
  const lifecycle = fs.readFileSync(path.join(root, "services/meeting-lifecycle.js"), "utf8");
  const guard = fs.readFileSync(path.join(root, "public/js/meeting-link-expiry.js"), "utf8");
  const client = fs.readFileSync(path.join(root, "public/meeting/livekit-meeting.js"), "utf8");
  assert.match(api, /ttl: Math\.max\(1, Math\.min\(3600/);
  assert.match(lifecycle, /deleteRoom\(roomNameFor\(meeting\)\)/);
  assert.match(lifecycle, /status: "completed"/);
  assert.match(guard, /data-meeting-join-id/);
  assert.match(client, /lifecycleSocket\.on\("meeting:ended"/);
  for (const file of ["public/student/student.html", "public/faculty/faculty.html", "public/admin/admin.html"]) {
    assert.match(fs.readFileSync(path.join(root, file), "utf8"), /meeting-link-expiry\.js/);
  }
});
