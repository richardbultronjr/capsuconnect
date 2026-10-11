"use strict";
const express = require("express");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { getDb, nextId, intId, withoutPassword, userDisplayName, regexEscape } = require("../database/mongo");
const router = express.Router();
const clean = (v) => String(v ?? "").trim();
function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return res.status(401).json({ success: false, message: "Authentication token required." });
    if (!process.env.JWT_SECRET) return res.status(500).json({ success: false, message: "Server authentication configuration is missing." });
    req.user = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
    if (!intId(req.user.id || req.user.userId)) return res.status(401).json({ success: false, message: "Invalid token." });
    req.user.id = intId(req.user.id || req.user.userId);
    req.user.role = clean(req.user.role).toLowerCase();
    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired authentication token." });
  }
}
const isAdmin = (req) => req.user.role === "admin";
const canCreate = (req) => ["admin", "faculty", "staff"].includes(req.user.role);
const parseIds = (value) => {
  if (typeof value === "string") { try { value = JSON.parse(value); } catch { value = value.split(","); } }
  if (!Array.isArray(value)) value = value == null ? [] : [value];
  return [...new Set(value.map(intId).filter(Boolean))];
};
const parseDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};
async function findMeeting(db, id) { return db.collection("meetings").findOne({ id: intId(id) }, { projection: { _id: 0 } }); }
async function isInvited(db, meeting, userId) {
  if (Number(meeting.host_id) === Number(userId)) return true;
  return Boolean(await db.collection("meeting_participants").findOne({ meeting_id: Number(meeting.id), user_id: Number(userId) }));
}
async function enrichMeeting(db, meeting) {
  const host = meeting?.host_id ? await db.collection("users").findOne({ id: Number(meeting.host_id) }, { projection: { password: 0, _id: 0 } }) : null;
  const participants = await db.collection("meeting_participants").find({ meeting_id: Number(meeting.id) }, { projection: { _id: 0 } }).toArray();
  return { ...meeting, host_name: userDisplayName(host), host_username: host?.username || null, participant_count: participants.length };
}
async function createInvitations(db, meeting, inviteeIds) {
  const ids = [...new Set([Number(meeting.host_id), ...inviteeIds].filter(Number.isFinite))];
  const participants = db.collection("meeting_participants");
  const now = new Date();
  for (const userId of ids) {
    await participants.updateOne(
      { meeting_id: Number(meeting.id), user_id: Number(userId) },
      { $setOnInsert: { id: await nextId("meeting_participants"), meeting_id: Number(meeting.id), user_id: Number(userId), attendance_status: "invited", joined_at: null, left_at: null, created_at: now } },
      { upsert: true }
    );
  }
}
async function getInviteesForCreate(db, req, type, className, ids) {
  let invitees = [];
  if (type === "class") {
    if (!className) throw Object.assign(new Error("Select a course for the class meeting."), { status: 400 });
    invitees = await db.collection("users").find({ role: "student", account_status: "active", course: { $regex: `^\\s*${regexEscape(className)}\\s*$`, $options: "i" } }, { projection: { id: 1, _id: 0 } }).toArray();
    if (!invitees.length) throw Object.assign(new Error("No active students were found for the selected course."), { status: 400 });
  } else if (type === "faculty") {
    if (!ids.length) throw Object.assign(new Error("Select at least one faculty member."), { status: 400 });
    invitees = await db.collection("users").find({ id: { $in: ids }, role: "faculty", account_status: "active" }, { projection: { id: 1, _id: 0 } }).toArray();
    if (invitees.length !== ids.length) throw Object.assign(new Error("One or more selected faculty members are unavailable."), { status: 400 });
  } else if (type === "interview") {
    if (ids.length !== 1) throw Object.assign(new Error("Select exactly one interview participant."), { status: 400 });
    invitees = await db.collection("users").find({ id: ids[0], account_status: "active" }, { projection: { id: 1, _id: 0 } }).toArray();
    if (!invitees.length) throw Object.assign(new Error("The selected interview participant is unavailable."), { status: 400 });
  } else if (type === "other" || type === "group") {
    if (!ids.length) throw Object.assign(new Error("Select at least one participant."), { status: 400 });
    invitees = await db.collection("users").find({ id: { $in: ids }, account_status: "active" }, { projection: { id: 1, _id: 0 } }).toArray();
    if (!invitees.length) throw Object.assign(new Error("No active participants were found."), { status: 400 });
  } else {
    throw Object.assign(new Error("Invalid meeting type."), { status: 400 });
  }
  return invitees.map(x => Number(x.id));
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const db = await getDb();
    let query = {};
    if (req.user.role === "student") {
      const links = await db.collection("meeting_participants").find({ user_id: Number(req.user.id) }, { projection: { meeting_id: 1, _id: 0 } }).toArray();
      const invitedIds = links.map(x => Number(x.meeting_id));
      query = { id: { $in: invitedIds }, status: { $ne: "cancelled" } };
    } else if (req.user.role !== "admin") {
      const links = await db.collection("meeting_participants").find({ user_id: Number(req.user.id) }, { projection: { meeting_id: 1, _id: 0 } }).toArray();
      const invitedIds = links.map(x => Number(x.meeting_id));
      query = { $or: [{ host_id: Number(req.user.id) }, { id: { $in: invitedIds } }] };
    }
    const docs = await db.collection("meetings").find(query, { projection: { _id: 0 } }).sort({ start_time: 1, created_at: -1 }).toArray();
    const meetings = await Promise.all(docs.map(m => enrichMeeting(db, m)));
    return res.json({ success: true, meetings });
  } catch (error) {
    console.error("GET /api/meetings ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load meetings." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    if (!canCreate(req)) return res.status(403).json({ success: false, message: "Only administrators, faculty, and staff can create meetings." });
    const b = req.body || {};
    const title = clean(b.title);
    const description = clean(b.description);
    const type = clean(b.meeting_type || b.meetingType || "class").toLowerCase();
    const className = clean(b.class_name || b.course || b.className);
    const start = parseDate(b.start_time || b.startTime || b.scheduled_at || b.scheduledAt);
    const end = parseDate(b.end_time || b.endTime);
    const ids = parseIds(b.invitee_ids ?? b.inviteeIds ?? b.participant_ids ?? b.participantIds);
    if (!title) return res.status(400).json({ success: false, message: "Meeting title is required." });
    if (!start || !end) return res.status(400).json({ success: false, message: "Valid start and end times are required." });
    if (end <= start) return res.status(400).json({ success: false, message: "End time must be after start time." });
    const db = await getDb();
    const inviteeIds = await getInviteesForCreate(db, req, type, className, ids);
    const now = new Date();
    const roomId = clean(b.room_id || b.roomId) || crypto.randomBytes(5).toString("hex").toUpperCase();
    const meeting = {
      id: await nextId("meetings"), title, description, host_id: Number(req.user.id), meeting_type: type,
      class_name: type === "class" ? className : (className || null), start_time: start, end_time: end,
      status: isAdmin(req) ? "approved" : "pending", room_id: roomId, scheduled_at: start,
      created_at: now, updated_at: now
    };
    await db.collection("meetings").insertOne(meeting);
    await createInvitations(db, meeting, inviteeIds);
    return res.status(201).json({ success: true, message: "Meeting created successfully.", meeting: await enrichMeeting(db, meeting), room_id: roomId });
  } catch (error) {
    console.error("POST /api/meetings ERROR:", error);
    return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Unable to create meeting." });
  }
});

