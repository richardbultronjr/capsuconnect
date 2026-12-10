"use strict";
const express = require("express");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { getDb, nextId, intId, withoutPassword, userDisplayName, regexEscape } = require("../database/mongo");
const { isEmailConfigured, sendMeetingEmail, sendMeetingAttendanceConfirmation, cancelScheduledEmail } = require("../services/email");
const { sendPushToUser } = require("../services/push-notifications");
const { notifyMeetingUsers, meetingRecipientIds } = require("../services/meeting-notifications");
const { closeLivekitRoom, livekitHttpUrl, roomNameFor, finishExpiredMeeting, checkMeetings } = require("../services/meeting-lifecycle");
const { canManageCamera, FEATURES, DEFAULT_JOIN, cleanJoinDefaults, livekitGrant, studentPermissions } = require("../services/meeting-permissions");
const { normalizeYear, normalizeSection } = require("../services/announcement-audience");
const { getActiveCourses } = require("../services/course-catalog");
const { resolveMeetingAudience, selectMeetingInvitees } = require("../services/meeting-audience");
const router = express.Router();
const clean = (v) => String(v ?? "").trim();

async function requireAuth(req, res, next) {
    const isMeetingRequest =
        req.originalUrl.includes("/api/meetings");

    try {
        const header = req.headers.authorization || "";

        if (!header.startsWith("Bearer ")) {
            if (isMeetingRequest) {
                console.warn("[MEETING AUTH] Missing Bearer token", {
                    method: req.method,
                    path: req.originalUrl,
                    origin: req.headers.origin || "unknown"
                });
            }

            return res.status(401).json({
                success: false,
                message: "Authentication token required."
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("[MEETING AUTH] JWT_SECRET is missing");

            return res.status(500).json({
                success: false,
                message: "Server authentication configuration is missing."
            });
        }

        req.user = jwt.verify(
            header.slice(7).trim(),
            process.env.JWT_SECRET
        );

        if (!intId(req.user.id || req.user.userId)) {
            throw new Error("Invalid user ID in JWT");
        }

        req.user.id = intId(req.user.id || req.user.userId);
        req.user.role = clean(req.user.role).toLowerCase();
        if (req.user.purpose === "password_change") return res.status(403).json({ success: false, message: "Change your temporary password before joining meetings." });
        const db = await getDb();
        const user = await db.collection("users").findOne({ id: req.user.id }, { projection: { role: 1, account_status: 1, auth_version: 1, must_change_password: 1 } });
        if (!user || String(user.account_status || "active") !== "active" || Boolean(user.must_change_password) ||
            Number(user.auth_version || 0) !== Number(req.user.auth_version || 0) || clean(user.role).toLowerCase() !== req.user.role) {
            return res.status(401).json({ success: false, message: "Account or session changed. Sign in again." });
        }

        if (isMeetingRequest) {
            console.info("[MEETING AUTH] Authentication successful", {
                method: req.method,
                path: req.originalUrl,
                userId: req.user.id,
                role: req.user.role
            });
        }

        return next();

    } catch (error) {
        if (isMeetingRequest) {
            console.error("[MEETING AUTH] Authentication failed", {
                path: req.originalUrl,
                error: error.name,
                message: error.message
            });
        }

        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });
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
  // Interpret legacy timezone-free form dates as Asia/Manila (+08:00).
  // ISO timestamps with Z or a timezone offset are left unchanged.
  let normalized = value;
  if (typeof value === "string") {
    const raw = value.trim();
    const naive = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::(\d{2})(?:\.\d{1,3})?)?$/.exec(raw);
    if (naive) normalized = `${naive[1]}T${naive[2]}:${naive[3] || "00"}+08:00`;
  }
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
};
async function findMeeting(db, id) { return db.collection("meetings").findOne({ id: intId(id) }, { projection: { _id: 0 } }); }

// Enforce meeting windows on the server, not only through disabled UI buttons.
function meetingWindowState(meeting, now = new Date()) {
  const start = parseDate(meeting?.start_time || meeting?.scheduled_at);
  const end = parseDate(meeting?.end_time);
  if (["cancelled", "completed"].includes(clean(meeting?.status).toLowerCase())) {
    return { allowed: false, code: "MEETING_ENDED", message: "This meeting has ended or was cancelled." };
  }
  // Expiry takes precedence over approval: even a never-approved meeting
  // must not leave a usable invitation after its scheduled end time.
  if (end && now >= end) {
    return { allowed: false, code: "MEETING_TIME_EXPIRED", message: "The scheduled meeting time has ended." };
  }
  if (clean(meeting?.status).toLowerCase() === "pending") {
    return { allowed: false, code: "MEETING_NOT_APPROVED", message: "This meeting is waiting for administrator approval." };
  }
  if (start && now < start) {
    return { allowed: false, code: "MEETING_NOT_STARTED", message: `This meeting opens at ${start.toLocaleString("en-PH", { timeZone: "Asia/Manila" })} (Philippine time).`, starts_at: start };
  }
  return { allowed: true, starts_at: start, ends_at: end };
}

async function enforceMeetingWindow(db, meeting, io) {
  const state = meetingWindowState(meeting);
  if (state.code === "MEETING_TIME_EXPIRED") {
    // A status-only update would leave participants connected until the next
    // scheduler tick. Finalize and delete the LiveKit room immediately.
    await finishExpiredMeeting(db, io, meeting);
  }
  return state;
}
async function isKicked(db, meetingId, userId) {
  return Boolean(await db.collection("meeting_kicks").findOne({ meeting_id: Number(meetingId), user_id: Number(userId), active: true }));
}
function kickedResponse(res) {
  return res.status(403).json({ success: false, code: "MEETING_KICKED", message: "You were removed from this meeting. Faculty or an administrator must allow you to rejoin." });
}
async function isInvited(db, meeting, userId) {
  if (Number(meeting.host_id) === Number(userId)) return true;
  return Boolean(await db.collection("meeting_participants").findOne({ meeting_id: Number(meeting.id), user_id: Number(userId) }));
}
async function enrichMeeting(db, meeting) {
  const host = meeting?.host_id ? await db.collection("users").findOne({ id: Number(meeting.host_id) }, { projection: { password: 0, _id: 0 } }) : null;
  const participants = await db.collection("meeting_participants").find({ meeting_id: Number(meeting.id) }, { projection: { _id: 0 } }).toArray();
  const window = meetingWindowState(meeting);
  const effectiveStatus = window.code === "MEETING_TIME_EXPIRED" ? "completed" : meeting.status;
  return { ...meeting, status: effectiveStatus, can_join: window.allowed, link_active: window.allowed,
    host_name: userDisplayName(host), host_username: host?.username || null, participant_count: participants.length };
}

