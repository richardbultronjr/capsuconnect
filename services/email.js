"use strict";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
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

async function sendEmail({ to, subject, html, text, scheduledAt, idempotencyKey }) {
  if (!process.env.RESEND_API_KEY) {
    const error = new Error("RESEND_API_KEY is not configured on the backend.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }
  if (!process.env.RESEND_FROM_EMAIL) {
    const error = new Error("RESEND_FROM_EMAIL is not configured on the backend.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }
  if (!to || (Array.isArray(to) && to.length === 0)) {
    throw new Error("Email recipient is required.");
  }

  const payload = {
    from: process.env.RESEND_FROM_EMAIL,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
    text
  };
  if (scheduledAt) payload.scheduled_at = new Date(scheduledAt).toISOString();

  const headers = {
    Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    "Content-Type": "application/json"
  };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000)
  });
  const responseText = await response.text();
  let data;
  try { data = responseText ? JSON.parse(responseText) : {}; }
  catch { data = { message: responseText }; }

  if (!response.ok) {
    const message = typeof data.message === "string" ? data.message : "Resend rejected the email request.";
    const error = new Error(`Resend API error (${response.status}): ${message}`);
    error.statusCode = response.status;
    error.providerResponse = data;
    throw error;
  }
  return data;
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
  const course = meeting.class_name ? `<p><strong>Course:</strong> ${escapeHtml(meeting.class_name)}</p>` : "";
  const status = escapeHtml(meeting.status || "scheduled");
  const detailsUrl = process.env.APP_URL || "https://capsuconnect.vercel.app";
  const roomUrl = meeting.room_id ? `${detailsUrl.replace(/\/$/, "")}/meeting/${encodeURIComponent(meeting.room_id)}` : detailsUrl;

  const messages = {
    pending: {
      subject: `Meeting request submitted: ${meeting.title || "CAPSU Connect meeting"}`,
      heading: "Meeting request submitted",
      lead: `Hi ${escapeHtml(userName)}, a meeting you are invited to has been created and is waiting for approval.`
    },
    scheduled: {
      subject: `Meeting scheduled: ${meeting.title || "CAPSU Connect meeting"}`,
      heading: "You're invited to a meeting",
      lead: `Hi ${escapeHtml(userName)}, a CAPSU Connect meeting has been scheduled for you.`
    },
    approved: {
      subject: `Meeting approved: ${meeting.title || "CAPSU Connect meeting"}`,
      heading: "Meeting approved",
      lead: `Hi ${escapeHtml(userName)}, the meeting you are invited to has been approved.`
    },
    updated: {
      subject: `Meeting updated: ${meeting.title || "CAPSU Connect meeting"}`,
      heading: "Meeting details updated",
      lead: `Hi ${escapeHtml(userName)}, the details of a meeting you are invited to have changed. Please review the updated schedule.`
    },
    cancelled: {
      subject: `Meeting cancelled: ${meeting.title || "CAPSU Connect meeting"}`,
      heading: "Meeting cancelled",
      lead: `Hi ${escapeHtml(userName)}, the meeting below has been cancelled. You do not need to join it.`
    },
    reminder: {
      subject: `Reminder: ${meeting.title || "CAPSU Connect meeting"} is coming up`,
      heading: "Meeting reminder",
      lead: `Hi ${escapeHtml(userName)}, this is a reminder that your CAPSU Connect meeting starts in about one hour.`
    }
  };
  const message = messages[eventType] || messages.scheduled;
  const includeJoin = !["pending", "cancelled"].includes(eventType);
  const button = includeJoin ? `<p style="margin:24px 0"><a href="${escapeHtml(roomUrl)}" style="background:#0b63ce;color:white;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Open meeting</a></p>` : "";
  const text = `${message.heading}\n\n${message.lead.replace(/<[^>]*>/g, "")}\nMeeting: ${meeting.title || "Meeting"}\nStarts: ${formatDate(meeting.start_time || meeting.scheduled_at)}\nEnds: ${formatDate(meeting.end_time)}\nStatus: ${meeting.status || "scheduled"}\n${meeting.class_name ? `Course: ${meeting.class_name}\n` : ""}${includeJoin ? `Meeting link: ${roomUrl}\n` : ""}\n${description.replace(/&amp;/g, "&")}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;padding:24px;color:#1f2937">
      <div style="border-bottom:3px solid #f4c400;padding-bottom:14px;margin-bottom:20px"><h2 style="margin:0;color:#073b82">${escapeHtml(appName)}</h2><div style="color:#64748b;font-size:13px">Meeting notification</div></div>
      <h2 style="color:#073b82">${message.heading}</h2>
      <p>${message.lead}</p>
      <div style="background:#f8fafc;padding:18px;border-radius:12px;margin:18px 0">
        <h3 style="margin-top:0">${title}</h3>
        <p><strong>Starts:</strong> ${when}</p>
        <p><strong>Ends:</strong> ${until}</p>
        <p><strong>Status:</strong> ${status}</p>
        ${course}
        <p><strong>Description:</strong><br>${description}</p>
      </div>
      ${button}
      <p style="font-size:12px;color:#64748b">This is an automated message from ${escapeHtml(appName)}. If you believe you received it in error, contact your campus administrator.</p>
    </div>`;
  return { subject: message.subject, html, text };
}

async function sendMeetingEmail(email, userName, meeting, eventType, options = {}) {
  const content = meetingEmailContent(meeting, eventType, userName);
  return sendEmail({
    to: email,
    ...content,
    scheduledAt: options.scheduledAt,
    idempotencyKey: options.idempotencyKey
  });
}

async function cancelScheduledEmail(emailId) {
  if (!process.env.RESEND_API_KEY || !emailId) return false;
  const response = await fetch(`${RESEND_ENDPOINT}/${encodeURIComponent(emailId)}/cancel`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10000)
  });
  if (response.ok) return true;
  const details = await response.text().catch(() => "");
  throw new Error(`Resend cancel scheduled email failed (${response.status}): ${details.slice(0, 300)}`);
}

module.exports = {
  isEmailConfigured,
  sendEmail,
  sendRegistrationOtp,
  sendMeetingEmail,
  cancelScheduledEmail,
  meetingEmailContent,
  formatDate,
  escapeHtml
};