router.get("/room/:roomId", requireAuth, async (req, res) => {
  try {
    const db = await getDb();
    const roomId = clean(req.params.roomId).toUpperCase();
    const meeting = await db.collection("meetings").findOne({ room_id: { $regex: `^${regexEscape(roomId)}$`, $options: "i" } }, { projection: { _id: 0 } });
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting room not found." });
    if (!isAdmin(req) && !(await isInvited(db, meeting, req.user.id))) return res.status(403).json({ success: false, message: "You are not invited to this meeting." });
    if (["cancelled", "completed"].includes(meeting.status)) return res.status(403).json({ success: false, message: "This meeting is no longer available." });
    return res.json({ success: true, meeting: await enrichMeeting(db, meeting) });
  } catch (error) {
    console.error("GET meeting room ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load meeting room." });
  }
});

router.post("/:id/start", requireAuth, async (req, res) => {
  try {
    const id = intId(req.params.id);
    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (!isAdmin(req) && Number(meeting.host_id) !== Number(req.user.id)) return res.status(403).json({ success: false, message: "Only the meeting host or administrator can start this meeting." });
    if (meeting.status === "cancelled" || meeting.status === "completed") return res.status(400).json({ success: false, message: "This meeting cannot be started." });
    await db.collection("meetings").updateOne({ id }, { $set: { status: "ongoing", updated_at: new Date() } });
    const updated = await findMeeting(db, id);
    return res.json({ success: true, message: "Meeting started.", meeting: updated });
  } catch (error) {
    console.error("START MEETING ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to start meeting." });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid meeting ID." });
    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (!isAdmin(req) && !(await isInvited(db, meeting, req.user.id))) return res.status(403).json({ success: false, message: "You are not invited to this meeting." });
    return res.json({ success: true, meeting: await enrichMeeting(db, meeting) });
  } catch (error) {
    console.error("GET MEETING ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load meeting." });
  }
});