async function sendAttendanceConfirmationOnce(db, user, meeting) {
  if (!isEmailConfigured()) {
    console.info("Attendance confirmation email skipped: configure BREVO_API_KEY and BREVO_FROM_EMAIL.");
    return;
  }
  const email = clean(user?.email);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.warn(`Attendance confirmation skipped: account ${user?.id} has no valid email address.`);
    return;
  }

  const collection = db.collection("meeting_participants");
  const meetingId = Number(meeting.id);
  const userId = Number(user.id);
  const claim = await collection.updateOne(
    {
      meeting_id: meetingId,
      user_id: userId,
      attendance_email_sent_at: { $exists: false },
      attendance_email_status: { $ne: "sending" }
    },
    { $set: { attendance_email_status: "sending", attendance_email_attempted_at: new Date() } }
  );
  if (!claim.modifiedCount) return;

  try {
    const result = await sendMeetingAttendanceConfirmation(email, userDisplayName(user), meeting, {
      idempotencyKey: `attendance-${meetingId}-${userId}`
    });
    await collection.updateOne(
      { meeting_id: meetingId, user_id: userId },
      {
        $set: {
          attendance_email_status: "sent",
          attendance_email_sent_at: new Date(),
          attendance_email_provider_id: result?.messageId || result?.id || null
        },
        $unset: { attendance_email_error: "" }
      }
    );
    console.info(`Attendance confirmation email accepted for meeting ${meetingId}, user ${userId}.`);
  } catch (error) {
    await collection.updateOne(
      { meeting_id: meetingId, user_id: userId },
      { $set: { attendance_email_status: "failed", attendance_email_error: String(error.message || "Email provider error").slice(0, 300) } }
    );
    console.error(`Attendance confirmation email failed for meeting ${meetingId}, user ${userId}:`, error.message);
  }
}

async function createInvitations(db, meeting, inviteeIds) {
  const ids = [...new Set([Number(meeting.host_id), ...inviteeIds].filter(Number.isFinite))];
  const participants = db.collection("meeting_participants");
  const now = new Date();
  if (!ids.length) return;
  // Reserve IDs atomically and write invitations in batches for campus-wide meetings.
  const lastId = await nextId("meeting_participants", ids.length);
  const firstId = lastId - ids.length + 1;
  for (let offset = 0; offset < ids.length; offset += 500) {
    const batch = ids.slice(offset, offset + 500);
    await participants.bulkWrite(batch.map((userId, index) => ({ updateOne: {
      filter: { meeting_id: Number(meeting.id), user_id: userId },
      update: { $setOnInsert: { id: firstId + offset + index, meeting_id: Number(meeting.id), user_id: userId, attendance_status: "invited", joined_at: null, left_at: null, created_at: now } },
      upsert: true
    } })), { ordered: false });
  }
}
const REMINDER_LEAD_MS = 60 * 60 * 1000;
const MAX_SCHEDULE_AHEAD_MS = 72 * 60 * 60 * 1000;

async function cancelMeetingReminders(db, meetingId) {
  const reminderCollection = db.collection("meeting_email_reminders");
  const reminders = await reminderCollection.find({ meeting_id: Number(meetingId), state: "scheduled" }).toArray();
  for (const reminder of reminders) {
    try {
      await cancelScheduledEmail(reminder.brevo_message_id || reminder.resend_email_id);
      await reminderCollection.updateOne({ _id: reminder._id }, { $set: { state: "cancelled", updated_at: new Date() } });
    } catch (error) {
      console.warn("BREVO REMINDER CANCEL WARNING:", error.message);
      // Do not keep claiming a cancelled meeting has an active reminder if the provider rejects cancellation.
      await reminderCollection.updateOne({ _id: reminder._id }, { $set: { state: "cancel_failed", updated_at: new Date() } });
    }
  }
}

