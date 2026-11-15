"use strict";

// Offline regression checks. These DO NOT replace tests against LiveKit/MongoDB.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");

function loadIsolated(file, moduleMap, env = {}) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  const module = { exports: {} };
  vm.runInNewContext(source, {
    module, exports: module.exports,
    require: name => {
      if (Object.prototype.hasOwnProperty.call(moduleMap, name)) return moduleMap[name];
      throw new Error("Unexpected import during offline tests: " + name);
    },
    process: { env }, console,
    Date, Number, String, Set, Map, Array, Boolean, Object,
    setInterval, clearInterval
  }, { filename: file, timeout: 5000 });
  return module.exports;
}

test("Meeting notifications are private, unread and idempotent", async () => {
  const docs = new Map();
  const delivered = [];
  const db = { collection(name) {
    assert.equal(name, "notifications");
    return { async updateOne(filter, update) {
      if (docs.has(filter.notification_key)) return { upsertedCount: 0 };
      docs.set(filter.notification_key, update.$setOnInsert);
      return { upsertedCount: 1 };
    } };
  } };
  const io = { to(room) { return { emit(event, payload) { delivered.push({ room, event, payload }); } }; } };
  const { notifyMeetingUsers } = loadIsolated("services/meeting-notifications.js", {});
  const meeting = { id: 42, room_id: "ABCD1234" };
  await notifyMeetingUsers(db, io, meeting, "meeting_update", "end-1", "Extended", "15 minutes added", [5, 7, 5, 0]);
  await notifyMeetingUsers(db, io, meeting, "meeting_update", "end-1", "Extended", "15 minutes added", [5, 7]);
  assert.equal(docs.size, 2);
  assert.equal(delivered.length, 2);
  assert.ok(delivered.every(x => x.room === "user:5" || x.room === "user:7"));
  assert.ok([...docs.values()].every(x => x.is_read === 0 && x.type === "meeting_update"));
});

test("LiveKit service translates websocket URL and uses the room from the database", async () => {
  const calls = [];
  const module = loadIsolated("services/meeting-lifecycle.js", {
    "./push-notifications": { sendPushToUser: async () => ({}) },
    "./email": { isEmailConfigured: () => false },
    "./meeting-notifications": { notifyMeetingUsers: async () => {} },
    "livekit-server-sdk": { RoomServiceClient: class {
      constructor(url, apiKey) { calls.push({ url, apiKey }); }
      async deleteRoom(name) { calls.push({ deleteRoom: name }); }
    } }
  }, { LIVEKIT_URL: "wss://example.livekit.cloud", LIVEKIT_API_KEY: "test", LIVEKIT_API_SECRET: "test" });
  assert.equal(module.livekitHttpUrl("wss://example.livekit.cloud"), "https://example.livekit.cloud");
  assert.equal(module.livekitHttpUrl("ws://localhost:7880"), "http://localhost:7880");
  assert.equal(module.roomNameFor({ id: 42, room_id: "A/B C" }), "capsu-meeting-42-ABC");
  await module.closeLivekitRoom({ id: 42, room_id: "ABC" });
  assert.equal(calls[0].url, "https://example.livekit.cloud");
  assert.equal(calls[1].deleteRoom, "capsu-meeting-42-ABC");
});

test("Expiry scheduler completes meeting and disconnects its LiveKit room", async () => {
  const now = Date.now();
  const meeting = { id: 9, host_id: 2, room_id: "Y8B3", status: "ongoing", end_time: new Date(now - 2000), start_time: new Date(now - 600000) };
  const emitted = [], deleted = [];
  let findCalls = 0;
  const db = { collection(name) {
    if (name !== "meetings") throw new Error("Unexpected collection: " + name);
    return {
      find() { const call = ++findCalls; return { limit() { return { async toArray() { return call === 2 ? [meeting] : []; } }; } }; },
      async updateOne(query, update) {
        if (update.$set?.status === "completed") meeting.status = "completed";
        if (update.$set?.livekit_room_closed_at) meeting.livekit_room_closed_at = update.$set.livekit_room_closed_at;
        return { modifiedCount: 1 };
      },
      async findOne() { return meeting; }
    };
  } };
  const lifecycle = loadIsolated("services/meeting-lifecycle.js", {
    "./push-notifications": { sendPushToUser: async () => ({}) },
    "./email": { isEmailConfigured: () => false },
    "./meeting-notifications": { notifyMeetingUsers: async () => {}, meetingRecipientIds: async () => [2, 3] },
    "livekit-server-sdk": { RoomServiceClient: class { async deleteRoom(name) { deleted.push(name); } } }
  }, { LIVEKIT_URL: "wss://example.livekit.cloud", LIVEKIT_API_KEY: "test", LIVEKIT_API_SECRET: "test" });
  await lifecycle.checkMeetings(db, { to(room) { return { emit(event) { emitted.push({ room, event }); } }; } });
  assert.equal(meeting.status, "completed");
  assert.ok(meeting.livekit_room_closed_at instanceof Date);
  assert.deepEqual(deleted, ["capsu-meeting-9-Y8B3"]);
  assert.ok(emitted.some(x => x.event === "meeting:ended" && x.room === "meeting-9"));
  assert.ok(emitted.some(x => x.event === "meeting:ended" && x.room === "user:2"));
  assert.ok(emitted.some(x => x.event === "meeting:ended" && x.room === "user:3"));
});

test("Meeting page declares the elements used by its controller", () => {
  const html = fs.readFileSync(path.join(root, "public/meeting/meetings.html"), "utf8");
  const client = fs.readFileSync(path.join(root, "public/meeting/livekit-meeting.js"), "utf8");
  const usedIds = [...client.matchAll(/\$\(["']([A-Za-z][\w-]*)["']\)/g)].map(m => m[1]);
  const declared = new Set([...html.matchAll(/\bid=["']([\w-]+)["']/g)].map(m => m[1]));
  const missing = [...new Set(usedIds)].filter(id => !declared.has(id));
  assert.deepEqual(missing, [], `Missing meeting page IDs: ${missing.join(", ")}`);
  for (const id of ["meetingEndDialog", "meetingEndCountdown", "meetingEndedScreen", "stopStudentShareButton", "hostExtendButton", "leaveMeetingButton"]) assert.ok(declared.has(id));
});

test("Registration and session security links are present", () => {
  const body = fs.readFileSync(path.join(root, "public/register.html"), "utf8");
  const gate = fs.readFileSync(path.join(root, "public/js/password-login-gate.js"), "utf8");
  assert.match(body, /profile/i);
  assert.match(gate, /change-password/i);
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(server, /skipMiddlewares:\s*false/);
});
