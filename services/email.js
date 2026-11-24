"use strict";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const BREVO_CANCEL_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

function isEmailConfigured() {
  return Boolean(process.env.BREVO_API_KEY && process.env.BREVO_FROM_EMAIL);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function asDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = asDate(value);
  if (!date) return "Not specified";
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: process.env.APP_TIME_ZONE || "Asia/Manila"
  }).format(date);
}

async function brevoRequest(url, options = {}) {
  if (!process.env.BREVO_API_KEY) {
    const error = new Error("BREVO_API_KEY is not configured on the backend.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }
  const response = await fetch(url, {
    ...options,
    headers: {
      accept: "application/json",
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
      ...(options.headers || {})
    },
    signal: AbortSignal.timeout(15000)
  });
  const responseText = await response.text();
  let data;
  try { data = responseText ? JSON.parse(responseText) : {}; }
  catch { data = { message: responseText }; }
  if (!response.ok) {
    const message = typeof data.message === "string" ? data.message : "Brevo rejected the email request.";
    const error = new Error(`Brevo API error (${response.status}): ${message}`);
    error.statusCode = response.status;
    error.providerResponse = data;
    throw error;
  }
  return data;
}

async function sendEmail({ to, subject, html, text, scheduledAt, idempotencyKey }) {
  if (!process.env.BREVO_FROM_EMAIL) {
    const error = new Error("BREVO_FROM_EMAIL is not configured on the backend.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }
  if (!to || (Array.isArray(to) && to.length === 0)) throw new Error("Email recipient is required.");

  const recipients = (Array.isArray(to) ? to : [to]).map((recipient) =>
    typeof recipient === "string" ? { email: recipient } : recipient
  );
  const payload = {
    sender: parseSender(process.env.BREVO_FROM_EMAIL),
    to: recipients,
    subject
  };
  // Brevo supports text-only transactional emails. Do not send htmlContent
  // when a security-sensitive email intentionally has no HTML body: its
  // plain-text URL should remain a direct link rather than an HTML tracking URL.
  if (typeof html === "string" && html.trim()) payload.htmlContent = html;
  if (typeof text === "string" && text.trim()) payload.textContent = text;
  if (!payload.htmlContent && !payload.textContent) {
    throw new Error("Email content is required.");
  }
  if (scheduledAt) {
    const date = asDate(scheduledAt);
    if (!date) throw new Error("Invalid scheduled email date.");
    if (date.getTime() <= Date.now()) throw new Error("Scheduled email time must be in the future.");
    if (date.getTime() > Date.now() + 72 * 60 * 60 * 1000) {
      throw new Error("Brevo supports scheduling transactional emails up to 72 hours ahead.");
    }
    payload.scheduledAt = date.toISOString();
  }
  if (idempotencyKey) payload.tags = [`capsu-${String(idempotencyKey).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 180)}`];
  return brevoRequest(BREVO_ENDPOINT, { method: "POST", body: JSON.stringify(payload) });
}

function parseSender(value) {
  const raw = String(value || "").trim();
  const match = raw.match(/^(.*?)\s*<([^<>]+)>$/);
  if (match) return { name: match[1].replace(/^['"]|['"]$/g, "").trim() || process.env.APP_NAME || "CAPSU Connect", email: match[2].trim() };
  return { name: process.env.APP_NAME || "CAPSU Connect", email: raw };
}

async function sendRegistrationOtp(email, code) {
  const appName = process.env.APP_NAME || "CAPSU Connect";
  return sendEmail({
    to: email,
    subject: `${appName} email verification code`,
    text: `Your ${appName} verification code is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#173b61">
        <h2 style="margin:0 0 12px;color:#073b82">${escapeHtml(appName)} email verification</h2>
        <p>Use the code below to verify your email address and continue registration.</p>
        <div style="margin:24px 0;padding:18px;background:#eff6ff;border-radius:12px;text-align:center;font-size:32px;font-weight:800;letter-spacing:8px;color:#073b82">${escapeHtml(code)}</div>
        <p>This code expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
        <p style="font-size:12px;color:#64748b">If you did not request this code, you can ignore this email.</p>
      </div>`
  });
}

function meetingEmailContent(meeting, eventType, userName = "there") {
  const appName = process.env.APP_NAME || "CAPSU Connect";
  const title = escapeHtml(meeting.title || "Meeting");
  const description = escapeHtml(meeting.description || "No description provided.");
  const when = escapeHtml(formatDate(meeting.start_time || meeting.scheduled_at));
  const until = escapeHtml(formatDate(meeting.end_time));
  const subjectCourse = meeting.meeting_course || (!meeting.meeting_for ? meeting.class_name : null);
  const studentAudience = meeting.meeting_for === "student" ? [meeting.class_name, meeting.target_year === "__ALL_YEARS__" ? "All years" : `Year ${meeting.target_year}`, meeting.target_section === "__ALL_SECTIONS__" ? "All sections" : `Section ${meeting.target_section}`].filter(Boolean).join(" · ") : "";
  const course = (subjectCourse ? `<p><strong>Course:</strong> ${escapeHtml(subjectCourse)}</p>` : "") + (studentAudience ? `<p><strong>Student audience:</strong> ${escapeHtml(studentAudience)}</p>` : "");
  const status = escapeHtml(meeting.status || "scheduled");
  const detailsUrl = process.env.APP_URL || "https://capsuconnect.vercel.app";
  const roomUrl = meeting.room_id ? `${detailsUrl.replace(/\/$/, "")}/meeting/${encodeURIComponent(meeting.room_id)}` : detailsUrl;
  const messages = {
    pending: { subject: `Meeting request submitted: ${meeting.title || "CAPSU Connect meeting"}`, heading: "Meeting request submitted", lead: `Hi ${escapeHtml(userName)}, a meeting you are invited to has been created and is waiting for approval.` },
    scheduled: { subject: `Meeting scheduled: ${meeting.title || "CAPSU Connect meeting"}`, heading: "You're invited to a meeting", lead: `Hi ${escapeHtml(userName)}, a CAPSU Connect meeting has been scheduled for you.` },
    approved: { subject: `Meeting approved: ${meeting.title || "CAPSU Connect meeting"}`, heading: "Meeting approved", lead: `Hi ${escapeHtml(userName)}, the meeting you are invited to has been approved.` },
    updated: { subject: `Meeting updated: ${meeting.title || "CAPSU Connect meeting"}`, heading: "Meeting details updated", lead: `Hi ${escapeHtml(userName)}, the details of a meeting you are invited to have changed. Please review the updated schedule.` },
    cancelled: { subject: `Meeting cancelled: ${meeting.title || "CAPSU Connect meeting"}`, heading: "Meeting cancelled", lead: `Hi ${escapeHtml(userName)}, the meeting below has been cancelled. You do not need to join it.` },
    endingSoon: { subject: `Meeting ending in five minutes: ${meeting.title || "CAPSU Connect meeting"}`, heading: "Meeting ending in five minutes", lead: `Hi ${escapeHtml(userName)}, your meeting is scheduled to end in five minutes. Please extend it if more time is needed.` },
    reminder: { subject: `Reminder: ${meeting.title || "CAPSU Connect meeting"} is coming up`, heading: "Meeting reminder", lead: `Hi ${escapeHtml(userName)}, this is a reminder that your CAPSU Connect meeting starts in about one hour.` }
  };
  const message = messages[eventType] || messages.scheduled;
  const includeJoin = !["pending", "cancelled"].includes(eventType);
  const button = includeJoin ? `<p style="margin:24px 0"><a href="${escapeHtml(roomUrl)}" style="background:#0b63ce;color:white;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Open meeting</a></p>` : "";
  const text = `${message.heading}\n\n${message.lead.replace(/<[^>]*>/g, "")}\nMeeting: ${meeting.title || "Meeting"}\nStarts: ${formatDate(meeting.start_time || meeting.scheduled_at)}\nEnds: ${formatDate(meeting.end_time)}\nStatus: ${meeting.status || "scheduled"}\n${subjectCourse ? `Course: ${subjectCourse}\n` : ""}${studentAudience ? `Student audience: ${studentAudience}\n` : ""}${includeJoin ? `Meeting link: ${roomUrl}\n` : ""}\n${description.replace(/&amp;/g, "&")}`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;padding:24px;color:#1f2937"><div style="border-bottom:3px solid #f4c400;padding-bottom:14px;margin-bottom:20px"><h2 style="margin:0;color:#073b82">${escapeHtml(appName)}</h2><div style="color:#64748b;font-size:13px">Meeting notification</div></div><h2 style="color:#073b82">${message.heading}</h2><p>${message.lead}</p><div style="background:#f8fafc;padding:18px;border-radius:12px;margin:18px 0"><h3 style="margin-top:0">${title}</h3><p><strong>Starts:</strong> ${when}</p><p><strong>Ends:</strong> ${until}</p><p><strong>Status:</strong> ${status}</p>${course}<p><strong>Description:</strong><br>${description}</p></div>${button}<p style="font-size:12px;color:#64748b">This is an automated message from ${escapeHtml(appName)}. If you believe you received it in error, contact your campus administrator.</p></div>`;
  return { subject: message.subject, html, text };
}

async function sendMeetingEmail(email, userName, meeting, eventType, options = {}) {
  return sendEmail({ to: email, ...meetingEmailContent(meeting, eventType, userName), scheduledAt: options.scheduledAt, idempotencyKey: options.idempotencyKey });
}


async function sendMeetingAttendanceConfirmation(email, userName, meeting, options = {}) {
  const appName = process.env.APP_NAME || "CAPSU Connect";
  const meetingTitle = String(meeting?.title || "Video meeting");
  const meetingDate = formatDate(meeting?.start_time || meeting?.scheduled_at || new Date());
  const subject = `Meeting Attendance Confirmation - ${meetingTitle}`;
  const text = [
    "Thank you for attending the video meeting.",
    "",
    "This email serves as official confirmation and proof of your attendance for the session. Please retain this message for your personal, academic, or professional records.",
    "",
    `Meeting: ${meetingTitle}`,
    `Session date: ${meetingDate}`,
    "",
    "Best regards,",
    "CapSU Connect Team"
  ].join("\\n");
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;padding:28px;color:#1f2937;border:1px solid #e5e7eb;border-radius:14px">
      <div style="border-bottom:3px solid #f4c400;padding-bottom:14px;margin-bottom:24px">
        <h2 style="margin:0;color:#073b82">${escapeHtml(appName)}</h2>
        <div style="margin-top:5px;color:#64748b;font-size:13px">Official meeting attendance confirmation</div>
      </div>
      <p>Thank you for attending the video meeting.</p>
      <p>This email serves as official confirmation and proof of your attendance for the session. Please retain this message for your personal, academic, or professional records.</p>
      <div style="margin:22px 0;padding:16px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px">
        <p style="margin:0 0 8px"><strong>Meeting:</strong> ${escapeHtml(meetingTitle)}</p>
        <p style="margin:0"><strong>Session date:</strong> ${escapeHtml(meetingDate)}</p>
      </div>
      <p>Best regards,<br><strong>CapSU Connect Team</strong></p>
    </div>`;
  return sendEmail({
    to: email,
    subject,
    text,
    html,
    idempotencyKey: options.idempotencyKey
  });
}

async function cancelScheduledEmail(emailId) {
  if (!process.env.BREVO_API_KEY || !emailId) return false;
  const response = await fetch(`${BREVO_CANCEL_ENDPOINT}/${encodeURIComponent(emailId)}`, {
    method: "DELETE",
    headers: { accept: "application/json", "api-key": process.env.BREVO_API_KEY },
    signal: AbortSignal.timeout(10000)
  });
  if (response.status === 204 || response.status === 200) return true;
  if (response.status === 404) return false;
  const details = await response.text().catch(() => "");
  const error = new Error(`Brevo cancel scheduled email failed (${response.status}): ${details.slice(0, 300)}`);
  error.statusCode = response.status;
  throw error;
}

module.exports = { isEmailConfigured, sendEmail, sendRegistrationOtp, sendMeetingEmail, sendMeetingAttendanceConfirmation, cancelScheduledEmail, meetingEmailContent, formatDate, escapeHtml };