async function notifyMeetingParticipants(db, meeting, eventType, { scheduleReminder = false } = {}) {
  try {
    const links = await db.collection("meeting_participants").find({
      meeting_id: Number(meeting.id),
      user_id: { $ne: Number(meeting.host_id) }
    }, { projection: { user_id: 1, _id: 0 } }).toArray();
    const ids = [...new Set(links.map(link => Number(link.user_id)).filter(id => Number.isSafeInteger(id) && id > 0))];
    if (!ids.length) return;
    const users = await db.collection("users").find({ id: { $in: ids } }, {
      projection: { id: 1, email: 1, first_name: 1, last_name: 1, username: 1, _id: 0 }
    }).toArray();
    // Announcement-style unread meeting records for the unified dashboard counters.
    await notifyMeetingUsers(db, null, meeting,
      eventType === "reminder" ? "meeting_reminder" : eventType === "updated" || eventType === "cancelled" ? "meeting_update" : "meeting",
      `${eventType}-${new Date(meeting.updated_at || meeting.created_at || Date.now()).getTime()}`,
      `${meeting.title || "CAPSU meeting"} · ${eventType}`,
      eventType === "cancelled" ? "This meeting was cancelled." : "Your meeting invitation or schedule has changed.",
      ids
    );
    const io = require("../services/meeting-realtime").getIo();
    if (io) for (const userId of ids) io.to(`user:${userId}`).emit("notification:changed", { type: "meeting", meetingId: meeting.id });
    const reminderAt = new Date(new Date(meeting.start_time || meeting.scheduled_at).getTime() - REMINDER_LEAD_MS);
    const now = new Date();
    const canScheduleReminder = scheduleReminder && reminderAt > now && reminderAt.getTime() <= now.getTime() + MAX_SCHEDULE_AHEAD_MS;
    const reminderCollection = db.collection("meeting_email_reminders");

    // Push notifications are delivered independently from email and remain available when Brevo is not configured.
    for (const user of users) {
      const pushTitle = eventType === "reminder" ? "Meeting starting soon" : eventType === "cancelled" ? "Meeting cancelled" : eventType === "updated" ? "Meeting updated" : eventType === "approved" ? "Meeting approved" : "New CAPSU meeting";
      const pushBody = eventType === "reminder" ? "Starts in about one hour" : eventType === "cancelled" ? "This meeting has been cancelled" : eventType === "updated" ? "Meeting details have changed" : "You have been invited to a meeting";
      await sendPushToUser(db, user.id, {
        title: pushTitle,
        body: `${meeting.title || "CAPSU meeting"} · ${pushBody}`,
        url: `${clean(process.env.APP_URL) || "https://capsuconnect.vercel.app"}/meeting/${encodeURIComponent(meeting.room_id || "")}`,
        tag: `capsu-meeting-${meeting.id}-${user.id}`
      });
    }

    // Limit parallel sends to avoid bursts when an entire course is invited.
    for (let index = 0; index < users.length; index += 5) {
      const batch = users.slice(index, index + 5);
      await Promise.all(batch.map(async (user) => {
        const email = String(user.email || "").trim();
        const validEmail = Boolean(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
        const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "student";
        if (validEmail && isEmailConfigured()) try {
          await sendMeetingEmail(email, name, meeting, eventType, {
            idempotencyKey: `capsu-meeting-${meeting.id}-${eventType}-${user.id}-${new Date(meeting.updated_at || meeting.created_at || Date.now()).getTime()}`
          });
        } catch (error) {
          console.warn(`MEETING EMAIL FAILED (meeting ${meeting.id}, user ${user.id}):`, error.message);
        }
        if (validEmail && isEmailConfigured() && canScheduleReminder && meeting.status === "approved") {
          try {
            // One reminder per invitee. Brevo schedules the transactional reminder independently of Render uptime.
            const scheduled = await sendMeetingEmail(email, name, meeting, "reminder", {
              scheduledAt: reminderAt,
              idempotencyKey: `capsu-meeting-reminder-${meeting.id}-${user.id}-${reminderAt.toISOString()}`
            });
            if (scheduled?.messageId || scheduled?.id) {
              await reminderCollection.updateOne(
                { meeting_id: Number(meeting.id), user_id: Number(user.id) },
                { $set: { meeting_id: Number(meeting.id), user_id: Number(user.id), email, brevo_message_id: scheduled.messageId || scheduled.id, scheduled_at: reminderAt, state: "scheduled", updated_at: new Date() }, $setOnInsert: { created_at: new Date() } },
                { upsert: true }
              );
            }
          } catch (error) {
            console.warn(`MEETING REMINDER SCHEDULE FAILED (meeting ${meeting.id}, user ${user.id}):`, error.message);
          }
        }
      }));
    }
    if (scheduleReminder && !canScheduleReminder) {
      console.info(`Meeting ${meeting.id}: one-hour reminder not scheduled because the meeting is too soon, not scheduled/approved, or outside Brevo's 72-hour scheduling window.`);
    }
  } catch (error) {
    // Email service failure must not undo a successfully saved meeting.
    console.error("MEETING EMAIL NOTIFICATION ERROR:", error.message);
  }
}

async function getInviteesForCreate(db, req, type, className, ids, targetYear, targetSection) {
  const users = await db.collection("users").find({ account_status: "active" },
    { projection: { _id: 0, id: 1, role: 1, account_status: 1, course: 1, year_level: 1, yearLevel: 1, year: 1, section: 1 } }).toArray();
  return selectMeetingInvitees(users, type, className, ids, targetYear, targetSection);
}

// Share the same active-account directory across the two creation endpoints.
async function getMeetingParticipantOptions(db) {
  return db.collection("users").find({ role: { $in: ["student", "faculty"] }, account_status: "active" },
    { projection: { _id: 0, id: 1, role: 1, first_name: 1, last_name: 1, full_name: 1, username: 1, department: 1, course: 1, year_level: 1, yearLevel: 1, year: 1, section: 1 } })
    .sort({ first_name: 1, last_name: 1, id: 1 }).toArray();
}

// Only meeting creators can fetch the active participant directory; expose no contact details.
router.get("/participant-options", requireAuth, async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  try {
    if (!canCreate(req)) return res.status(403).json({ success: false, message: "Not authorized." });
    const people = await getMeetingParticipantOptions(await getDb());
    return res.json({ success: true, people });
  } catch (error) {
    console.error("MEETING PARTICIPANT OPTIONS ERROR:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load meeting participants." });
  }
});