async function getManageableMeeting(req, res, id) {
  const db = await getDb();
  const meeting = await findMeeting(db, id);
  if (!meeting) { res.status(404).json({ success: false, message: "Meeting not found." }); return null; }
  if (!isAdmin(req) && Number(meeting.host_id) !== Number(req.user.id)) { res.status(403).json({ success: false, message: "You cannot manage this meeting." }); return null; }
  return { db, meeting };
}
async function updateMeetingHandler(req, res) {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid meeting ID." });
    const ctx = await getManageableMeeting(req, res, id);
    if (!ctx) return;
    const { db, meeting } = ctx;
    const b = req.body || {};
    const set = { updated_at: new Date() };
    if (b.title !== undefined) set.title = clean(b.title);
    if (b.description !== undefined) set.description = clean(b.description);
    if (b.start_time !== undefined || b.startTime !== undefined) set.start_time = parseDate(b.start_time || b.startTime);
    if (b.end_time !== undefined || b.endTime !== undefined) set.end_time = parseDate(b.end_time || b.endTime);
    if (b.class_name !== undefined || b.course !== undefined || b.className !== undefined) set.class_name = clean(b.class_name || b.course || b.className);
    if (set.start_time && !set.start_time || set.end_time && !set.end_time) return res.status(400).json({ success: false, message: "Invalid meeting date/time." });
    const start = set.start_time || meeting.start_time;
    const end = set.end_time || meeting.end_time;
    if (start && end && new Date(end) <= new Date(start)) return res.status(400).json({ success: false, message: "End time must be after start time." });
    await db.collection("meetings").updateOne({ id }, { $set: set });
    const updated = await findMeeting(db, id);
    return res.json({ success: true, message: "Meeting updated successfully.", meeting: await enrichMeeting(db, updated) });
  } catch (error) {
    console.error("UPDATE MEETING ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update meeting." });
  }
}
router.put("/:id", requireAuth, updateMeetingHandler);
router.patch("/:id", requireAuth, updateMeetingHandler);

async function setMeetingStatus(req, res, status) {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid meeting ID." });
    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (!isAdmin(req) && Number(meeting.host_id) !== Number(req.user.id)) return res.status(403).json({ success: false, message: "You cannot manage this meeting." });
    await db.collection("meetings").updateOne({ id }, { $set: { status, updated_at: new Date() } });
    return res.json({ success: true, message: `Meeting status updated to ${status}.`, meeting: await enrichMeeting(db, await findMeeting(db, id)) });
  } catch (error) {
    console.error("UPDATE MEETING STATUS ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update meeting status." });
  }
}
async function approveMeetingHandler(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: "Administrator access required." });
  return setMeetingStatus(req, res, "approved");
}
async function cancelMeetingHandler(req, res) { return setMeetingStatus(req, res, "cancelled"); }
async function updateMeetingStatusHandler(req, res) {
  const status = clean(req.body?.status).toLowerCase();
  if (!["pending", "approved", "ongoing", "completed", "cancelled"].includes(status)) return res.status(400).json({ success: false, message: "Invalid meeting status." });
  if (status === "approved" && !isAdmin(req)) return res.status(403).json({ success: false, message: "Administrator access required." });
  return setMeetingStatus(req, res, status);
}
async function endMeetingHandler(req, res) { return setMeetingStatus(req, res, "completed"); }
router.put("/:id/approve", requireAuth, approveMeetingHandler);
router.patch("/:id/approve", requireAuth, approveMeetingHandler);
router.put("/:id/cancel", requireAuth, cancelMeetingHandler);
router.patch("/:id/cancel", requireAuth, cancelMeetingHandler);
router.put("/:id/status", requireAuth, updateMeetingStatusHandler);
router.patch("/:id/status", requireAuth, updateMeetingStatusHandler);
router.post("/:id/end", requireAuth, endMeetingHandler);
router.put("/:id/end", requireAuth, endMeetingHandler);
router.patch("/:id/end", requireAuth, endMeetingHandler);

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = intId(req.params.id);
    const ctx = await getManageableMeeting(req, res, id);
    if (!ctx) return;
    await ctx.db.collection("meetings").deleteOne({ id });
    await ctx.db.collection("meeting_participants").deleteMany({ meeting_id: id });
    return res.json({ success: true, message: "Meeting deleted successfully." });
  } catch (error) {
    console.error("DELETE MEETING ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to delete meeting." });
  }
});
module.exports = router;