router.get("/creation-options", requireAuth, async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  try {
    if (!canCreate(req)) return res.status(403).json({ success: false, message: "Not authorized." });
    const db = await getDb();
    const [courses, people] = await Promise.all([getActiveCourses(db), getMeetingParticipantOptions(db)]);
    const faculty = people.filter(user => user.role === "faculty");
    return res.json({ success: true, courses, faculty, people });
  } catch (error) {
    console.error("MEETING CREATION OPTIONS ERROR:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load meeting options." });
  }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const db = await getDb();
    // Refresh expired meeting state before returning dashboard cards.
    void checkMeetings(db, req.app.get("io"));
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
    const docs = await db.collection("meetings").find(query, { projection: { _id: 0 } }).sort({ created_at: -1, start_time: -1 }).toArray();
    let meetings = await Promise.all(docs.map(m => enrichMeeting(db, m)));
    if (req.user.role === "student" && meetings.length) {
      const kicks = await db.collection("meeting_kicks").find({ meeting_id: { $in: meetings.map(m => Number(m.id)) }, user_id: Number(req.user.id), active: true }, { projection: { meeting_id: 1 } }).toArray();
      const blocked = new Set(kicks.map(row => Number(row.meeting_id)));
      meetings = meetings.map(m => blocked.has(Number(m.id)) ? { ...m, can_join: false, link_active: false, kicked: true } : m);
    }
    const statusFilter = clean(req.query.status).toLowerCase();
    const typeFilter = clean(req.query.meeting_type).toLowerCase();
    const searchFilter = clean(req.query.search).toLowerCase();
    if (statusFilter && statusFilter !== "all") meetings = meetings.filter(m => clean(m.status).toLowerCase() === statusFilter);
    if (typeFilter && typeFilter !== "all") meetings = meetings.filter(m => clean(m.meeting_type).toLowerCase() === typeFilter);
    if (searchFilter) meetings = meetings.filter(m => [m.title, m.description, m.host_name, m.room_id].some(v => clean(v).toLowerCase().includes(searchFilter)));
    return res.json({ success: true, meetings, server_now: new Date() });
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
    let type = clean(b.meeting_type || b.meetingType || "class").toLowerCase();
    let className = clean(b.class_name || b.course || b.className);
    const start = parseDate(b.start_time || b.startTime || b.scheduled_at || b.scheduledAt);
    const end = parseDate(b.end_time || b.endTime);
    const ids = parseIds(b.invitee_ids ?? b.inviteeIds ?? b.participant_ids ?? b.participantIds);
    let targetYear = normalizeYear(b.target_year || "__ALL_YEARS__");
    let targetSection = normalizeSection(b.target_section || "__ALL_SECTIONS__");
    const db = await getDb();
    let meetingCourse = null;
    let audience = null;
    if (b.meeting_for !== undefined) {
      const selection = resolveMeetingAudience(b, await getActiveCourses(db));
      ({ type, className, targetYear, targetSection, audience, course: meetingCourse } = selection);
    }
    if (targetYear === "INVALID") return res.status(400).json({ success: false, message: "Invalid meeting year filter." });
    if (targetSection && !targetYear) return res.status(400).json({ success: false, message: "Select a year before selecting a section." });
    if (!title) return res.status(400).json({ success: false, message: "Meeting title is required." });
    if (!start || !end) return res.status(400).json({ success: false, message: "Valid start and end times are required." });
    if (end <= start) return res.status(400).json({ success: false, message: "End time must be after start time." });
    // Validate the original selection rather than silently dropping malformed IDs.
    const selectedIds = type === "selected" ? b.invitee_ids : ids;
    const inviteeIds = await getInviteesForCreate(db, req, type, className, selectedIds, targetYear, targetSection);
    const now = new Date();
    const roomId = clean(b.room_id || b.roomId) || crypto.randomBytes(5).toString("hex").toUpperCase();
    const meeting = {
      id: await nextId("meetings"), title, description, host_id: Number(req.user.id), meeting_type: type,
      class_name: type === "class" ? (className === "__ALL_COURSES__" ? "All Courses" : className) : (meetingCourse || className || null),
      meeting_course: meetingCourse, meeting_for: audience,
      target_year: type === "class" ? (targetYear || "__ALL_YEARS__") : null,
      target_section: type === "class" ? (targetSection || "__ALL_SECTIONS__") : null,
      start_time: start, end_time: end,
      status: isAdmin(req) ? "approved" : "pending", room_id: roomId, scheduled_at: start,
      created_at: now, updated_at: now
    };
    await db.collection("meetings").insertOne(meeting);
    await createInvitations(db, meeting, inviteeIds);
    await notifyMeetingParticipants(db, meeting, meeting.status === "approved" ? "scheduled" : "pending", { scheduleReminder: meeting.status === "approved" });
    return res.status(201).json({ success: true, message: "Meeting created successfully. Invitations were saved. Email notifications are attempted where configured.", meeting: await enrichMeeting(db, meeting), room_id: roomId });
  } catch (error) {
    console.error("POST /api/meetings ERROR:", error);
    return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Unable to create meeting." });
  }
});

router.get("/room/:roomId", requireAuth, async (req, res) => {
  console.log("[MEETING API] room lookup requested", { roomId: clean(req.params.roomId).toUpperCase(), userId: req.user.id });
  try {
    const db = await getDb();
    const roomId = clean(req.params.roomId).toUpperCase();
    const meeting = await db.collection("meetings").findOne({ room_id: { $regex: `^${regexEscape(roomId)}$`, $options: "i" } }, { projection: { _id: 0 } });
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting room not found." });
    if (req.user.role === "student" && await isKicked(db, meeting.id, req.user.id)) return kickedResponse(res);
    if (!isAdmin(req) && !(await isInvited(db, meeting, req.user.id))) return res.status(403).json({ success: false, message: "You are not invited to this meeting." });
    const windowState = await enforceMeetingWindow(db, meeting, req.app.get("io"));
    if (!windowState.allowed) return res.status(403).json({ success: false, code: windowState.code, message: windowState.message, starts_at: windowState.starts_at || null, ends_at: windowState.ends_at || null });
    console.log("[MEETING API] room lookup successful", { meetingId: meeting.id, userId: req.user.id });
    return res.json({ success: true, meeting: await enrichMeeting(db, meeting) });
  } catch (error) {
    console.error("[MEETING API] room lookup failed:", error);
    return res.status(500).json({ success: false, message: "Unable to load meeting room." });
  }
});

router.post("/:id/attendance", requireAuth, async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid meeting ID." });

    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (req.user.role === "student" && await isKicked(db, meeting.id, req.user.id)) return kickedResponse(res);
    const windowState = await enforceMeetingWindow(db, meeting, req.app.get("io"));
    if (!windowState.allowed) return res.status(403).json({ success: false, code: windowState.code, message: windowState.message });

    const userId = Number(req.user.id);
    const host = Number(meeting.host_id) === userId;
    const admin = isAdmin(req);
    if (!admin && !host && !(await isInvited(db, meeting, userId))) {
      return res.status(403).json({ success: false, message: "You are not invited to this meeting." });
    }

    const user = await db.collection("users").findOne(
      { id: userId, account_status: "active" },
      { projection: { _id: 0, password: 0 } }
    );
    if (!user) return res.status(401).json({ success: false, message: "Your account is not active." });

    await db.collection("meeting_participants").updateOne(
      { meeting_id: Number(meeting.id), user_id: userId },
      {
        $set: { attendance_status: "joined", joined_at: new Date(), left_at: null },
        $setOnInsert: { id: await nextId("meeting_participants"), created_at: new Date() }
      },
      { upsert: host || admin }
    );

    void sendAttendanceConfirmationOnce(db, user, meeting).catch(error => {
      console.error("ATTENDANCE CONFIRMATION TASK ERROR:", error.message);
    });

    return res.json({ success: true, message: "Attendance recorded." });
  } catch (error) {
    console.error("RECORD MEETING ATTENDANCE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to record meeting attendance." });
  }
});

router.post("/:id/livekit-token", requireAuth, async (req, res) => {
  console.log("[MEETING API] LiveKit token requested", { meetingId: req.params.id, userId: req.user.id });
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid meeting ID." });

    const livekitUrl = clean(process.env.LIVEKIT_URL);
    const livekitApiKey = clean(process.env.LIVEKIT_API_KEY);
    const livekitApiSecret = clean(process.env.LIVEKIT_API_SECRET);
    if (!livekitUrl || !livekitApiKey || !livekitApiSecret) {
      return res.status(503).json({ success: false, message: "LiveKit is not configured on the server." });
    }
    if (!/^wss?:\/\//i.test(livekitUrl)) {
      return res.status(500).json({ success: false, message: "LIVEKIT_URL must start with ws:// or wss://." });
    }

    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (req.user.role === "student" && await isKicked(db, meeting.id, req.user.id)) return kickedResponse(res);
    if (!isAdmin(req) && !(await isInvited(db, meeting, req.user.id))) {
      return res.status(403).json({ success: false, message: "You are not invited to this meeting." });
    }
    const windowState = await enforceMeetingWindow(db, meeting, req.app.get("io"));
    if (!windowState.allowed) return res.status(403).json({ success: false, code: windowState.code, message: windowState.message, starts_at: windowState.starts_at || null, ends_at: windowState.ends_at || null });

    const user = await db.collection("users").findOne(
      { id: Number(req.user.id) },
      { projection: { _id: 0, password: 0 } }
    );
    if (!user) return res.status(401).json({ success: false, message: "CAPSU user account was not found." });

    const { AccessToken } = require("livekit-server-sdk");
    // Stable, opaque room name; CAPSU's database room_id remains unchanged.
    const roomName = roomNameFor(meeting);
    const identity = `capsu-user-${Number(req.user.id)}`;
    const displayName = userDisplayName(user) || user.username || `User ${req.user.id}`;
    const accessToken = new AccessToken(livekitApiKey, livekitApiSecret, {
      identity,
      name: String(displayName).slice(0, 120),
      metadata: JSON.stringify({
        id: Number(user.id),
        profile_image: user.profile_image || user.profileImage || `/assets/${encodeURIComponent(String(user.id))}/profile.jpg`,
        role: user.role || "",
        can_pin_screen_share: ["admin", "faculty"].includes(clean(user.role).toLowerCase()),
        can_stop_student_screen_share: ["admin", "faculty"].includes(clean(user.role).toLowerCase())
      }),
      // Do not let a previously issued LiveKit JWT reopen an expired room.
      // LiveKit validates JWT expiry at connection time.
      ttl: Math.max(1, Math.min(45, Math.floor((parseDate(meeting.end_time).getTime() - Date.now()) / 1000)))
    });
    const isStudent = clean(user.role).toLowerCase() === "student";
    const studentPerms = isStudent ? await studentPermissions(db, id, user.id) : null;
    const joinDefaults = cleanJoinDefaults(meeting.student_join_defaults);
    accessToken.addGrant({ roomJoin: true, room: roomName,
      ...(isStudent ? livekitGrant(studentPerms) : { canPublish: true, canSubscribe: true, canPublishData: true })
    });
    const token = await accessToken.toJwt();
    console.log("[MEETING API] LiveKit token created", { meetingId: id, userId: req.user.id, roomName });

    return res.json({
      success: true,
      livekitUrl,
      roomName,
      token,
      participantIdentity: identity,
      participantName: displayName,
      studentPermissions: studentPerms,
      joinDefaults,
      isStudent,
      meeting: { id: meeting.id, room_id: meeting.room_id, title: meeting.title, status: meeting.status }
    });
  } catch (error) {
    console.error("[MEETING API] LiveKit token creation failed:", error);
    return res.status(500).json({ success: false, message: "Unable to create LiveKit access token." });
  }
});


// Server-authoritative controls: only invited faculty and admins may moderate students.
async function moderatorContext(req, res) {
  const id = intId(req.params.id);
  if (!id) { res.status(400).json({ success: false, message: "Invalid meeting ID." }); return null; }
  const db = await getDb();
  const meeting = await findMeeting(db, id);
  if (!meeting) { res.status(404).json({ success: false, message: "Meeting not found." }); return null; }
  const state = await enforceMeetingWindow(db, meeting, req.app.get("io"));
  if (!state.allowed) { res.status(409).json({ success: false, message: state.message }); return null; }
  if (!["admin", "faculty"].includes(req.user.role) ||
      (req.user.role !== "admin" && !(await isInvited(db, meeting, req.user.id)))) {
    res.status(403).json({ success: false, message: "Only participating faculty or administrators can moderate this meeting." }); return null;
  }
  return { id, db, meeting };
}
function roomService() {
  const url = clean(process.env.LIVEKIT_URL);
  const key = clean(process.env.LIVEKIT_API_KEY);
  const secret = clean(process.env.LIVEKIT_API_SECRET);
  if (!url || !key || !secret) throw new Error("LiveKit moderation credentials are not configured.");
  const { RoomServiceClient } = require("livekit-server-sdk");
  return new RoomServiceClient(livekitHttpUrl(url), key, secret);
}

router.get("/:id/controls", requireAuth, async (req, res) => {
  try {
    const id = intId(req.params.id);
    const db = await getDb();
    const meeting = id ? await findMeeting(db, id) : null;
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (req.user.role === "student" && await isKicked(db, meeting.id, req.user.id)) return kickedResponse(res);
    if (!isAdmin(req) && !(await isInvited(db, meeting, req.user.id))) return res.status(403).json({ success: false, message: "You are not invited." });
    const state = await enforceMeetingWindow(db, meeting, req.app.get("io"));
    if (!state.allowed) return res.status(409).json({ success: false, message: state.message });
    const canModerate = ["admin", "faculty"].includes(req.user.role);
    const own = req.user.role === "student" ? await studentPermissions(db, id, req.user.id) : null;
    const overrides = canModerate ? await db.collection("meeting_student_permissions")
      .find({ meeting_id: id }, { projection: { _id: 0, user_id: 1, permissions: 1 } }).toArray() : [];
    const kicked = canModerate ? await db.collection("meeting_kicks")
      .find({ meeting_id: id, active: true }, { projection: { _id: 0, user_id: 1, kicked_at: 1 } }).toArray() : [];
    const kickedUsers = canModerate ? await Promise.all(kicked.map(async item => {
      const u = await db.collection("users").findOne({ id: item.user_id }, { projection: { first_name: 1, last_name: 1, username: 1 } });
      return { ...item, name: userDisplayName(u) || `Student #${item.user_id}` };
    })) : [];
    return res.json({ success: true, canModerate, permissions: own,
      joinDefaults: cleanJoinDefaults(meeting.student_join_defaults), overrides, kicked: kickedUsers });
  } catch (error) { console.error("MEETING CONTROLS ERROR:", error); return res.status(500).json({ success: false, message: "Unable to load meeting controls." }); }
});

router.put("/:id/controls/join-defaults", requireAuth, async (req, res) => {
  try {
    const ctx = await moderatorContext(req, res); if (!ctx) return;
    const raw = req.body?.joinDefaults;
    if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
      Object.keys(DEFAULT_JOIN).some(key => typeof raw[key] !== "boolean"))
      return res.status(400).json({ success: false, message: "Provide mic_off, camera_off and screen_off booleans." });
    const joinDefaults = cleanJoinDefaults(raw);
    await ctx.db.collection("meetings").updateOne({ id: ctx.id }, { $set: { student_join_defaults: joinDefaults, updated_at: new Date() } });
    return res.json({ success: true, joinDefaults });
  } catch (error) { console.error("MEETING DEFAULTS ERROR:", error); return res.status(500).json({ success: false, message: "Could not save join settings." }); }
});

router.put("/:id/controls/students/:studentId", requireAuth, async (req, res) => {
  try {
    const ctx = await moderatorContext(req, res); if (!ctx) return;
    const studentId = intId(req.params.studentId);
    const feature = clean(req.body?.feature);
    if (!studentId || !FEATURES.includes(feature) || typeof req.body?.allowed !== "boolean")
      return res.status(400).json({ success: false, message: "Select a student, feature and true/false permission." });
    if (feature === "camera" && !canManageCamera(req.user, ctx.meeting))
      return res.status(403).json({ success: false, message: "Only the meeting host or an administrator can change camera permission." });
    const target = await ctx.db.collection("users").findOne({ id: studentId }, { projection: { role: 1, account_status: 1 } });
    if (!target || clean(target.role).toLowerCase() !== "student" || target.account_status !== "active" ||
        !(await isInvited(ctx.db, ctx.meeting, studentId)))
      return res.status(403).json({ success: false, message: "The selected user is not an invited active student." });
    const previous = await studentPermissions(ctx.db, ctx.id, studentId);
    const updated = { ...previous, [feature]: req.body.allowed };
    // If connected, enforce first through LiveKit; never pretend the lock succeeded
    // if the media server is unreachable. If the room has not started, store for future tokens.
    const service = roomService();
    const name = roomNameFor(ctx.meeting);
    let connected = false;
    try {
      const participants = await service.listParticipants(name);
      connected = participants.some(p => p.identity === `capsu-user-${studentId}`);
    } catch (error) {
      if (!/not found|does not exist|404/i.test(String(error.message))) throw error;
    }
    // A grant changes publishing authorization only. Never remotely unmute or start a camera.
    if (connected) await service.updateParticipant(name, `capsu-user-${studentId}`, undefined, livekitGrant(updated));
    await ctx.db.collection("meeting_student_permissions").updateOne(
      { meeting_id: ctx.id, user_id: studentId },
      { $set: { permissions: updated, updated_at: new Date(), updated_by: req.user.id },
        $setOnInsert: { created_at: new Date() } }, { upsert: true });
    // Each student polls the controls endpoint; notify faster if their socket is connected.
    ctx.db && req.app.get("io")?.to(`user:${studentId}`).emit("meeting:permissions-changed", { meetingId: ctx.id });
    return res.json({ success: true, studentId, permissions: updated, livekitUpdated: connected });
  } catch (error) { console.error("MEETING MODERATION ERROR:", error); return res.status(503).json({ success: false, message: "Could not enforce the restriction. Check LiveKit connection and retry." }); }
});


// A kick is persistent until a moderator explicitly allows rejoining.
router.put("/:id/controls/students/:studentId/kick", requireAuth, async (req, res) => {
  try {
    const ctx = await moderatorContext(req, res); if (!ctx) return;
    const studentId = intId(req.params.studentId);
    const kicked = req.body?.kicked;
    if (!studentId || typeof kicked !== "boolean") return res.status(400).json({ success: false, message: "Provide a student ID and kicked boolean." });
    const target = await ctx.db.collection("users").findOne({ id: studentId, account_status: "active" }, { projection: { role: 1 } });
    if (!target || String(target.role).toLowerCase() !== "student" || !(await isInvited(ctx.db, ctx.meeting, studentId)))
      return res.status(403).json({ success: false, message: "Only invited active students can be removed." });
    const now = new Date();
    await ctx.db.collection("meeting_kicks").updateOne({ meeting_id: ctx.id, user_id: studentId },
      { $set: { active: kicked, updated_at: now, updated_by: req.user.id, ...(kicked ? { kicked_at: now, kicked_by: req.user.id } : { allowed_at: now, allowed_by: req.user.id }) },
        $setOnInsert: { created_at: now } }, { upsert: true });
    let disconnected = false, warning = null;
    if (kicked) {
      try {
        await roomService().removeParticipant(roomNameFor(ctx.meeting), `capsu-user-${studentId}`);
        disconnected = true;
      } catch (error) {
        if (!/not found|does not exist|404/i.test(String(error.message))) {
          warning = "The removal is saved, but the LiveKit disconnect could not be confirmed. Check the signed webhook.";
          console.error("KICK LIVEKIT DISCONNECT:", error.message);
        }
      }
    }
    req.app.get("io")?.to(`user:${studentId}`).emit(kicked ? "meeting:kicked" : "meeting:unkicked", { meetingId: ctx.id });
    return res.json({ success: true, kicked, studentId, disconnected, warning });
  } catch (error) { console.error("KICK STUDENT ERROR:", error); return res.status(500).json({ success: false, message: "Unable to update kick status." }); }
});

// Faculty/admin can stop a student's published LiveKit screen-share track.
// This is enforced by the server; client-side hiding of controls is not security.
router.post("/:id/screen-share/stop", requireAuth, async (req, res) => {
  try {
    const actorRole = clean(req.user.role).toLowerCase();
    if (!["admin", "faculty"].includes(actorRole)) {
      return res.status(403).json({ success: false, message: "Only faculty or administrators can stop a student's screen share." });
    }
    const id = intId(req.params.id);
    const participantIdentity = clean(req.body?.participantIdentity);
    const trackSid = clean(req.body?.trackSid);
    if (!id || !/^capsu-user-\d+$/.test(participantIdentity) || !trackSid || trackSid.length > 128) {
      return res.status(400).json({ success: false, message: "A valid meeting, participant identity, and screen-share track ID are required." });
    }
    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (!isAdmin(req) && !(await isInvited(db, meeting, req.user.id))) {
      return res.status(403).json({ success: false, message: "You are not a participant in this meeting." });
    }
    const windowState = await enforceMeetingWindow(db, meeting, req.app.get("io"));
    if (!windowState.allowed) return res.status(409).json({ success: false, message: windowState.message });
    const targetId = Number(participantIdentity.replace("capsu-user-", ""));
    const target = await db.collection("users").findOne({ id: targetId }, { projection: { role: 1, _id: 0 } });
    if (!target || clean(target.role).toLowerCase() !== "student") {
      return res.status(403).json({ success: false, message: "Moderators may only stop screen sharing for student participants." });
    }
    const livekitUrl = clean(process.env.LIVEKIT_URL);
    const apiKey = clean(process.env.LIVEKIT_API_KEY);
    const apiSecret = clean(process.env.LIVEKIT_API_SECRET);
    if (!livekitUrl || !apiKey || !apiSecret) return res.status(503).json({ success: false, message: "LiveKit server credentials are not configured." });
    if (!(await isInvited(db, meeting, targetId))) return res.status(403).json({ success: false, message: "The student is not invited to this meeting." });
    const { RoomServiceClient } = require("livekit-server-sdk");
    const service = new RoomServiceClient(livekitHttpUrl(livekitUrl), apiKey, apiSecret);
    const roomName = roomNameFor(meeting);
    // Never allow the track SID parameter to unpublish camera/audio tracks.
    const liveParticipants = await service.listParticipants(roomName);
    const liveTarget = liveParticipants.find(x => x.identity === participantIdentity);
    const track = liveTarget?.tracks?.find(x => x.sid === trackSid);
    if (!track || !["3", "screen_share", "screenshare"].includes(String(track.source).toLowerCase())) {
      return res.status(409).json({ success: false, message: "That participant is no longer publishing the selected screen-share track." });
    }
    await service.removePublishedTrack(roomName, participantIdentity, trackSid);
    console.info("[MEETING MODERATION] Student screen share stopped", { meetingId: id, actorId: req.user.id, targetId, trackSid });
    return res.json({ success: true, message: "Student screen sharing has been stopped." });
  } catch (error) {
    console.error("STOP STUDENT SCREEN SHARE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to stop this screen share. Confirm the participant is still sharing and LiveKit is reachable." });
  }
});

router.post("/:id/start", requireAuth, async (req, res) => {
  try {
    const id = intId(req.params.id);
    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (!isAdmin(req) && Number(meeting.host_id) !== Number(req.user.id)) return res.status(403).json({ success: false, message: "Only the meeting host or administrator can start this meeting." });
    const state = await enforceMeetingWindow(db, meeting, req.app.get("io"));
    if (!state.allowed) return res.status(409).json({ success: false, message: state.message });
    await db.collection("meetings").updateOne({ id, status: { $in: ["approved", "ongoing"] } }, { $set: { status: "ongoing", updated_at: new Date() } });
    const updated = await findMeeting(db, id);
    return res.json({ success: true, message: "Meeting started.", meeting: updated });
  } catch (error) {
    console.error("START MEETING ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to start meeting." });
  }
});

// Host/admin may extend an active meeting. The new end time is persisted so
// subsequent token requests and all clients use the same authoritative window.
router.post("/:id/extend", requireAuth, async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid meeting ID." });
    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (!isAdmin(req) && Number(meeting.host_id) !== Number(req.user.id)) return res.status(403).json({ success: false, message: "Only the host or administrator can extend this meeting." });
    if (!["ongoing", "approved"].includes(clean(meeting.status).toLowerCase())) return res.status(409).json({ success: false, message: "Only an active or approved meeting can be extended." });
    const minutes = Number(req.body?.minutes ?? 15);
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 120) return res.status(400).json({ success: false, message: "Extension must be between 5 and 120 minutes." });
    const currentEnd = parseDate(meeting.end_time);
    if (!currentEnd) return res.status(409).json({ success: false, message: "This meeting has no valid scheduled end time." });
    if (currentEnd.getTime() <= Date.now()) return res.status(409).json({ success: false, message: "The meeting already ended and cannot be extended." });
    const state = await enforceMeetingWindow(db, meeting, req.app.get("io"));
    if (!state.allowed) return res.status(409).json({ success: false, message: state.message });
    const newEnd = new Date(currentEnd.getTime() + minutes * 60000);
    const changed = await db.collection("meetings").updateOne(
      { id, status: { $in: ["approved", "ongoing"] }, end_time: currentEnd },
      { $set: { end_time: newEnd, extended_at: new Date(), updated_at: new Date() }, $unset: { ending_warning_sent_at: "", ending_warning_delivery_error: "" }, $inc: { extension_count: 1 } }
    );
    if (!changed.modifiedCount) return res.status(409).json({ success: false, message: "Meeting schedule changed. Refresh and retry." });
    const updated = await findMeeting(db, id);
    await notifyMeetingParticipants(db, updated, "updated");
    const io = req.app.get("io");
    io?.to(`meeting-${id}`).emit("meeting:extended", { meetingId: id, endsAt: newEnd });
    const ids = await meetingRecipientIds(db, updated);
    for (const userId of ids) io?.to(`user:${userId}`).emit("meeting:extended", { meetingId: id, endsAt: newEnd });
    return res.json({ success: true, message: `Meeting extended by ${minutes} minutes.`, meeting: await enrichMeeting(db, updated), ends_at: newEnd });
  } catch (error) {
    console.error("EXTEND MEETING ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to extend meeting." });
  }
});

// Used by the LiveKit client to check the authoritative end time (not the browser clock).
router.get("/:id/status", requireAuth, async (req, res) => {
  try {
    const db = await getDb();
    const meeting = await findMeeting(db, req.params.id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (req.user.role === "student" && await isKicked(db, meeting.id, req.user.id)) return kickedResponse(res);
    if (!isAdmin(req) && !(await isInvited(db, meeting, req.user.id))) return res.status(403).json({ success: false, message: "Not invited." });
    const state = await enforceMeetingWindow(db, meeting, req.app.get("io"));
    return res.json({ success: true, status: state.allowed ? meeting.status : state.code === "MEETING_TIME_EXPIRED" ? "completed" : meeting.status,
      ends_at: meeting.end_time, server_now: new Date(),
      can_extend: isAdmin(req) || Number(meeting.host_id) === Number(req.user.id),
      can_moderate: isAdmin(req) || req.user.role === "faculty",
      ended: ["MEETING_ENDED", "MEETING_TIME_EXPIRED"].includes(state.code) });
  } catch (error) { console.error("MEETING STATUS ERROR:", error); return res.status(500).json({ success: false, message: "Unable to check meeting." }); }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = intId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid meeting ID." });
    const db = await getDb();
    const meeting = await findMeeting(db, id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    if (req.user.role === "student" && await isKicked(db, meeting.id, req.user.id)) return kickedResponse(res);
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
    const hasVisibleChanges = Object.keys(set).some(key => key !== "updated_at");
    if (hasVisibleChanges) await cancelMeetingReminders(db, id);
    await db.collection("meetings").updateOne({ id }, { $set: set });
    const updated = await findMeeting(db, id);
    if (hasVisibleChanges && updated?.status === "approved") await notifyMeetingParticipants(db, updated, "updated", { scheduleReminder: true });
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
    const previousStatus = meeting.status;
    if (["completed", "cancelled"].includes(previousStatus) && previousStatus !== status) return res.status(409).json({ success: false, message: "An ended or cancelled meeting cannot be reopened." });
    if (["approved", "ongoing"].includes(status)) {
      const windowState = meetingWindowState(meeting);
      if (!windowState.allowed && windowState.code !== "MEETING_NOT_APPROVED") return res.status(409).json({ success: false, message: windowState.message });
    }
    await db.collection("meetings").updateOne({ id }, { $set: { status, updated_at: new Date(), ...(status === "completed" ? { completed_at: new Date() } : {}) } });
    const updatedMeeting = await findMeeting(db, id);
    if (["completed", "cancelled"].includes(status)) {
      try {
        await closeLivekitRoom(updatedMeeting);
        await db.collection("meetings").updateOne({ id }, { $set: { livekit_room_closed_at: new Date() } });
      } catch (error) { console.warn("MEETING ROOM CLOSE:", error.message); }
      const io = req.app.get("io");
      io?.to(`meeting-${id}`).emit("meeting:ended", { meetingId: id });
      const participantIds = await meetingRecipientIds(db, updatedMeeting);
      for (const userId of participantIds) io?.to(`user:${userId}`).emit("meeting:ended", { meetingId: id, reason: "host_ended" });
    }
    if (previousStatus !== status) {
      const ids = await meetingRecipientIds(db, updatedMeeting);
      await notifyMeetingUsers(db, req.app.get("io"), updatedMeeting, "meeting_update", `status-${status}-${Date.now()}`, `Meeting ${status}`, updatedMeeting.title || "CAPSU meeting", ids);
    }
    if (status === "approved" && previousStatus !== "approved") {
      await notifyMeetingParticipants(db, updatedMeeting, "approved", { scheduleReminder: true });
    } else if (status === "cancelled" && previousStatus !== "cancelled") {
      await cancelMeetingReminders(db, id);
      await notifyMeetingParticipants(db, updatedMeeting, "cancelled");
    }
    return res.json({ success: true, message: `Meeting status updated to ${status}.`, meeting: await enrichMeeting(db, updatedMeeting) });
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
    await cancelMeetingReminders(ctx.db, id);
    await ctx.db.collection("meetings").deleteOne({ id });
    await ctx.db.collection("meeting_participants").deleteMany({ meeting_id: id });
    return res.json({ success: true, message: "Meeting deleted successfully." });
  } catch (error) {
    console.error("DELETE MEETING ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to delete meeting." });
  }
});
module.exports = router;
